/**
 * Lógica pura de seguimiento: racha de constancia y resumen semanal.
 * Sin acceso a datos: recibe lo registrado y devuelve métricas y decisiones.
 */
import type { Goal } from "./types";
import { decideCalories, weeklyTrend, type CalorieDecision, type WeighIn } from "./progression";

const DAY = 86400000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const ms = (d: string) => new Date(d + "T12:00:00Z").getTime();

/**
 * Días seguidos con alguna actividad registrada. La racha sigue viva si hoy aún no hay
 * registro pero ayer sí (el día no ha terminado): no castigamos por la hora.
 */
export function computeStreak(activeDates: Iterable<string>, today: string): number {
  const set = new Set(activeDates);
  let cursor = set.has(today) ? ms(today) : ms(today) - DAY;
  let n = 0;
  while (set.has(iso(cursor))) {
    n++;
    cursor -= DAY;
  }
  return n;
}

export interface WeekInputs {
  week_start: string;
  planned_sessions: number;
  completed_sessions: number;
  planned_meals: number;
  completed_meals: number;
  session_rpe: number[];
  recovery: number[];
  sleep_hours: number[];
  weighIns: WeighIn[];
  goal: Goal;
  deficit_allowed: boolean;
  today?: Date;
}

export interface WeekSummary {
  week_start: string;
  training_adherence_pct: number | null;
  nutrition_adherence_pct: number | null;
  avg_rpe: number | null;
  avg_recovery: number | null;
  avg_sleep: number | null;
  weight_trend_pct_per_week: number | null;
  calorie: CalorieDecision;
  highlights: string[];
}

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null);

export function summarizeWeek(w: WeekInputs): WeekSummary {
  const training = pct(Math.min(w.completed_sessions, w.planned_sessions), w.planned_sessions);
  const nutrition = pct(w.completed_meals, w.planned_meals);
  const trend = weeklyTrend(w.weighIns, w.today);
  // La adherencia nutricional por comidas marcadas es aproximada: si no hay datos, no se ajustan calorías.
  const calorie = decideCalories(w.goal, w.weighIns, nutrition ?? 0, w.deficit_allowed, w.today);
  const avgRecovery = avg(w.recovery);
  const avgRpe = avg(w.session_rpe);

  // Mensajes no culpabilizantes: se celebran avances y se proponen pasos concretos.
  const highlights: string[] = [];
  if (training !== null && training >= 100) highlights.push("Completaste todas tus sesiones de la semana.");
  else if (training !== null && training > 0) highlights.push(`Hiciste ${w.completed_sessions} de ${w.planned_sessions} sesiones. Cada sesión suma.`);
  else if (w.planned_sessions > 0) highlights.push("Esta semana no registraste sesiones. Una sesión corta también cuenta para retomar.");
  if (nutrition !== null && nutrition >= 70) highlights.push("Seguiste la mayor parte del plan de comidas.");
  if (avgRecovery !== null && avgRecovery <= 2) highlights.push("Tu recuperación fue baja: prioriza el sueño y considera bajar un poco el volumen.");
  if (avgRpe !== null && avgRpe >= 9) highlights.push("Las sesiones se sintieron muy exigentes. Está bien dejar más repeticiones en reserva.");

  return {
    week_start: w.week_start,
    training_adherence_pct: training,
    nutrition_adherence_pct: nutrition,
    avg_rpe: avgRpe,
    avg_recovery: avgRecovery,
    avg_sleep: avg(w.sleep_hours),
    weight_trend_pct_per_week: trend ? Math.round(trend.pct_per_week * 100) / 100 : null,
    calorie,
    highlights,
  };
}

/** Ruta de foto válida: <uid>/<uuid>.jpg — sin subcarpetas ni nombres arbitrarios. */
export function isOwnPhotoPath(userId: string, path: string): boolean {
  return new RegExp(`^${userId}/[0-9a-f-]{36}\\.jpg$`).test(path);
}
