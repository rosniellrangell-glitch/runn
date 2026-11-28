import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Macros, MealSlot } from "@/lib/engine/types";
import type { PlannedItem } from "@/lib/engine/meal-plan";

export type PlanMealRow = Macros & {
  id: string; plan_id: string; day_index: number; slot: MealSlot; template_id: string; name: string;
  items: PlannedItem[]; alternatives: (Macros & { template_id: string; name: string; items: PlannedItem[]; prep_minutes: number; instructions: string[] })[];
  completed_at: string | null;
};
export type MealPlanRow = {
  id: string; week_start: string; created_at: string; engine_version: string;
  targets: Macros & { tdee: number; tdee_range: [number, number]; bmr: number; deficit_allowed: boolean; notices: { code: string; message: string }[] };
};

const SLOT_ORDER: MealSlot[] = ["breakfast", "snack_am", "lunch", "snack_pm", "dinner"];

/** Índice de día (0 = lunes) en la zona horaria del usuario. */
export function todayIndex(timezone = "UTC", now = new Date()): number {
  const wd = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: timezone }).format(now);
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(wd);
}

export async function getCurrentMealPlan(supabase: SupabaseClient, userId: string) {
  const { data: plan } = await supabase
    .from("meal_plans").select("*").eq("user_id", userId)
    .order("week_start", { ascending: false }).order("created_at", { ascending: false })
    .limit(1).maybeSingle<MealPlanRow>();
  if (!plan) return null;
  const { data: meals, error } = await supabase.from("plan_meals").select("*").eq("plan_id", plan.id).returns<PlanMealRow[]>();
  if (error) throw new Error("No pudimos cargar tus comidas.");
  const sorted = (meals ?? []).sort((a, b) => a.day_index - b.day_index || SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));
  return { plan, meals: sorted };
}

export type ProgramExerciseRow = {
  id: string; position: number; exercise_slug: string; sets: number; rep_min: number; rep_max: number; duration_seconds: number | null;
  rest_seconds: number; target_rir: number; load_kg: number | null; load_guidance: string;
  exercises: { name_es: string; primary_muscles: string[]; secondary_muscles: string[]; difficulty: number; timed: boolean; cues: string[]; common_errors: string[] };
};
export type ProgramDayRow = { id: string; position: number; weekday: number; name: string; warmup: string[]; program_exercises: ProgramExerciseRow[] };

export async function getActiveProgram(supabase: SupabaseClient, userId: string) {
  const { data: program } = await supabase
    .from("workout_programs").select("id, split, created_at").eq("user_id", userId).eq("active", true).maybeSingle();
  if (!program) return null;
  const { data: days, error } = await supabase
    .from("program_days")
    .select("id, position, weekday, name, warmup, program_exercises(id, position, exercise_slug, sets, rep_min, rep_max, duration_seconds, rest_seconds, target_rir, load_kg, load_guidance, exercises(name_es, primary_muscles, secondary_muscles, difficulty, timed, cues, common_errors))")
    .eq("program_id", program.id)
    .order("weekday")
    .returns<ProgramDayRow[]>();
  if (error) throw new Error("No pudimos cargar tu rutina.");
  for (const d of days ?? []) d.program_exercises.sort((a, b) => a.position - b.position);
  return { program, days: days ?? [] };
}

export function sumMacros(list: Macros[]): Macros {
  return list.reduce(
    (a, b) => ({ kcal: a.kcal + Number(b.kcal), protein_g: a.protein_g + Number(b.protein_g), carbs_g: a.carbs_g + Number(b.carbs_g), fat_g: a.fat_g + Number(b.fat_g) }),
    { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
  );
}

export const SPLIT_LABEL: Record<string, string> = {
  full_body: "Cuerpo completo",
  upper_lower: "Tren superior / tren inferior",
  ul_ppl: "Superior / inferior + empuje, tirón y piernas",
  ppl: "Empuje, tirón y piernas",
};
