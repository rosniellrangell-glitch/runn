"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUserBundle, requireUser } from "@/lib/dal";
import { buildWeeklyReview, localDate, mondayOf } from "@/lib/services/tracking";
import { getCurrentMealPlan } from "@/lib/services/queries";

const schema = z.object({
  weight_kg: z.coerce.number().min(25, "Revisa el peso.").max(400, "Revisa el peso."),
  measured_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => new Date(d) <= new Date(), "La fecha no puede ser futura."),
});

export async function logWeight(_: unknown, form: FormData): Promise<{ error?: string; ok?: boolean }> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { supabase, id } = await requireUser();
  const { error } = await supabase.from("body_metrics").upsert({ user_id: id, ...parsed.data }, { onConflict: "user_id,measured_on" });
  if (error) return { error: "No pudimos guardar el peso." };
  revalidatePath("/progreso");
  revalidatePath("/hoy");
  return { ok: true };
}

export async function deleteWeight(date: string) {
  const d = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(date);
  const { supabase, id } = await requireUser();
  await supabase.from("body_metrics").delete().eq("user_id", id).eq("measured_on", d);
  revalidatePath("/progreso");
}

const cm = z.preprocess((v) => (v === "" || v === null ? null : v), z.coerce.number().min(10).max(250).nullable());
const measureSchema = z.object({
  measured_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => new Date(d) <= new Date(), "La fecha no puede ser futura."),
  waist_cm: cm, hip_cm: cm, chest_cm: cm, arm_cm: cm, thigh_cm: cm,
});

export async function logMeasurements(_: unknown, form: FormData): Promise<{ error?: string; ok?: boolean }> {
  const parsed = measureSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Revisa las medidas: deben estar en centímetros." };
  const { measured_on, ...m } = parsed.data;
  const values = Object.fromEntries(Object.entries(m).filter(([, v]) => v !== null));
  if (Object.keys(values).length === 0) return { error: "Indica al menos una medida." };
  const { supabase, id } = await requireUser();
  const { error } = await supabase.from("body_metrics").upsert({ user_id: id, measured_on, ...values }, { onConflict: "user_id,measured_on" });
  if (error) return { error: "No pudimos guardar las medidas." };
  revalidatePath("/progreso");
  return { ok: true };
}

export async function runWeeklyReview(): Promise<{ error?: string } | undefined> {
  const { user, profile, goal, weighIns } = await getUserBundle();
  if (!goal) return { error: "Completa tu perfil primero." };
  const thisMonday = mondayOf(localDate(profile.timezone));
  const lastMonday = new Date(new Date(thisMonday + "T12:00:00Z").getTime() - 7 * 86400000).toISOString().slice(0, 10);
  const { data: firstPlan } = await user.supabase.from("meal_plans").select("week_start").eq("user_id", user.id).order("week_start").limit(1).maybeSingle();
  if (!firstPlan || firstPlan.week_start > lastMonday) return { error: "Aún no has completado una semana con RUNN. Vuelve el lunes." };
  const current = await getCurrentMealPlan(user.supabase, user.id);
  await buildWeeklyReview(user.supabase, user.id, {
    weekStart: lastMonday, goal: goal.goal, trainingDays: goal.training_days.length,
    deficitAllowed: current?.plan.targets.deficit_allowed ?? false, weighIns,
  });
  revalidatePath("/progreso");
  revalidatePath("/hoy");
}
