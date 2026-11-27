import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Data Access Layer: único punto para obtener la identidad del usuario en servidor.
 * getClaims() valida la firma del JWT (no se confía en la cookie sin verificar).
 */
export const getSessionUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub as string, email: (claims.email as string | undefined) ?? null, supabase };
});

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export type ProfileRow = {
  id: string; display_name: string; birth_date: string | null; sex: "female" | "male" | null; height_cm: number | null;
  unit_system: "metric" | "imperial"; country: string | null; locale: string; currency: string; timezone: string; onboarding_completed_at: string | null;
};
export type GoalRow = {
  id: string; goal: "gain_muscle" | "lose_fat" | "recomposition" | "endurance" | "maintain";
  experience: "beginner" | "intermediate" | "advanced"; training_days: number[]; session_minutes: number;
  location: "gym" | "home" | "outdoor"; equipment: string[]; limitations: string[];
  daily_activity: "sedentary" | "light" | "moderate" | "high"; target_weight_kg: number | null; expectations: string | null; created_at: string;
};
export type NutritionPrefsRow = {
  style: "balanced" | "budget" | "high_protein" | "traditional" | "vegetarian" | "lactose_free"; meals_per_day: 3 | 4 | 5;
  allergies: string[]; intolerances: string[]; excluded_foods: string[]; favorite_foods: string[]; budget: "low" | "medium" | "high";
};
export type HealthRow = { pregnant_or_lactating: boolean; conditions: string[]; injury_notes: string | null };

/** Perfil completo del usuario actual. Redirige al onboarding si no está terminado. */
export const getUserBundle = cache(async (opts: { requireOnboarding?: boolean } = { requireOnboarding: true }) => {
  const user = await requireUser();
  const { supabase, id } = user;
  const [profile, goal, prefs, health, weight] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).single<ProfileRow>(),
    supabase.from("goals").select("*").eq("user_id", id).eq("active", true).maybeSingle<GoalRow>(),
    supabase.from("nutrition_preferences").select("*").eq("user_id", id).maybeSingle<NutritionPrefsRow>(),
    supabase.from("health_screening").select("*").eq("user_id", id).maybeSingle<HealthRow>(),
    supabase.from("body_metrics").select("measured_on, weight_kg").eq("user_id", id).not("weight_kg", "is", null)
      .order("measured_on", { ascending: false }).limit(60),
  ]);
  if (profile.error) throw new Error("No pudimos cargar tu perfil.");
  if (opts.requireOnboarding !== false && (!profile.data.onboarding_completed_at || !goal.data || !prefs.data)) redirect("/bienvenida");
  return {
    user,
    profile: profile.data,
    goal: goal.data,
    prefs: prefs.data,
    health: health.data,
    weighIns: (weight.data ?? []).map((w) => ({ date: w.measured_on as string, weight_kg: Number(w.weight_kg) })),
  };
});
