/**
 * Genera supabase/seed/catalog.sql desde los catálogos TypeScript (fuente única).
 * Uso: npm run db:seed:generate
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { FOODS, FOOD_DATASET_VERSION } from "../src/lib/engine/data/foods";
import { MEAL_TEMPLATES, TEMPLATE_DATASET_VERSION } from "../src/lib/engine/data/meal-templates";
import { EXERCISES } from "../src/lib/engine/data/exercises";

const q = (v: unknown): string => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  return `'${String(v).replace(/'/g, "''")}'`;
};
const arr = (xs: readonly string[], type = "text") => `array[${xs.map(q).join(",")}]::${type}[]`;
const json = (v: unknown) => `${q(JSON.stringify(v))}::jsonb`;

const lines: string[] = [
  "-- GENERADO AUTOMÁTICAMENTE por scripts/generate-seed.ts. No editar a mano.",
  "begin;",
];

for (const f of FOODS) {
  lines.push(
    `insert into public.foods (id,name_es,category,basis,kcal,protein_g,carbs_g,fat_g,fiber_g,unit_name,unit_grams,allergens,tags,cost_tier,source,source_ref,dataset_version) values (` +
      [q(f.id), q(f.name_es), q(f.group), q(f.basis), f.kcal, f.protein_g, f.carbs_g, f.fat_g, f.fiber_g, q(f.unit_name), q(f.unit_grams),
        arr(f.allergens), arr(f.tags), f.cost_tier, q(f.source), q(f.source_ref), q(FOOD_DATASET_VERSION)].join(",") +
      `) on conflict (id) do update set name_es=excluded.name_es, category=excluded.category, basis=excluded.basis, kcal=excluded.kcal, protein_g=excluded.protein_g, carbs_g=excluded.carbs_g, fat_g=excluded.fat_g, fiber_g=excluded.fiber_g, unit_name=excluded.unit_name, unit_grams=excluded.unit_grams, allergens=excluded.allergens, tags=excluded.tags, cost_tier=excluded.cost_tier, source=excluded.source, dataset_version=excluded.dataset_version, updated_at=now();`,
  );
}
for (const t of MEAL_TEMPLATES) {
  lines.push(
    `insert into public.meal_templates (id,name_es,slots,styles,prep_minutes,instructions,items,dataset_version) values (` +
      [q(t.id), q(t.name_es), arr(t.slots, "public.meal_slot"), arr(t.styles, "public.diet_style"), t.prep_minutes, arr(t.instructions), json(t.items), q(TEMPLATE_DATASET_VERSION)].join(",") +
      `) on conflict (id) do update set name_es=excluded.name_es, slots=excluded.slots, styles=excluded.styles, prep_minutes=excluded.prep_minutes, instructions=excluded.instructions, items=excluded.items, dataset_version=excluded.dataset_version;`,
  );
}
for (const x of EXERCISES) {
  lines.push(
    `insert into public.exercises (slug,name_es,primary_muscles,secondary_muscles,equipment,pattern,difficulty,stresses,cues,common_errors,alternatives,media_url,timed) values (` +
      [q(x.slug), q(x.name_es), arr(x.primary_muscles), arr(x.secondary_muscles), arr(x.equipment), q(x.pattern), x.difficulty, arr(x.stresses), arr(x.cues), arr(x.common_errors), arr(x.alternatives), q(x.media_url), q(!!x.timed)].join(",") +
      `) on conflict (slug) do update set name_es=excluded.name_es, primary_muscles=excluded.primary_muscles, secondary_muscles=excluded.secondary_muscles, equipment=excluded.equipment, pattern=excluded.pattern, difficulty=excluded.difficulty, stresses=excluded.stresses, cues=excluded.cues, common_errors=excluded.common_errors, alternatives=excluded.alternatives, timed=excluded.timed;`,
  );
}
lines.push("commit;", "");
const out = path.join(__dirname, "..", "supabase", "seed", "catalog.sql");
writeFileSync(out, lines.join("\n"));
console.log(`Semilla escrita: ${FOODS.length} alimentos, ${MEAL_TEMPLATES.length} plantillas, ${EXERCISES.length} ejercicios → ${out}`);
