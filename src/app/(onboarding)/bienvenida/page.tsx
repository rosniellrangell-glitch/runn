import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { Logo } from "@/components/ui";
import { Wizard } from "./wizard";

export const metadata: Metadata = { title: "Tu plan" };

export default async function OnboardingPage() {
  const { supabase, id } = await requireUser();
  const [{ data: profile }, { data: foods }] = await Promise.all([
    supabase.from("profiles").select("display_name, onboarding_completed_at, birth_date").eq("id", id).single(),
    supabase.from("foods").select("id, name_es, category").order("name_es"),
  ]);
  if (profile?.onboarding_completed_at) redirect("/hoy");
  return (
    <div className="mx-auto min-h-dvh max-w-2xl px-4 py-8 sm:px-6">
      <Logo />
      <Wizard name={profile?.display_name ?? ""} foods={(foods ?? []).filter((f) => f.category !== "fat" || f.id !== "olive_oil")} />
    </div>
  );
}
