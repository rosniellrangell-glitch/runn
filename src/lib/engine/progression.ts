/**
 * Progresión automática.
 *
 * Cargas — doble progresión con RIR:
 *   · Todas las series en el máximo del rango y RIR ≥ objetivo − 1 → subir carga.
 *   · Dos sesiones seguidas con alguna serie por debajo del mínimo → bajar 5–10 %.
 *   · En otro caso → mantener y buscar más repeticiones.
 *   · El feedback del usuario ("demasiado fácil/difícil/incómodo") prevalece.
 *
 * Calorías — revisión semanal con tendencia (media de 7 días), nunca con un solo pesaje.
 */
import type { Goal } from "./types";

export interface SetResult {
  weight_kg: number | null;
  reps: number | null;
  rir: number | null;
}

export interface LoadDecision {
  action: "increase" | "decrease" | "hold" | "swap";
  next_load_kg: number | null;
  reason: string;
}

export function loadIncrement(currentKg: number, lowerBody: boolean): number {
  const pct = currentKg * (lowerBody ? 0.05 : 0.025);
  const min = lowerBody ? 2.5 : 1;
  return Math.max(min, Math.round(pct * 2) / 2);
}

export function decideLoad(params: {
  rep_min: number;
  rep_max: number;
  target_rir: number;
  current_load_kg: number | null;
  lower_body: boolean;
  last: SetResult[];
  previous?: SetResult[];
  feedback?: "too_easy" | "too_hard" | "uncomfortable";
}): LoadDecision {
  const { rep_min, rep_max, target_rir, current_load_kg: load, last, previous, feedback } = params;
  if (feedback === "uncomfortable")
    return { action: "swap", next_load_kg: load, reason: "Marcaste el ejercicio como incómodo: te proponemos una alternativa." };
  const done = last.filter((s) => s.reps !== null);
  if (done.length === 0) return { action: "hold", next_load_kg: load, reason: "Aún no hay series registradas." };

  const allTop = done.every((s) => (s.reps ?? 0) >= rep_max && (s.rir === null || s.rir >= target_rir - 1));
  const missed = (sets?: SetResult[]) => !!sets && sets.some((s) => s.reps !== null && s.reps < rep_min);

  if (load === null || load === 0) {
    return allTop
      ? { action: "increase", next_load_kg: load, reason: "Completaste el rango: prueba una variante más exigente o añade carga." }
      : { action: "hold", next_load_kg: load, reason: "Sigue sumando repeticiones dentro del rango." };
  }
  if (feedback === "too_easy" || allTop) {
    const next = load + loadIncrement(load, params.lower_body);
    return { action: "increase", next_load_kg: next, reason: `Completaste ${rep_max} repeticiones en todas las series: sube a ${next} kg.` };
  }
  if (feedback === "too_hard" || (missed(last) && missed(previous))) {
    const next = Math.max(0, Math.round(load * 0.9 * 2) / 2);
    return { action: "decrease", next_load_kg: next, reason: `Quedaste por debajo de ${rep_min} repeticiones: baja a ${next} kg y consolida la técnica.` };
  }
  return { action: "hold", next_load_kg: load, reason: "Mantén la carga y busca una repetición más en cada serie." };
}

// ───────────── Calorías ─────────────

export interface WeighIn {
  date: string; // YYYY-MM-DD
  weight_kg: number;
}

function avg(xs: number[]) {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

/** Tendencia semanal (% del peso corporal por semana) a partir de medias de 7 días. */
export function weeklyTrend(weighIns: WeighIn[], today = new Date()): { pct_per_week: number; weeks: number } | null {
  const day = 86400000;
  const t = today.getTime();
  const within = (from: number, to: number) =>
    weighIns.filter((w) => {
      const d = new Date(w.date + "T12:00:00Z").getTime();
      return d > t - to * day && d <= t - from * day;
    });
  const recent = within(0, 7);
  const prior = within(14, 21);
  const middle = within(7, 14);
  const base = prior.length >= 2 ? prior : middle;
  const weeks = prior.length >= 2 ? 2 : 1;
  if (recent.length < 2 || base.length < 2) return null;
  const a = avg(base.map((w) => w.weight_kg));
  const b = avg(recent.map((w) => w.weight_kg));
  return { pct_per_week: ((b - a) / a) * 100 / weeks, weeks };
}

export interface CalorieDecision {
  delta_kcal: number;
  reason: string;
}

/** Ritmos orientativos (% peso corporal por semana). */
export const TARGET_RATE: Record<Goal, [number, number]> = {
  lose_fat: [-1.0, -0.3],
  recomposition: [-0.3, 0.1],
  gain_muscle: [0.1, 0.35],
  maintain: [-0.25, 0.25],
  endurance: [-0.25, 0.25],
};

export function decideCalories(goal: Goal, weighIns: WeighIn[], adherencePct: number, deficitAllowed: boolean, today = new Date()): CalorieDecision {
  const trend = weeklyTrend(weighIns, today);
  if (!trend || trend.weeks < 2)
    return { delta_kcal: 0, reason: "Necesitamos al menos dos semanas de pesajes (2 o más por semana) para ajustar con seguridad." };
  if (adherencePct < 70)
    return { delta_kcal: 0, reason: "Antes de cambiar calorías, intenta seguir el plan con más constancia esta semana." };
  const [lo, hi] = TARGET_RATE[goal];
  const r = trend.pct_per_week;
  if (r < lo) return { delta_kcal: 100, reason: `Tu peso baja más rápido de lo previsto (${r.toFixed(2)} %/semana): añadimos 100 kcal.` };
  if (r > hi) {
    if (!deficitAllowed && goal !== "gain_muscle")
      return { delta_kcal: 0, reason: "Por seguridad no reducimos calorías en tu caso. Revisa el plan con un profesional." };
    return { delta_kcal: -100, reason: `Tu peso sube más de lo previsto (${r.toFixed(2)} %/semana): restamos 100 kcal.` };
  }
  return { delta_kcal: 0, reason: "Tu tendencia está dentro del rango esperado: mantenemos las calorías." };
}
