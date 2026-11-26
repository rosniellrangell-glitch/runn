import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Food } from "@/lib/engine/types";
import type { MealTemplate } from "@/lib/engine/data/meal-templates";
import type { Exercise } from "@/lib/engine/data/exercises";

/** Carga los catálogos desde la base de datos (fuente editable por el equipo de contenido). */
export async function loadCatalog(supabase: SupabaseClient) {
  const [foods, templates, exercises] = await Promise.all([
    supabase.from("foods").select("*"),
    supabase.from("meal_templates").select("*").eq("active", true),
    supabase.from("exercises").select("*").eq("active", true),
  ]);
  if (foods.error || templates.error || exercises.error) throw new Error("No pudimos cargar el catálogo.");
  if (!foods.data.length || !templates.data.length || !exercises.data.length)
    throw new Error("El catálogo está vacío. Ejecuta la semilla (supabase/seed/catalog.sql).");

  const foodList: Food[] = foods.data.map((f) => ({
    id: f.id, name_es: f.name_es, group: f.category, basis: f.basis,
    kcal: Number(f.kcal), protein_g: Number(f.protein_g), carbs_g: Number(f.carbs_g), fat_g: Number(f.fat_g), fiber_g: Number(f.fiber_g),
    unit_name: f.unit_name ?? undefined, unit_grams: f.unit_grams ? Number(f.unit_grams) : undefined,
    allergens: f.allergens, tags: f.tags, cost_tier: f.cost_tier, source: f.source, source_ref: f.source_ref ?? undefined,
  }));
  const tpl: MealTemplate[] = templates.data.map((t) => ({
    id: t.id, name_es: t.name_es, slots: t.slots, styles: t.styles, prep_minutes: t.prep_minutes, instructions: t.instructions, items: t.items,
  }));
  const ex: Exercise[] = exercises.data.map((x) => ({
    slug: x.slug, name_es: x.name_es, primary_muscles: x.primary_muscles, secondary_muscles: x.secondary_muscles,
    equipment: x.equipment, pattern: x.pattern, difficulty: x.difficulty, stresses: x.stresses,
    timed: x.timed,
    cues: x.cues, common_errors: x.common_errors, alternatives: x.alternatives, media_url: x.media_url ?? undefined,
  }));
  return { foods: new Map(foodList.map((f) => [f.id, f])), templates: tpl, exercises: ex };
}
