import { describe, expect, it } from "vitest";
import { EXERCISES, EXERCISES_BY_SLUG } from "@/lib/engine/data/exercises";
import { generateProgram, type WorkoutInput } from "@/lib/engine/workout";

const base: WorkoutInput = {
  goal: "gain_muscle", experience: "intermediate", training_days: [0, 2, 4], session_minutes: 60,
  location: "gym", equipment: [], limitations: [], exercises: EXERCISES,
};

describe("rutinas", () => {
  it("elige la división según días", () => {
    expect(generateProgram(base).split).toBe("full_body");
    expect(generateProgram({ ...base, training_days: [0, 1, 3, 4] }).split).toBe("upper_lower");
    expect(generateProgram({ ...base, training_days: [0, 1, 2, 3, 4] }).split).toBe("ul_ppl");
  });

  it("cada ejercicio tiene series, repeticiones, descanso y guía de carga", () => {
    for (const d of generateProgram(base).days)
      for (const p of d.exercises) {
        expect(p.sets).toBeGreaterThan(0);
        expect(p.rep_max).toBeGreaterThanOrEqual(p.rep_min);
        expect(p.rest_seconds).toBeGreaterThanOrEqual(30);
        expect(p.load_guidance.length).toBeGreaterThan(20);
        expect(p.load_guidance).not.toMatch(/\d+\s?kg/); // nunca un peso exacto inventado
      }
  });

  it("respeta el equipamiento en casa", () => {
    const prog = generateProgram({ ...base, location: "home", equipment: ["dumbbell", "bands"] });
    for (const d of prog.days)
      for (const p of d.exercises) {
        const ex = EXERCISES_BY_SLUG.get(p.exercise_slug)!;
        for (const eq of ex.equipment) expect(["dumbbell", "bands", "bodyweight"]).toContain(eq);
      }
  });

  it("excluye ejercicios que cargan zonas limitadas", () => {
    const prog = generateProgram({ ...base, limitations: ["knee", "lower_back"] });
    for (const d of prog.days)
      for (const p of d.exercises) {
        const ex = EXERCISES_BY_SLUG.get(p.exercise_slug)!;
        expect(ex.stresses).not.toContain("knee");
        expect(ex.stresses).not.toContain("lower_back");
      }
  });

  it("principiante con 6 días: máximo 4 de fuerza, resto recuperación", () => {
    const prog = generateProgram({ ...base, experience: "beginner", training_days: [0, 1, 2, 3, 4, 5] });
    expect(prog.days.filter((d) => d.kind === "strength")).toHaveLength(4);
    expect(prog.days.filter((d) => d.kind === "recovery")).toHaveLength(2);
  });

  it("principiante no recibe ejercicios de dificultad avanzada", () => {
    const prog = generateProgram({ ...base, experience: "beginner" });
    for (const d of prog.days) for (const p of d.exercises) expect(EXERCISES_BY_SLUG.get(p.exercise_slug)!.difficulty).toBeLessThanOrEqual(2);
  });

  it("ajusta el volumen a la duración de la sesión", () => {
    const prog = generateProgram({ ...base, session_minutes: 30 });
    for (const d of prog.days) expect(d.estimated_minutes).toBeLessThanOrEqual(40);
  });

  it("en el gimnasio prefiere material de carga progresiva a bandas o peso corporal", () => {
    for (const experience of ["beginner", "intermediate", "advanced"] as const)
      for (const days of [[0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4]])
        for (const d of generateProgram({ ...base, experience, training_days: days }).days)
          for (const p of d.exercises) expect(EXERCISES_BY_SLUG.get(p.exercise_slug)!.equipment, p.exercise_slug).not.toContain("bands");
  });

  it("asigna los días de la semana elegidos", () => {
    expect(generateProgram(base).days.map((d) => d.weekday)).toEqual([0, 2, 4]);
  });
});
