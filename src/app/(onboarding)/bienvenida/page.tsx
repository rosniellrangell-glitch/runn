import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { Logo } from "@/components/ui";
import type { OnboardingInput } from "@/lib/validation/onboarding";
import { Wizard } from "./wizard";

export const metadata: Metadata = { title: "Tu plan" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  const { editar } = await searchParams;
  const { supabase, id } = await requireUser();
  const [{ data: profile }, { data: foods }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).single(),
    supabase.from("foods").select("id, name_es, category").order("name_es"),
  ]);
  const editing = Boolean(profile?.onboarding_completed_at);
  if (editing && editar !== "1") redirect("/hoy");

  let initial: Partial<OnboardingInput> | undefined;
  if (editing) {
    const [{ data: goal }, { data: prefs }, { data: health }, { data: weight }] = await Promise.all([
      supabase.from("goals").select("*").eq("user_id", id).eq("active", true).maybeSingle(),
      supabase.from("nutrition_preferences").select("*").eq("user_id", id).maybeSingle(),
      supabase.from("health_screening").select("*").eq("user_id", id).maybeSingle(),
      supabase.from("body_metrics").select("weight_kg").eq("user_id", id).not("weight_kg", "is", null).order("measured_on", { ascending: false }).limit(1).maybeSingle(),
    ]);
    initial = {
      unit_system: profile.unit_system, height_cm: Number(profile.height_cm), sex: profile.sex, country: profile.country,
      ...(weight ? { weight_kg: Number(weight.weight_kg) } : {}),
      ...(goal ? {
        goal: goal.goal, target_weight_kg: goal.target_weight_kg === null ? null : Number(goal.target_weight_kg), expectations: goal.expectations,
        experience: goal.experience, training_days: goal.training_days, session_minutes: goal.session_minutes, location: goal.location,
        equipment: goal.equipment, limitations: goal.limitations, daily_activity: goal.daily_activity,
      } : {}),
      ...(prefs ? {
        style: prefs.style, meals_per_day: prefs.meals_per_day, allergies: prefs.allergies, lactose_intolerant: prefs.intolerances.includes("lactose"),
        excluded_foods: prefs.excluded_foods, favorite_foods: prefs.favorite_foods, budget: prefs.budget,
      } : {}),
      ...(health ? { health_consent: true, pregnant_or_lactating: health.pregnant_or_lactating, conditions: health.conditions, injury_notes: health.injury_notes } : {}),
    };
  }

  return (
    <div className="mx-auto min-h-dvh max-w-2xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <Logo />
        {editing && <Link href="/perfil" className="text-sm text-mute hover:text-chalk">Cancelar</Link>}
      </div>
      <Wizard name={profile?.display_name ?? ""} foods={(foods ?? []).filter((f) => f.id !== "olive_oil")} initial={initial} editing={editing} />
    </div>
  );
}
