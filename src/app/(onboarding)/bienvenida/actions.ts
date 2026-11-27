"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { onboardingSchema } from "@/lib/validation/onboarding";
import { generateAndSaveMealPlan, generateAndSaveProgram, type UserContext } from "@/lib/services/plans";
import { LEGAL_VERSION } from "@/lib/validation/auth";
import { NoCompatibleMealsError } from "@/lib/engine/meal-plan";
import { revalidatePath } from "next/cache";

export type OnboardingResult = { error?: string; field?: string } | undefined;

export async function completeOnboarding(raw: unknown): Promise<OnboardingResult> {
  const parsed = onboardingSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.message, field: String(issue.path[0] ?? "") };
  }
  const v = parsed.data;
  const { supabase, id } = await requireUser();
  const today = new Date().toISOString().slice(0, 10);

  const { data: profile, error: pErr } = await supabase
    .from("profiles")
    .update({ height_cm: v.height_cm, sex: v.sex, unit_system: v.unit_system, country: v.country })
    .eq("id", id)
    .select("*")
    .single();
  if (pErr) return { error: "No pudimos guardar tu perfil. Inténtalo de nuevo." };
  if (!profile.birth_date) return { error: "Falta tu fecha de nacimiento. Contacta con soporte." };

  await supabase.from("goals").update({ active: false }).eq("user_id", id).eq("active", true);
  const { data: goal, error: gErr } = await supabase
    .from("goals")
    .insert({
      user_id: id, goal: v.goal, experience: v.experience, training_days: v.training_days, session_minutes: v.session_minutes,
      location: v.location, equipment: v.location === "gym" ? [] : v.equipment, limitations: v.limitations,
      daily_activity: v.daily_activity, target_weight_kg: v.target_weight_kg, expectations: v.expectations, active: true,
    })
    .select("*")
    .single();
  if (gErr) return { error: "No pudimos guardar tus objetivos." };

  const prefs = {
    user_id: id, style: v.style, meals_per_day: v.meals_per_day, allergies: v.allergies,
    intolerances: v.lactose_intolerant ? ["lactose"] : [], excluded_foods: v.excluded_foods, favorite_foods: v.favorite_foods, budget: v.budget,
  };
  const { error: nErr } = await supabase.from("nutrition_preferences").upsert(prefs);
  if (nErr) return { error: "No pudimos guardar tus preferencias de alimentación." };

  // Datos de salud solo con consentimiento explícito; sin él no se guardan.
  await supabase.from("consents").insert({ user_id: id, kind: "health_data", granted: v.health_consent, document_version: LEGAL_VERSION });
  let health = null;
  if (v.health_consent) {
    const { data } = await supabase
      .from("health_screening")
      .upsert({ user_id: id, pregnant_or_lactating: v.pregnant_or_lactating, conditions: v.conditions, injury_notes: v.injury_notes })
      .select("*")
      .single();
    health = data;
  } else {
    await supabase.from("health_screening").delete().eq("user_id", id);
  }

  await supabase.from("body_metrics").upsert({ user_id: id, measured_on: today, weight_kg: v.weight_kg }, { onConflict: "user_id,measured_on" });

  const ctx: UserContext = { profile, goal, prefs: { ...prefs, meals_per_day: v.meals_per_day }, health, weight_kg: v.weight_kg };
  try {
    await generateAndSaveProgram(supabase, id, ctx);
    await generateAndSaveMealPlan(supabase, id, ctx);
  } catch (e) {
    if (e instanceof NoCompatibleMealsError)
      return { error: "Con tantas exclusiones no encontramos comidas compatibles. Quita algún alimento excluido e inténtalo de nuevo.", field: "excluded_foods" };
    return { error: e instanceof Error ? e.message : "No pudimos generar tu plan." };
  }

  const firstTime = !profile.onboarding_completed_at;
  if (firstTime) await supabase.from("profiles").update({ onboarding_completed_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/", "layout");
  redirect(firstTime ? "/hoy?nuevo=1" : "/perfil?actualizado=1");
}
