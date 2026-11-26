import { describe, expect, it } from "vitest";
import { decideCalories, decideLoad, weeklyTrend } from "@/lib/engine/progression";
import { project } from "@/lib/engine/projection";

const sets = (reps: number[], rir = 2) => reps.map((r) => ({ weight_kg: 50, reps: r, rir }));
const common = { rep_min: 8, rep_max: 12, target_rir: 2, current_load_kg: 50, lower_body: false };

describe("progresión de cargas", () => {
  it("sube cuando se completa el rango", () => {
    const d = decideLoad({ ...common, last: sets([12, 12, 12]) });
    expect(d.action).toBe("increase");
    expect(d.next_load_kg).toBeGreaterThan(50);
    expect(d.next_load_kg! - 50).toBeLessThanOrEqual(2.5);
  });
  it("mantiene si está dentro del rango", () => {
    expect(decideLoad({ ...common, last: sets([12, 10, 9]) }).action).toBe("hold");
  });
  it("no baja por una sola mala sesión", () => {
    expect(decideLoad({ ...common, last: sets([7, 6, 6]) }).action).toBe("hold");
  });
  it("baja tras dos sesiones por debajo del mínimo", () => {
    const d = decideLoad({ ...common, last: sets([7, 6, 6]), previous: sets([7, 7, 6]) });
    expect(d.action).toBe("decrease");
    expect(d.next_load_kg).toBe(45);
  });
  it("propone alternativa si es incómodo", () => {
    expect(decideLoad({ ...common, last: sets([12, 12, 12]), feedback: "uncomfortable" }).action).toBe("swap");
  });
});

const series = (startKg: number, deltaPerDay: number, days = 21, today = new Date("2026-11-26T12:00:00Z")) =>
  Array.from({ length: days }, (_, i) => {
    const d = new Date(today.getTime() - (days - 1 - i) * 86400000);
    return { date: d.toISOString().slice(0, 10), weight_kg: startKg + deltaPerDay * i };
  });
const today = new Date("2026-11-26T12:00:00Z");

describe("ajuste calórico", () => {
  it("no ajusta sin datos suficientes", () => {
    expect(decideCalories("lose_fat", series(80, -0.1, 5), 90, true, today).delta_kcal).toBe(0);
  });
  it("añade calorías si la pérdida es demasiado rápida", () => {
    // ~ -0,3 kg/día ≈ -2,6 %/semana
    expect(decideCalories("lose_fat", series(80, -0.3), 90, true, today).delta_kcal).toBe(100);
  });
  it("cambios limitados a ±100 kcal", () => {
    const d = decideCalories("gain_muscle", series(70, 0.2), 90, true, today);
    expect(Math.abs(d.delta_kcal)).toBeLessThanOrEqual(150);
  });
  it("no reduce si no se permite déficit", () => {
    expect(decideCalories("maintain", series(60, 0.1), 90, false, today).delta_kcal).toBe(0);
  });
  it("calcula la tendencia semanal", () => {
    const t = weeklyTrend(series(80, -0.05), today)!;
    expect(t.pct_per_week).toBeLessThan(0);
  });
});

describe("proyección", () => {
  it("devuelve tres escenarios ordenados y un aviso", () => {
    const p = project({ goal: "lose_fat", experience: "beginner", weight_kg: 90, target_weight_kg: 80, deficit_allowed: true });
    expect(p.weight!.scenarios.map((s) => s.label)).toEqual(["Conservador", "Intermedio", "Optimista"]);
    const w = p.weight!.scenarios.map((s) => s.weeks);
    expect(w[0]).toBeGreaterThan(w[1]);
    expect(w[1]).toBeGreaterThan(w[2]);
    expect(p.uncertainty).toBe("alta");
    expect(p.disclaimer).toMatch(/no es una garantía/i);
  });
  it("sin déficit permitido no proyecta pérdida de peso", () => {
    expect(project({ goal: "lose_fat", experience: "beginner", weight_kg: 60, target_weight_kg: 55, deficit_allowed: false }).weight).toBeUndefined();
  });
});
