/**
 * Generador de rutinas.
 * - Elige la división según días disponibles y nivel.
 * - Para cada hueco (patrón de movimiento) selecciona un ejercicio compatible con el
 *   equipamiento, el nivel y las limitaciones físicas declaradas.
 * - Ajusta series/repeticiones/descanso al objetivo y recorta accesorios para respetar
 *   la duración de la sesión.
 * - No asigna pesos exactos: indica cómo elegir la carga por repeticiones en reserva (RIR).
 */
import type { Experience, Goal, Limitation, Location } from "./types";
import type { Equipment, Exercise, Pattern } from "./data/exercises";

export const WORKOUT_ENGINE_VERSION = "workout-1.0.0";

export interface WorkoutInput {
  goal: Goal;
  experience: Experience;
  /** 0 = lunes … 6 = domingo */
  training_days: number[];
  session_minutes: number;
  location: Location;
  equipment: Equipment[];
  limitations: Limitation[];
  exercises: Exercise[];
}

export interface Prescription {
  exercise_slug: string;
  name: string;
  pattern: Pattern;
  sets: number;
  rep_min: number;
  rep_max: number;
  duration_seconds?: number;
  rest_seconds: number;
  target_rir: number;
  load_guidance: string;
}

export interface ProgramDay {
  position: number;
  weekday: number;
  name: string;
  kind: "strength" | "recovery";
  warmup: string[];
  exercises: Prescription[];
  estimated_minutes: number;
}

export interface Program {
  engine_version: string;
  split: string;
  split_label: string;
  days: ProgramDay[];
  notes: string[];
}

type DayTemplate = { name: string; slots: Pattern[] };

const FB: DayTemplate[] = [
  { name: "Cuerpo completo A", slots: ["squat", "horizontal_push", "horizontal_pull", "glute", "lateral_raise", "core"] },
  { name: "Cuerpo completo B", slots: ["hinge", "vertical_pull", "vertical_push", "lunge", "biceps", "core"] },
  { name: "Cuerpo completo C", slots: ["lunge", "horizontal_pull", "horizontal_push", "knee_flexion", "triceps", "calves"] },
];
const UL: DayTemplate[] = [
  { name: "Tren superior A", slots: ["horizontal_push", "horizontal_pull", "vertical_push", "vertical_pull", "biceps", "triceps"] },
  { name: "Tren inferior A", slots: ["squat", "hinge", "lunge", "knee_flexion", "calves", "core"] },
  { name: "Tren superior B", slots: ["vertical_pull", "horizontal_push", "horizontal_pull", "lateral_raise", "triceps", "biceps"] },
  { name: "Tren inferior B", slots: ["hinge", "squat", "glute", "lunge", "calves", "core"] },
];
const PPL: DayTemplate[] = [
  { name: "Empuje", slots: ["horizontal_push", "vertical_push", "horizontal_push", "lateral_raise", "triceps"] },
  { name: "Tirón", slots: ["vertical_pull", "horizontal_pull", "horizontal_pull", "rear_delt", "biceps"] },
  { name: "Piernas", slots: ["squat", "hinge", "lunge", "knee_flexion", "calves", "core"] },
];

const STRENGTH_CAP: Record<Experience, number> = { beginner: 4, intermediate: 5, advanced: 6 };
const LEVEL_DIFF: Record<Experience, number> = { beginner: 1, intermediate: 2, advanced: 3 };

export function chooseSplit(strengthDays: number, experience: Experience): { split: string; label: string; days: DayTemplate[] } {
  if (strengthDays <= 3) return { split: "full_body", label: "Cuerpo completo", days: FB.slice(0, Math.max(1, strengthDays)) };
  if (strengthDays === 4) return { split: "upper_lower", label: "Tren superior / tren inferior", days: UL };
  if (strengthDays === 5)
    return experience === "beginner"
      ? { split: "upper_lower", label: "Tren superior / tren inferior", days: UL }
      : { split: "ul_ppl", label: "Superior / inferior + empuje, tirón y piernas", days: [UL[0], UL[1], ...PPL] };
  return { split: "ppl", label: "Empuje, tirón y piernas", days: [...PPL, ...PPL] };
}

export function availableEquipment(location: Location, equipment: Equipment[]): Set<Equipment> {
  if (location === "gym") return new Set<Equipment>(["barbell", "dumbbell", "machine", "cable", "bench", "pullup_bar", "bands", "kettlebell", "bodyweight"]);
  return new Set<Equipment>([...equipment, "bodyweight"]);
}

const COMPOUND: Pattern[] = ["squat", "hinge", "lunge", "horizontal_push", "vertical_push", "horizontal_pull", "vertical_pull"];

function scheme(goal: Goal, experience: Experience, pattern: Pattern) {
  const compound = COMPOUND.includes(pattern);
  const sets = experience === "beginner" ? (compound ? 3 : 2) : experience === "intermediate" ? 3 : compound ? 4 : 3;
  const rir = experience === "beginner" ? 3 : experience === "intermediate" ? 2 : 1;
  let reps: [number, number];
  let rest: number;
  switch (goal) {
    case "gain_muscle":
      reps = compound ? [6, 10] : [10, 15];
      rest = compound ? 150 : 75;
      break;
    case "endurance":
      reps = compound ? [12, 15] : [15, 20];
      rest = compound ? 60 : 45;
      break;
    default:
      reps = compound ? [8, 12] : [10, 15];
      rest = compound ? 120 : 60;
  }
  return { sets, rir, reps, rest };
}

export function loadGuidance(ex: Exercise, repMax: number, rir: number, experience: Experience): string {
  const base = `Elige una carga con la que completes ${repMax} repeticiones con buena técnica y te queden unas ${rir} más en reserva.`;
  if (ex.timed) return "Mantén la posición con técnica correcta; detente si pierdes la alineación.";
  if (ex.equipment.includes("bodyweight") && ex.equipment.length === 1)
    return `Usa tu peso corporal. Si haces más de ${repMax} repeticiones con facilidad, pasa a una variante más difícil o más lenta.`;
  if (ex.equipment.includes("bands")) return `Elige la tensión de banda con la que completes ${repMax} repeticiones dejando unas ${rir} en reserva.`;
  if (experience === "beginner") {
    if (ex.equipment.includes("barbell"))
      return `${base} Empieza con la barra sola para aprender el movimiento y añade discos en pequeños saltos en las series de aproximación.`;
    return `${base} Empieza claramente ligero: es más fácil subir que corregir una mala técnica.`;
  }
  return `${base} Registra el peso usado: RIR y progresión ajustarán la carga cada semana.`;
}

/** Cargas progresivas finas (barra, mancuernas, máquinas, poleas) antes que bandas o peso corporal. */
const EQUIPMENT_RANK: Record<Equipment, number> = {
  barbell: 2, dumbbell: 2, machine: 2, cable: 2, kettlebell: 1.5, pullup_bar: 1.5, bench: 0, bands: 0.5, bodyweight: 0,
};
function equipmentPreference(x: Exercise, location: Location): number {
  const best = Math.max(...x.equipment.map((e) => EQUIPMENT_RANK[e]));
  return location === "gym" ? best * 1.5 : best * 0.75;
}

function pickExercise(
  pattern: Pattern,
  input: WorkoutInput,
  equipment: Set<Equipment>,
  usedInProgram: Map<string, number>,
  usedToday: Set<string>,
): Exercise | null {
  const maxDiff = LEVEL_DIFF[input.experience];
  const candidates = input.exercises.filter(
    (x) =>
      x.pattern === pattern &&
      !usedToday.has(x.slug) &&
      x.equipment.every((eq) => equipment.has(eq)) &&
      !x.stresses.some((s) => input.limitations.includes(s)),
  );
  if (candidates.length === 0) return null;
  const score = (x: Exercise) =>
    (x.difficulty <= maxDiff ? 0 : -10 * (x.difficulty - maxDiff)) - // demasiado difícil
    Math.abs(Math.min(x.difficulty, maxDiff) - Math.min(maxDiff, 2)) - // ajuste al nivel
    1.5 * (usedInProgram.get(x.slug) ?? 0) + // variedad
    equipmentPreference(x, input.location); // usar el mejor material disponible
  const sorted = [...candidates].sort((a, b) => score(b) - score(a) || a.slug.localeCompare(b.slug));
  const best = sorted[0];
  if (best.difficulty > maxDiff + 1) return null;
  return best;
}

export function estimateMinutes(list: Prescription[]): number {
  const warmup = 8;
  const seconds = list.reduce((acc, p) => {
    const work = p.duration_seconds ?? Math.round(p.rep_max * 3.5);
    return acc + p.sets * (work + p.rest_seconds) + 60;
  }, 0);
  return Math.round(warmup + seconds / 60);
}

export function generateProgram(input: WorkoutInput): Program {
  const days = [...new Set(input.training_days)].filter((d) => d >= 0 && d <= 6).sort((a, b) => a - b);
  if (days.length === 0) throw new Error("Selecciona al menos un día de entrenamiento.");
  const strengthCount = Math.min(days.length, STRENGTH_CAP[input.experience]);
  const { split, label, days: templates } = chooseSplit(strengthCount, input.experience);
  const equipment = availableEquipment(input.location, input.equipment);
  const notes: string[] = [];
  const usedInProgram = new Map<string, number>();

  // Repartir días de fuerza evitando, si es posible, días consecutivos para el nivel principiante.
  const strengthDays = days.slice(0, strengthCount);
  const out: ProgramDay[] = [];

  strengthDays.forEach((weekday, idx) => {
    const tpl = templates[idx % templates.length];
    const usedToday = new Set<string>();
    let list: Prescription[] = [];
    for (const pattern of tpl.slots) {
      const ex = pickExercise(pattern, input, equipment, usedInProgram, usedToday);
      if (!ex) continue;
      usedToday.add(ex.slug);
      usedInProgram.set(ex.slug, (usedInProgram.get(ex.slug) ?? 0) + 1);
      const s = scheme(input.goal, input.experience, pattern);
      const timed = !!ex.timed;
      list.push({
        exercise_slug: ex.slug,
        name: ex.name_es,
        pattern,
        sets: pattern === "core" ? Math.min(s.sets, 3) : s.sets,
        rep_min: timed ? 1 : s.reps[0],
        rep_max: timed ? 1 : s.reps[1],
        duration_seconds: timed ? (input.experience === "beginner" ? 30 : 45) : undefined,
        rest_seconds: pattern === "core" ? 45 : s.rest,
        target_rir: s.rir,
        load_guidance: loadGuidance(ex, s.reps[1], s.rir, input.experience),
      });
    }
    if (input.goal === "endurance") {
      const cardio = input.exercises.find((x) => x.slug === "zone2_cardio");
      if (cardio)
        list.push({
          exercise_slug: cardio.slug, name: cardio.name_es, pattern: "conditioning", sets: 1, rep_min: 1, rep_max: 1,
          duration_seconds: 15 * 60, rest_seconds: 60, target_rir: 3, load_guidance: loadGuidance(cardio, 1, 3, input.experience),
        });
    }
    // Recortar accesorios (desde el final, sin tocar los compuestos) hasta ajustar la duración.
    while (estimateMinutes(list) > input.session_minutes && list.length > 3) {
      const idxAcc = [...list].reverse().findIndex((p) => !COMPOUND.includes(p.pattern) && p.pattern !== "conditioning");
      if (idxAcc === -1) break;
      list.splice(list.length - 1 - idxAcc, 1);
    }
    while (estimateMinutes(list) > input.session_minutes && list.some((p) => p.sets > 2)) {
      list = list.map((p) => (p.sets > 2 ? { ...p, sets: p.sets - 1 } : p));
    }
    out.push({
      position: idx,
      weekday,
      name: tpl.name,
      kind: "strength",
      warmup: [
        "5 minutos de cardio suave.",
        "Movilidad de caderas, hombros y tobillos (10 repeticiones cada uno).",
        `2 series de aproximación ligeras de ${list[0]?.name.toLowerCase() ?? "el primer ejercicio"}.`,
      ],
      exercises: list,
      estimated_minutes: estimateMinutes(list),
    });
  });

  for (const weekday of days.slice(strengthCount)) {
    const cardio = input.exercises.find((x) => x.slug === "zone2_cardio");
    out.push({
      position: out.length,
      weekday,
      name: "Recuperación activa",
      kind: "recovery",
      warmup: ["Movilidad general 5 minutos."],
      exercises: cardio
        ? [{ exercise_slug: cardio.slug, name: cardio.name_es, pattern: "conditioning", sets: 1, rep_min: 1, rep_max: 1,
            duration_seconds: Math.min(40, input.session_minutes) * 60, rest_seconds: 60, target_rir: 3,
            load_guidance: loadGuidance(cardio, 1, 3, input.experience) }]
        : [],
      estimated_minutes: Math.min(45, input.session_minutes),
    });
  }
  if (days.length > strengthCount)
    notes.push(`Con tu nivel actual, ${strengthCount} días de fuerza permiten recuperarte bien; el resto quedan como recuperación activa.`);
  if (input.limitations.length > 0)
    notes.push("Se excluyeron ejercicios que cargan las zonas que indicaste. Si un movimiento te causa dolor, detente y consulta a un profesional.");

  out.sort((a, b) => a.weekday - b.weekday);
  return { engine_version: WORKOUT_ENGINE_VERSION, split, split_label: label, days: out, notes };
}
