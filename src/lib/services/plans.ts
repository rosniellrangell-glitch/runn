import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { computeEnergy, ageFromBirthDate, safeMinimumKcal, type EnergyResult } from "@/lib/engine/energy";
import { generateWeekPlan, type Restrictions } from "@/lib/engine/meal-plan";
import { generateProgram } from "@/lib/engine/workout";
import type { Allergen, HealthCondition, Limitation } from "@/lib/engine/types";
import type { Equipment } from "@/lib/engine/data/exercises";
import type { GoalRow, HealthRow, NutritionPrefsRow, ProfileRow } from "@/lib/dal";
import { loadCatalog } from "./catalog";

export interface UserContext {
  profile: ProfileRow;
  goal: GoalRow;
  prefs: NutritionPrefsRow;
  health: HealthRow | null;
  weight_kg: number;
}

export function energyFor(ctx: UserContext): EnergyResult {
  if (!ctx.profile.birth_date || !ctx.profile.height_cm) throw new Error("Faltan fecha de nacimiento o altura en tu perfil.");
  return computeEnergy({
    age: ageFromBirthDate(new Date(ctx.profile.birth_date)),
    sex: ctx.profile.sex ?? undefined,
    weight_kg: ctx.weight_kg,
    height_cm: Number(ctx.profile.height_cm),
    goal: ctx.goal.goal,
    daily_activity: ctx.goal.daily_activity,
    sessions_per_week: ctx.goal.training_days.length,
    session_minutes: ctx.goal.session_minutes,
    style: ctx.prefs.style,
    health: ctx.health
      ? { pregnant_or_lactating: ctx.health.pregnant_or_lactating, conditions: ctx.health.conditions as HealthCondition[] }
      : undefined,
  });
}

/** Lunes de la semana de `d` (YYYY-MM-DD, UTC). */
export function weekStart(d = new Date()): string {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dow = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - dow);
  return x.toISOString().slice(0, 10);
}

export async function generateAndSaveMealPlan(supabase: SupabaseClient, userId: string, ctx: UserContext, opts: { week?: string; calorieDelta?: number } = {}) {
  const catalog = await loadCatalog(supabase);
  const energy = energyFor(ctx);
  const targets = { ...energy.target };
  if (opts.calorieDelta) {
    // Los ajustes semanales nunca bajan del mínimo seguro ni aplican déficit si no está permitido.
    let delta = opts.calorieDelta;
    if (delta < 0 && !energy.deficit_allowed) delta = 0;
    const min = safeMinimumKcal(ctx.profile.sex ?? undefined, energy.bmr);
    if (targets.kcal + delta < min) delta = Math.min(0, min - targets.kcal);
    targets.kcal += delta;
    targets.carbs_g = Math.max(0, targets.carbs_g + Math.round(delta / 4));
  }
  const restrictions: Restrictions = {
    allergies: ctx.prefs.allergies as Allergen[],
    intolerances: ctx.prefs.intolerances,
    excluded_foods: ctx.prefs.excluded_foods,
    style: ctx.prefs.style,
    budget: ctx.prefs.budget,
    favorite_foods: ctx.prefs.favorite_foods,
  };
  // Semilla criptográficamente aleatoria: cada renovación produce un menú distinto.
  const seed = crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff;
  const plan = generateWeekPlan({
    targets, meals_per_day: ctx.prefs.meals_per_day, restrictions, templates: catalog.templates, catalog: catalog.foods, seed,
  });

  const week = opts.week ?? weekStart();
  const { data: row, error } = await supabase
    .from("meal_plans")
    .insert({
      user_id: userId, week_start: week, seed, engine_version: plan.engine_version,
      targets: { ...targets, calorie_delta: opts.calorieDelta ?? 0, tdee: energy.tdee, tdee_range: energy.tdee_range, bmr: energy.bmr, notices: energy.notices, deficit_allowed: energy.deficit_allowed },
    })
    .select("id")
    .single();
  if (error) throw new Error("No pudimos guardar el plan de alimentación.");

  const meals = plan.days.flatMap((d) =>
    d.meals.map((m) => ({
      plan_id: row.id, user_id: userId, day_index: d.day_index, slot: m.slot, template_id: m.template_id, name: m.name,
      items: m.items, kcal: m.kcal, protein_g: m.protein_g, carbs_g: m.carbs_g, fat_g: m.fat_g,
      alternatives: m.alternatives.map((a) => ({ template_id: a.template_id, name: a.name, items: a.items, kcal: a.kcal, protein_g: a.protein_g, carbs_g: a.carbs_g, fat_g: a.fat_g, prep_minutes: a.prep_minutes, instructions: a.instructions })),
    })),
  );
  const { error: mErr } = await supabase.from("plan_meals").insert(meals);
  if (mErr) {
    await supabase.from("meal_plans").delete().eq("id", row.id);
    throw new Error("No pudimos guardar las comidas del plan.");
  }
  return row.id as string;
}

export async function generateAndSaveProgram(supabase: SupabaseClient, userId: string, ctx: UserContext) {
  const catalog = await loadCatalog(supabase);
  const program = generateProgram({
    goal: ctx.goal.goal,
    experience: ctx.goal.experience,
    training_days: ctx.goal.training_days,
    session_minutes: ctx.goal.session_minutes,
    location: ctx.goal.location,
    equipment: ctx.goal.equipment as Equipment[],
    limitations: ctx.goal.limitations as Limitation[],
    exercises: catalog.exercises,
  });

  // Conserva las cargas de trabajo conseguidas en la rutina anterior para los ejercicios que se repiten.
  const { data: oldLoads } = await supabase
    .from("program_exercises").select("exercise_slug, load_kg, program_days!inner(workout_programs!inner(active))")
    .eq("user_id", userId).eq("program_days.workout_programs.active", true).not("load_kg", "is", null);
  const loads = new Map((oldLoads ?? []).map((r) => [r.exercise_slug as string, Number(r.load_kg)]));

  await supabase.from("workout_programs").update({ active: false }).eq("user_id", userId).eq("active", true);
  const { data: prog, error } = await supabase
    .from("workout_programs")
    .insert({ user_id: userId, split: program.split, engine_version: program.engine_version, active: true })
    .select("id")
    .single();
  if (error) throw new Error("No pudimos guardar la rutina.");

  for (const day of program.days) {
    const { data: d, error: dErr } = await supabase
      .from("program_days")
      .insert({ program_id: prog.id, user_id: userId, position: day.position, weekday: day.weekday, name: day.name, warmup: day.warmup })
      .select("id")
      .single();
    if (dErr) throw new Error("No pudimos guardar los días de la rutina.");
    const { error: eErr } = await supabase.from("program_exercises").insert(
      day.exercises.map((p, i) => ({
        day_id: d.id, user_id: userId, position: i, exercise_slug: p.exercise_slug, sets: p.sets, rep_min: p.rep_min, rep_max: p.rep_max,
        duration_seconds: p.duration_seconds ?? null, rest_seconds: p.rest_seconds, target_rir: p.target_rir, load_guidance: p.load_guidance,
        load_kg: loads.get(p.exercise_slug) ?? null,
      })),
    );
    if (eErr) throw new Error("No pudimos guardar los ejercicios de la rutina.");
  }
  return { id: prog.id as string, notes: program.notes, split_label: program.split_label };
}
