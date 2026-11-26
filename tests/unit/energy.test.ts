import { describe, expect, it } from "vitest";
import { computeEnergy, mifflinStJeor, ageFromBirthDate } from "@/lib/engine/energy";

const base = { age: 30, weight_kg: 80, height_cm: 178, daily_activity: "light" as const, sessions_per_week: 4, session_minutes: 60 };

describe("energía", () => {
  it("Mifflin-St Jeor coincide con la fórmula publicada", () => {
    expect(mifflinStJeor({ age: 30, sex: "male", weight_kg: 80, height_cm: 178 })).toBeCloseTo(800 + 1112.5 - 150 + 5);
    expect(mifflinStJeor({ age: 30, sex: "female", weight_kg: 60, height_cm: 165 })).toBeCloseTo(600 + 1031.25 - 150 - 161);
  });

  it("las calorías objetivo son coherentes con los macros (4/4/9)", () => {
    const r = computeEnergy({ ...base, sex: "male", goal: "gain_muscle" });
    const { kcal, protein_g, carbs_g, fat_g } = r.target;
    expect(kcal).toBe(protein_g * 4 + carbs_g * 4 + fat_g * 9);
    expect(r.adjustment_pct).toBeGreaterThan(5);
  });

  it("el déficit para perder grasa no supera el 20 % ni baja del suelo", () => {
    const r = computeEnergy({ ...base, sex: "female", weight_kg: 52, height_cm: 155, goal: "lose_fat", daily_activity: "sedentary", sessions_per_week: 2, session_minutes: 30 });
    expect(r.target.kcal).toBeGreaterThanOrEqual(Math.max(1200, r.bmr) - 15);
    expect(r.adjustment_pct).toBeGreaterThanOrEqual(-21);
  });

  it("menores de 18: sin déficit aunque pidan perder grasa", () => {
    const r = computeEnergy({ ...base, age: 16, sex: "male", goal: "lose_fat" });
    expect(r.deficit_allowed).toBe(false);
    expect(Math.abs(r.adjustment_pct)).toBeLessThanOrEqual(1);
    expect(r.notices.map((n) => n.code)).toContain("minor");
  });

  it("embarazo o condición médica bloquean el déficit", () => {
    expect(computeEnergy({ ...base, sex: "female", goal: "lose_fat", health: { pregnant_or_lactating: true } }).deficit_allowed).toBe(false);
    expect(computeEnergy({ ...base, sex: "male", goal: "lose_fat", health: { conditions: ["eating_disorder"] } }).deficit_allowed).toBe(false);
  });

  it("sin variable fisiológica amplía la incertidumbre", () => {
    const r = computeEnergy({ ...base, goal: "maintain" });
    const width = (r.tdee_range[1] - r.tdee_range[0]) / r.tdee;
    expect(width).toBeGreaterThan(0.25);
    expect(r.notices.map((n) => n.code)).toContain("no_sex_data");
  });

  it("la proteína usa peso de referencia con IMC alto", () => {
    const r = computeEnergy({ ...base, sex: "male", weight_kg: 130, goal: "lose_fat" });
    expect(r.target.protein_g).toBeLessThan(130 * 2);
  });

  it("calcula la edad correctamente", () => {
    expect(ageFromBirthDate(new Date("2000-12-01"), new Date("2026-11-26"))).toBe(25);
    expect(ageFromBirthDate(new Date("2000-11-26"), new Date("2026-11-26"))).toBe(26);
  });
});
