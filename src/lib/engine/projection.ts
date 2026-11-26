/**
 * Proyección de resultados: rangos aproximados, nunca garantías.
 *
 * Supuestos (literatura de entrenamiento y nutrición deportiva, valores conservadores):
 *  - Pérdida de grasa sostenible: 0,3–1,0 % del peso corporal por semana.
 *  - Ganancia de peso en volumen: ~0,1–0,35 %/semana; el músculo es solo una parte.
 *  - Fuerza: principiantes suelen notar mejoras de rendimiento en 2–6 semanas.
 *  - Cambios visuales: suelen requerir varias semanas de constancia; muy variables.
 * La incertidumbre se reduce cuando hay datos propios (tendencia real del usuario).
 */
import type { Experience, Goal } from "./types";
import { TARGET_RATE, weeklyTrend, type WeighIn } from "./progression";

export interface Scenario {
  label: "Conservador" | "Intermedio" | "Optimista";
  weeks: number;
  pct_per_week: number;
}

export interface Projection {
  weight?: { from_kg: number; to_kg: number; scenarios: Scenario[]; based_on: "user_trend" | "reference_rates" };
  performance: { weeks_range: [number, number]; text: string };
  measurements: { weeks_range: [number, number]; text: string };
  visual: { weeks_range: [number, number]; text: string };
  uncertainty: "alta" | "media" | "baja";
  disclaimer: string;
}

const DISCLAIMER =
  "Son estimaciones orientativas basadas en promedios. Tu progreso real depende de la constancia, la alimentación, el descanso, la genética, el estrés y otros factores. No es una garantía de resultados.";

export function project(params: {
  goal: Goal;
  experience: Experience;
  weight_kg: number;
  target_weight_kg?: number | null;
  weighIns?: WeighIn[];
  deficit_allowed: boolean;
  today?: Date;
}): Projection {
  const { goal, experience, weight_kg, target_weight_kg, weighIns = [], deficit_allowed } = params;
  const trend = weeklyTrend(weighIns, params.today);
  const uncertainty: Projection["uncertainty"] = trend && trend.weeks >= 2 ? (weighIns.length >= 20 ? "baja" : "media") : "alta";

  const perfWeeks: Record<Experience, [number, number]> = { beginner: [2, 6], intermediate: [4, 10], advanced: [8, 16] };
  const out: Projection = {
    performance: {
      weeks_range: perfWeeks[experience],
      text: "Es el primer cambio que suele notarse: más repeticiones o más carga con la misma técnica.",
    },
    measurements: { weeks_range: [4, 8], text: "Las medidas (cintura, cadera, brazos) suelen moverse antes que el reflejo en el espejo." },
    visual: { weeks_range: [8, 16], text: "Los cambios visibles requieren semanas de constancia y varían mucho entre personas." },
    uncertainty,
    disclaimer: DISCLAIMER,
  };

  const wantsChange = target_weight_kg && Math.abs(target_weight_kg - weight_kg) >= 0.5;
  const losing = wantsChange && target_weight_kg! < weight_kg;
  if (wantsChange && (!losing || deficit_allowed) && (goal === "lose_fat" || goal === "gain_muscle" || goal === "recomposition")) {
    const diffPct = (Math.abs(target_weight_kg! - weight_kg) / weight_kg) * 100;
    let rates: number[];
    let based: "user_trend" | "reference_rates" = "reference_rates";
    const [lo, hi] = TARGET_RATE[goal].map(Math.abs).sort((a, b) => a - b);
    const ref = goal === "recomposition" ? [0.1, 0.2, 0.3] : [lo || 0.1, (lo + hi) / 2, hi];
    rates = ref;
    if (trend && trend.weeks >= 2 && Math.sign(trend.pct_per_week) === (losing ? -1 : 1) && Math.abs(trend.pct_per_week) > 0.05) {
      const r = Math.min(Math.abs(trend.pct_per_week), hi || 1);
      rates = [r * 0.7, r, Math.min(r * 1.2, hi || r)];
      based = "user_trend";
    }
    const labels: Scenario["label"][] = ["Conservador", "Intermedio", "Optimista"];
    out.weight = {
      from_kg: weight_kg,
      to_kg: target_weight_kg!,
      based_on: based,
      scenarios: rates.map((r, i) => ({ label: labels[i], pct_per_week: Math.round(r * 100) / 100, weeks: Math.ceil(diffPct / r) })),
    };
  }
  return out;
}
