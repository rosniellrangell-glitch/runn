/**
 * Generador de planes semanales de alimentación.
 *
 * 1. Filtra plantillas según alergias, exclusiones y estilo. Los alimentos secundarios
 *    incompatibles se sustituyen por un equivalente del mismo grupo; si el alimento que da
 *    nombre al plato es incompatible, la plantilla se descarta.
 * 2. Reparte las calorías y proteínas del día entre las comidas.
 * 3. Escala cada plato con dos factores (fuentes de proteína / resto) resolviendo un sistema
 *    2×2 para aproximar kcal y proteína objetivo; las verduras quedan fijas.
 * 4. Recalcula todos los macros desde el catálogo tras redondear las porciones, de modo que
 *    las cantidades y los valores mostrados siempre son coherentes.
 */
import type { Allergen, Budget, DietStyle, Food, Macros, MealSlot } from "./types";
import type { MealTemplate, TemplateItem } from "./data/meal-templates";
import { createRng, weightedPick } from "./rng";

export const MEAL_ENGINE_VERSION = "meals-1.0.0";

export interface Restrictions {
  allergies: Allergen[];
  /** Intolerancias: por ahora 'lactose'. */
  intolerances: string[];
  excluded_foods: string[];
  style: DietStyle;
  budget: Budget;
  favorite_foods?: string[];
}

export interface PlannedItem extends Macros {
  food_id: string;
  name: string;
  grams: number;
  basis: Food["basis"];
  unit_label?: string;
}

export interface PlannedMeal extends Macros {
  slot: MealSlot;
  template_id: string;
  name: string;
  prep_minutes: number;
  instructions: string[];
  items: PlannedItem[];
  target: Macros;
}

export interface PlannedDay {
  day_index: number;
  meals: (PlannedMeal & { alternatives: PlannedMeal[] })[];
  totals: Macros;
}

export interface WeekPlan {
  engine_version: string;
  seed: number;
  targets: Macros;
  days: PlannedDay[];
  excluded_templates: number;
}

export const SLOTS_BY_MEALS: Record<number, MealSlot[]> = {
  3: ["breakfast", "lunch", "dinner"],
  4: ["breakfast", "lunch", "snack_pm", "dinner"],
  5: ["breakfast", "snack_am", "lunch", "snack_pm", "dinner"],
};

const SHARE: Record<number, Partial<Record<MealSlot, number>>> = {
  3: { breakfast: 0.3, lunch: 0.4, dinner: 0.3 },
  4: { breakfast: 0.25, lunch: 0.35, snack_pm: 0.1, dinner: 0.3 },
  5: { breakfast: 0.2, snack_am: 0.1, lunch: 0.3, snack_pm: 0.1, dinner: 0.3 },
};

// ───────────── Restricciones ─────────────

export function excludedTags(r: Restrictions): string[] {
  const tags: string[] = [];
  if (r.style === "vegetarian") tags.push("meat", "fish");
  if (r.style === "lactose_free" || r.intolerances.includes("lactose")) tags.push("lactose");
  if (r.style === "budget" || r.budget === "low") tags.push("supplement");
  return tags;
}

export function isFoodAllowed(food: Food, r: Restrictions): boolean {
  if (r.excluded_foods.includes(food.id)) return false;
  if (food.allergens.some((a) => r.allergies.includes(a))) return false;
  const tags = excludedTags(r);
  if (food.tags.some((t) => tags.includes(t))) return false;
  if ((r.style === "budget" || r.budget === "low") && food.cost_tier === 3) return false;
  return true;
}

const PRIMARY_MACRO: Record<Food["group"], keyof Macros> = {
  protein: "protein_g",
  legume: "protein_g",
  dairy_drink: "kcal",
  starch: "carbs_g",
  fruit: "carbs_g",
  veg: "kcal",
  fat: "fat_g",
};

/** Gramos de `to` equivalentes a `grams` de `from` según el macro principal del grupo. */
export function equivalentGrams(from: Food, to: Food, grams: number): number {
  const m = PRIMARY_MACRO[from.group];
  const perGramFrom = from[m] / 100;
  const perGramTo = to[m] / 100;
  if (perGramTo <= 0) return grams;
  return (grams * perGramFrom) / perGramTo;
}

/** Alimentos equivalentes y compatibles para sustituir un ingrediente. */
export function substitutesFor(
  foodId: string,
  grams: number,
  catalog: ReadonlyMap<string, Food>,
  r: Restrictions,
  exclude: string[] = [],
  limit = 3,
): { food: Food; grams: number }[] {
  const from = catalog.get(foodId);
  if (!from) return [];
  const m = PRIMARY_MACRO[from.group];
  return [...catalog.values()]
    .filter((f) => f.group === from.group && f.id !== from.id && !exclude.includes(f.id) && isFoodAllowed(f, r))
    .map((f) => ({ food: f, grams: equivalentGrams(from, f, grams) }))
    // Preferir alimentos con densidad del macro principal parecida y porciones razonables.
    .sort((x, y) => Math.abs(x.food[m] - from[m]) - Math.abs(y.food[m] - from[m]))
    .filter((s) => s.grams > 0 && s.grams <= grams * 4)
    .slice(0, limit)
    .map((s) => ({ food: s.food, grams: roundGrams(s.food, s.grams) }));
}

/** Adapta una plantilla a las restricciones. Devuelve null si no es compatible. */
export function adaptTemplate(t: MealTemplate, catalog: ReadonlyMap<string, Food>, r: Restrictions): MealTemplate | null {
  const items: TemplateItem[] = [];
  for (const item of t.items) {
    const food = catalog.get(item.food_id);
    if (!food) return null;
    if (isFoodAllowed(food, r)) {
      items.push(item);
      continue;
    }
    if (item.key) return null;
    const used = t.items.map((x) => x.food_id);
    const [sub] = substitutesFor(item.food_id, item.grams, catalog, r, used, 1);
    if (!sub) {
      if (food.group === "veg" || food.group === "fat") continue; // prescindible
      return null;
    }
    items.push({ food_id: sub.food.id, grams: sub.grams });
  }
  return { ...t, items };
}

// ───────────── Escalado ─────────────

export function macrosOf(food: Food, grams: number): Macros {
  const k = grams / 100;
  return {
    kcal: food.kcal * k,
    protein_g: food.protein_g * k,
    carbs_g: food.carbs_g * k,
    fat_g: food.fat_g * k,
  };
}

const sum = (list: Macros[]): Macros =>
  list.reduce(
    (a, b) => ({ kcal: a.kcal + b.kcal, protein_g: a.protein_g + b.protein_g, carbs_g: a.carbs_g + b.carbs_g, fat_g: a.fat_g + b.fat_g }),
    { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
  );

export function roundGrams(food: Food, grams: number): number {
  if (food.unit_grams && food.group === "protein" && food.unit_grams <= 60) {
    // Huevos y claras: unidades enteras.
    return Math.max(1, Math.round(grams / food.unit_grams)) * food.unit_grams;
  }
  if (food.group === "fat" && food.kcal > 500) return Math.max(3, Math.round(grams));
  return Math.max(5, Math.round(grams / 5) * 5);
}

const isProteinScaler = (f: Food) => f.group === "protein" || f.group === "legume";
const SCALE_MIN = 0.4;
const SCALE_MAX = 3;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function fitTemplate(t: MealTemplate, target: Macros, catalog: ReadonlyMap<string, Food>, slot: MealSlot): PlannedMeal {
  const parts = t.items.map((it) => {
    const food = catalog.get(it.food_id)!;
    return { it, food, m: macrosOf(food, it.grams) };
  });
  const P = sum(parts.filter((p) => isProteinScaler(p.food)).map((p) => p.m));
  const C = sum(parts.filter((p) => !isProteinScaler(p.food) && p.food.group !== "veg").map((p) => p.m));
  const F = sum(parts.filter((p) => p.food.group === "veg").map((p) => p.m));

  // a·P.kcal + b·C.kcal = K − F.kcal ;  a·P.prot + b·C.prot = Pt − F.prot
  const k = target.kcal - F.kcal;
  const pr = target.protein_g - F.protein_g;
  const det = P.kcal * C.protein_g - C.kcal * P.protein_g;
  let a: number, b: number;
  if (Math.abs(det) < 1e-6 || C.kcal === 0) {
    a = b = k / Math.max(1, P.kcal + C.kcal);
  } else {
    a = (k * C.protein_g - C.kcal * pr) / det;
    b = (P.kcal * pr - k * P.protein_g) / det;
  }
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
    a = b = k / Math.max(1, P.kcal + C.kcal);
  }
  a = clamp(a, SCALE_MIN, SCALE_MAX);
  // Si la proteína quedó limitada, compensar energía con el resto.
  b = clamp((k - a * P.kcal) / Math.max(1, C.kcal), SCALE_MIN, SCALE_MAX);

  const items: PlannedItem[] = parts.map(({ it, food }) => {
    const factor = food.group === "veg" ? 1 : isProteinScaler(food) ? a : b;
    const grams = roundGrams(food, it.grams * factor);
    const m = macrosOf(food, grams);
    const units = food.unit_grams ? grams / food.unit_grams : undefined;
    return {
      food_id: food.id,
      name: food.name_es,
      grams,
      basis: food.basis,
      unit_label: units && food.unit_name && Number.isInteger(units) ? `${units} ${food.unit_name}${units > 1 ? "s" : ""}` : undefined,
      ...round1(m),
    };
  });
  const totals = round1(sum(items));
  return {
    slot,
    template_id: t.id,
    name: t.name_es,
    prep_minutes: t.prep_minutes,
    instructions: t.instructions,
    items,
    target: round1(target),
    ...totals,
  };
}

function round1(m: Macros): Macros {
  const r = (n: number) => Math.round(n * 10) / 10;
  return { kcal: Math.round(m.kcal), protein_g: r(m.protein_g), carbs_g: r(m.carbs_g), fat_g: r(m.fat_g) };
}

// ───────────── Semana ─────────────

export interface WeekInput {
  targets: Macros;
  meals_per_day: 3 | 4 | 5;
  restrictions: Restrictions;
  templates: MealTemplate[];
  catalog: ReadonlyMap<string, Food>;
  seed: number;
}

export function slotTargets(targets: Macros, mealsPerDay: number): Partial<Record<MealSlot, Macros>> {
  const share = SHARE[mealsPerDay];
  const out: Partial<Record<MealSlot, Macros>> = {};
  for (const [slot, s] of Object.entries(share) as [MealSlot, number][]) {
    out[slot] = {
      kcal: targets.kcal * s,
      protein_g: targets.protein_g * s,
      carbs_g: targets.carbs_g * s,
      fat_g: targets.fat_g * s,
    };
  }
  return out;
}

/** 1 = ajuste perfecto; cae rápidamente cuando el plato no puede acercarse al objetivo. */
export function fitError(m: Macros, target: Macros): number {
  return Math.abs(m.kcal - target.kcal) / target.kcal + 0.6 * Math.abs(m.protein_g - target.protein_g) / Math.max(1, target.protein_g);
}

function fitQuality(t: MealTemplate, target: Macros, catalog: ReadonlyMap<string, Food>, slot: MealSlot): number {
  const e = fitError(fitTemplate(t, target, catalog, slot), target);
  return 1 / (1 + Math.pow(e / 0.1, 3));
}

export class NoCompatibleMealsError extends Error {
  constructor(public slot: MealSlot) {
    super(`No hay comidas compatibles con tus restricciones para: ${slot}`);
  }
}

export function generateWeekPlan(input: WeekInput): WeekPlan {
  const { restrictions: r, catalog } = input;
  const rand = createRng(input.seed);
  const slots = SLOTS_BY_MEALS[input.meals_per_day];
  const targets = slotTargets(input.targets, input.meals_per_day);

  const adapted = input.templates.map((t) => adaptTemplate(t, catalog, r)).filter((t): t is MealTemplate => t !== null);
  const excluded = input.templates.length - adapted.length;

  const pool: Partial<Record<MealSlot, MealTemplate[]>> = {};
  for (const slot of slots) {
    const list = adapted.filter((t) => t.slots.includes(slot));
    if (list.length === 0) throw new NoCompatibleMealsError(slot);
    pool[slot] = list;
  }

  const uses = new Map<string, number>();
  const previous: Partial<Record<MealSlot, string>> = {};
  const days: PlannedDay[] = [];

  for (let d = 0; d < 7; d++) {
    const usedToday = new Set<string>();
    const meals = slots.map((slot) => {
      const candidates = pool[slot]!;
      const weights = candidates.map((t) => {
        let w = 1;
        if (t.styles.includes(r.style)) w *= 3;
        if (r.favorite_foods?.some((f) => t.items.some((i) => i.food_id === f))) w *= 1.5;
        if (previous[slot] === t.id) w *= 0.02; // no repetir el día anterior
        if (usedToday.has(t.id)) w *= 0.01; // ni dos veces el mismo día
        w /= Math.pow(4, uses.get(t.id) ?? 0); // variedad semanal
        w *= fitQuality(t, targets[slot]!, catalog, slot); // que pueda ajustarse al objetivo
        return w;
      });
      const chosen = weightedPick(candidates, weights, rand);
      uses.set(chosen.id, (uses.get(chosen.id) ?? 0) + 1);
      usedToday.add(chosen.id);
      previous[slot] = chosen.id;
      const alternatives = candidates
        .filter((t) => t.id !== chosen.id)
        .sort(() => rand() - 0.5)
        .slice(0, 2);
      return { slot, chosen, alternatives };
    });

    // Ajuste a nivel de día: si un plato no puede escalar más (límites de porción),
    // el residuo energético y proteico se reparte entre el resto de comidas.
    const base = meals.map((m) => targets[m.slot]!);
    let adjusted = base.map((t) => ({ ...t }));
    let fitted = meals.map((m, k) => fitTemplate(m.chosen, adjusted[k], catalog, m.slot));
    for (let iter = 0; iter < 3; iter++) {
      const tot = sum(fitted);
      const dk = input.targets.kcal - tot.kcal;
      const dp = input.targets.protein_g - tot.protein_g;
      if (Math.abs(dk) / input.targets.kcal < 0.04 && Math.abs(dp) / input.targets.protein_g < 0.08) break;
      const share = base.map((t) => t.kcal / input.targets.kcal);
      adjusted = adjusted.map((t, k) => ({
        ...t,
        kcal: Math.max(t.kcal * 0.6, t.kcal + dk * share[k]),
        protein_g: Math.max(t.protein_g * 0.6, t.protein_g + dp * share[k]),
      }));
      fitted = meals.map((m, k) => fitTemplate(m.chosen, adjusted[k], catalog, m.slot));
    }
    const finalMeals = fitted.map((f, k) => ({
      ...f,
      target: round1(base[k]),
      alternatives: meals[k].alternatives.map((t) => ({ ...fitTemplate(t, fitted[k], catalog, meals[k].slot), target: round1(base[k]) })),
    }));
    days.push({ day_index: d, meals: finalMeals, totals: round1(sum(finalMeals)) });
  }

  return { engine_version: MEAL_ENGINE_VERSION, seed: input.seed, targets: input.targets, days, excluded_templates: excluded };
}

// ───────────── Lista de compras ─────────────

export interface ShoppingItem {
  food_id: string;
  name: string;
  group: Food["group"];
  grams: number;
  basis: Food["basis"];
  units?: string;
}

export function shoppingList(meals: { items: { food_id: string; grams: number }[] }[], catalog: ReadonlyMap<string, Food>): ShoppingItem[] {
  const totals = new Map<string, number>();
  for (const meal of meals) for (const it of meal.items) totals.set(it.food_id, (totals.get(it.food_id) ?? 0) + it.grams);
  const order: Food["group"][] = ["protein", "dairy_drink", "legume", "starch", "veg", "fruit", "fat"];
  return [...totals.entries()]
    .map(([id, grams]) => {
      const f = catalog.get(id)!;
      const units = f.unit_grams && f.unit_name ? `≈ ${Math.ceil(grams / f.unit_grams)} ${f.unit_name}${grams / f.unit_grams > 1 ? "s" : ""}` : undefined;
      return { food_id: id, name: f.name_es, group: f.group, grams: Math.round(grams), basis: f.basis, units };
    })
    .sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || a.name.localeCompare(b.name, "es"));
}
