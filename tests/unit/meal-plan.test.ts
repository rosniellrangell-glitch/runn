import { describe, expect, it } from "vitest";
import { FOODS, FOODS_BY_ID } from "@/lib/engine/data/foods";
import { MEAL_TEMPLATES } from "@/lib/engine/data/meal-templates";
import { generateWeekPlan, shoppingList, substitutesFor, type Restrictions, macrosOf } from "@/lib/engine/meal-plan";

const targets = { kcal: 2400, protein_g: 150, carbs_g: 270, fat_g: 75 };
const none: Restrictions = { allergies: [], intolerances: [], excluded_foods: [], style: "balanced", budget: "medium" };

const plan = (r: Partial<Restrictions> = {}, meals: 3 | 4 | 5 = 4, t = targets, seed = 42) =>
  generateWeekPlan({ targets: t, meals_per_day: meals, restrictions: { ...none, ...r }, templates: MEAL_TEMPLATES, catalog: FOODS_BY_ID, seed });

const allFoodIds = (p: ReturnType<typeof plan>) =>
  p.days.flatMap((d) => d.meals.flatMap((m) => [m, ...m.alternatives]).flatMap((m) => m.items.map((i) => i.food_id)));

describe("catálogo", () => {
  it("energía de cada alimento coherente con sus macros (Atwater ±15 %, ±25 kcal)", () => {
    for (const f of FOODS) {
      const atwater = f.protein_g * 4 + f.carbs_g * 4 + f.fat_g * 9;
      // La fibra aporta menos energía: tolerancia algo mayor para alimentos ricos en fibra.
      expect(Math.abs(atwater - f.kcal), f.id).toBeLessThanOrEqual(Math.max(25, f.kcal * 0.15) + f.fiber_g * 2);
    }
  });
  it("todas las plantillas referencian alimentos existentes", () => {
    for (const t of MEAL_TEMPLATES) for (const i of t.items) expect(FOODS_BY_ID.has(i.food_id), `${t.id}:${i.food_id}`).toBe(true);
  });
});

describe("plan semanal", () => {
  it("genera 7 días con las comidas pedidas", () => {
    for (const n of [3, 4, 5] as const) {
      const p = plan({}, n);
      expect(p.days).toHaveLength(7);
      for (const d of p.days) expect(d.meals).toHaveLength(n);
    }
  });

  it("los macros mostrados coinciden con los gramos indicados", () => {
    for (const d of plan().days)
      for (const m of d.meals)
        for (const it of m.items) {
          const exp = macrosOf(FOODS_BY_ID.get(it.food_id)!, it.grams);
          expect(Math.abs(it.kcal - exp.kcal)).toBeLessThanOrEqual(1);
          expect(Math.abs(it.protein_g - exp.protein_g)).toBeLessThanOrEqual(0.1);
        }
  });

  it("los totales diarios se aproximan a los objetivos", () => {
    for (const t of [targets, { kcal: 1700, protein_g: 120, carbs_g: 170, fat_g: 55 }, { kcal: 3100, protein_g: 160, carbs_g: 390, fat_g: 95 }]) {
      for (const d of plan({}, 4, t).days) {
        expect(Math.abs(d.totals.kcal - t.kcal) / t.kcal, `kcal día ${d.day_index}`).toBeLessThan(0.15);
        expect(Math.abs(d.totals.protein_g - t.protein_g) / t.protein_g, `prot día ${d.day_index}`).toBeLessThan(0.25);
      }
    }
  });

  it("varía las comidas: no repite el mismo plato en días consecutivos", () => {
    const p = plan();
    for (let d = 1; d < 7; d++)
      for (let s = 0; s < p.days[d].meals.length; s++)
        expect(p.days[d].meals[s].template_id).not.toBe(p.days[d - 1].meals[s].template_id);
    const lunches = new Set(p.days.map((d) => d.meals.find((m) => m.slot === "lunch")!.template_id));
    expect(lunches.size).toBeGreaterThanOrEqual(4);
  });

  it("es reproducible con la misma semilla y cambia con otra", () => {
    expect(plan()).toEqual(plan());
    expect(plan({}, 4, targets, 7).days.map((d) => d.meals[0].template_id)).not.toEqual(plan().days.map((d) => d.meals[0].template_id));
  });

  it("respeta alergias en el plan y en las alternativas", () => {
    const allergies = ["egg", "milk", "peanut", "gluten"] as const;
    const p = plan({ allergies: [...allergies] });
    for (const id of allFoodIds(p)) {
      const f = FOODS_BY_ID.get(id)!;
      expect(f.allergens.some((a) => (allergies as readonly string[]).includes(a)), id).toBe(false);
    }
  });

  it("vegetariano no incluye carne ni pescado", () => {
    for (const id of allFoodIds(plan({ style: "vegetarian" }))) {
      const f = FOODS_BY_ID.get(id)!;
      expect(f.tags.includes("meat") || f.tags.includes("fish"), id).toBe(false);
    }
  });

  it("sin lactosa sustituye la leche por leche sin lactosa", () => {
    const ids = allFoodIds(plan({ style: "lactose_free" }));
    expect(ids.some((id) => FOODS_BY_ID.get(id)!.tags.includes("lactose"))).toBe(false);
  });

  it("económico excluye suplementos y alimentos caros", () => {
    for (const id of allFoodIds(plan({ style: "budget" }))) {
      const f = FOODS_BY_ID.get(id)!;
      expect(f.cost_tier, id).toBeLessThan(3);
    }
  });

  it("lanza un error claro si no hay comidas compatibles", () => {
    expect(() => plan({ excluded_foods: FOODS.map((f) => f.id) })).toThrow(/compatibles/);
  });

  it("lista de compras consolida cantidades", () => {
    const p = plan();
    const meals = p.days.flatMap((d) => d.meals);
    const list = shoppingList(meals, FOODS_BY_ID);
    const total = meals.flatMap((m) => m.items).reduce((a, b) => a + b.grams, 0);
    expect(list.reduce((a, b) => a + b.grams, 0)).toBeCloseTo(total, -1);
    expect(new Set(list.map((l) => l.food_id)).size).toBe(list.length);
  });

  it("sustituciones equivalentes respetan restricciones", () => {
    const subs = substitutesFor("tuna_water", 120, FOODS_BY_ID, { ...none, style: "vegetarian" });
    expect(subs.length).toBeGreaterThan(0);
    for (const s of subs) expect(s.food.tags).not.toContain("fish");
  });
});

describe("precisión estadística", () => {
  it("≥ 97 % de los días quedan a ±10 % kcal y ±15 % proteína en todos los estilos", () => {
    let bad = 0, total = 0;
    for (const style of ["balanced", "budget", "high_protein", "traditional", "vegetarian", "lactose_free"] as const)
      for (const t of [{ kcal: 1500, protein_g: 110, carbs_g: 150, fat_g: 50 }, { kcal: 2200, protein_g: 140, carbs_g: 250, fat_g: 70 }, { kcal: 3200, protein_g: 170, carbs_g: 400, fat_g: 95 }])
        for (const n of [3, 4, 5] as const)
          for (let seed = 1; seed < 6; seed++)
            for (const d of plan({ style }, n, t, seed).days) {
              total++;
              if (Math.abs(d.totals.kcal - t.kcal) / t.kcal > 0.1 || Math.abs(d.totals.protein_g - t.protein_g) / t.protein_g > 0.15) bad++;
            }
    expect(bad / total).toBeLessThan(0.03);
  });
});
