import { describe, expect, it } from "vitest";
import { computeStreak, isOwnPhotoPath, summarizeWeek } from "@/lib/engine/tracking";

describe("racha", () => {
  it("cuenta días seguidos hasta hoy", () => {
    expect(computeStreak(["2026-11-25", "2026-11-26", "2026-11-27"], "2026-11-27")).toBe(3);
  });
  it("sigue viva si hoy aún no hay registro pero ayer sí", () => {
    expect(computeStreak(["2026-11-25", "2026-11-26"], "2026-11-27")).toBe(2);
  });
  it("se corta con un hueco", () => {
    expect(computeStreak(["2026-11-23", "2026-11-25", "2026-11-26"], "2026-11-27")).toBe(2);
    expect(computeStreak(["2026-11-24"], "2026-11-27")).toBe(0);
  });
});

describe("resumen semanal", () => {
  const base = {
    week_start: "2026-11-16", planned_sessions: 4, completed_sessions: 3, planned_meals: 28, completed_meals: 21,
    session_rpe: [7, 8, 7], recovery: [4, 3, 4], sleep_hours: [7, 6.5], weighIns: [], goal: "lose_fat" as const, deficit_allowed: true,
  };
  it("calcula adherencias y medias", () => {
    const s = summarizeWeek(base);
    expect(s.training_adherence_pct).toBe(75);
    expect(s.nutrition_adherence_pct).toBe(75);
    expect(s.avg_rpe).toBe(7.3);
    expect(s.avg_sleep).toBe(6.8);
  });
  it("no ajusta calorías sin pesajes suficientes", () => {
    expect(summarizeWeek(base).calorie.delta_kcal).toBe(0);
  });
  it("usa mensajes sin culpa cuando no hubo sesiones", () => {
    const s = summarizeWeek({ ...base, completed_sessions: 0 });
    expect(s.highlights.join(" ")).toMatch(/también cuenta/);
    expect(s.highlights.join(" ")).not.toMatch(/fallaste|culpa|mal/i);
  });
  it("las sesiones extra no superan el 100 %", () => {
    expect(summarizeWeek({ ...base, completed_sessions: 6 }).training_adherence_pct).toBe(100);
  });
});

describe("rutas de fotos", () => {
  const uid = "11111111-1111-1111-1111-111111111111";
  it("acepta solo <uid>/<uuid>.jpg", () => {
    expect(isOwnPhotoPath(uid, `${uid}/0f8fad5b-d9cb-469f-a165-70867728950e.jpg`)).toBe(true);
    expect(isOwnPhotoPath(uid, `22222222-2222-2222-2222-222222222222/0f8fad5b-d9cb-469f-a165-70867728950e.jpg`)).toBe(false);
    expect(isOwnPhotoPath(uid, `${uid}/../x.jpg`)).toBe(false);
    expect(isOwnPhotoPath(uid, `${uid}/a/b.jpg`)).toBe(false);
  });
});
