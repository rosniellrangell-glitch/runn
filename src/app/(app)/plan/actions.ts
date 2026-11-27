"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUserBundle, requireUser } from "@/lib/dal";
import { generateAndSaveMealPlan } from "@/lib/services/plans";
import { cumulativeCalorieDelta } from "@/lib/services/tracking";

const uuid = z.uuid();

export async function toggleMealCompleted(mealId: string, completed: boolean) {
  const id = uuid.parse(mealId);
  const { supabase } = await requireUser();
  // RLS garantiza que solo se actualiza una comida del propio usuario.
  const { error } = await supabase.from("plan_meals").update({ completed_at: completed ? new Date().toISOString() : null }).eq("id", id);
  if (error) throw new Error("No pudimos actualizar la comida.");
  revalidatePath("/hoy");
  revalidatePath("/plan");
}

/** Intercambia la comida por una alternativa equivalente (mismas kcal y proteína aproximadas). */
export async function swapMeal(mealId: string, altIndex: number) {
  const id = uuid.parse(mealId);
  const idx = z.number().int().min(0).max(5).parse(altIndex);
  const { supabase } = await requireUser();
  const { data: meal, error } = await supabase.from("plan_meals").select("*").eq("id", id).single();
  if (error || !meal) throw new Error("Comida no encontrada.");
  const alt = meal.alternatives?.[idx];
  if (!alt) throw new Error("Alternativa no disponible.");
  const previous = { template_id: meal.template_id, name: meal.name, items: meal.items, kcal: meal.kcal, protein_g: meal.protein_g, carbs_g: meal.carbs_g, fat_g: meal.fat_g, prep_minutes: alt.prep_minutes, instructions: [] as string[] };
  const alternatives = [...meal.alternatives];
  alternatives[idx] = previous;
  const { error: uErr } = await supabase.from("plan_meals").update({
    template_id: alt.template_id, name: alt.name, items: alt.items, kcal: alt.kcal, protein_g: alt.protein_g, carbs_g: alt.carbs_g, fat_g: alt.fat_g, alternatives,
  }).eq("id", id);
  if (uErr) throw new Error("No pudimos cambiar la comida.");
  revalidatePath("/plan", "layout");
  revalidatePath("/hoy");
}

export async function regenerateMealPlan(): Promise<{ error?: string } | undefined> {
  const { user, profile, goal, prefs, health, weighIns } = await getUserBundle();
  if (!goal || !prefs) return { error: "Completa tu perfil primero." };
  const { count } = await user.supabase
    .from("meal_plans").select("id", { count: "exact", head: true }).eq("user_id", user.id)
    .gte("created_at", new Date(Date.now() - 86400000).toISOString());
  if ((count ?? 0) >= 5) return { error: "Has renovado el menú varias veces hoy. Vuelve a intentarlo mañana." };
  const weight = weighIns[0]?.weight_kg;
  if (!weight) return { error: "Registra tu peso actual en Progreso para calcular el menú." };
  try {
    const calorieDelta = await cumulativeCalorieDelta(user.supabase, user.id, goal.created_at);
    await generateAndSaveMealPlan(user.supabase, user.id, { profile, goal, prefs, health, weight_kg: weight }, { calorieDelta });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No pudimos generar el menú." };
  }
  revalidatePath("/plan", "layout");
  revalidatePath("/hoy");
}
