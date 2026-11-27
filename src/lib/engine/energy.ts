/**
 * Estimación de gasto energético y objetivos nutricionales.
 *
 * Método factorial:
 *   - Metabolismo basal: Mifflin-St Jeor (1990). Si el usuario no indica variable
 *     fisiológica se usa el punto medio de las constantes (−78) y se amplía la incertidumbre.
 *   - Actividad no deportiva: factor multiplicativo según actividad diaria.
 *   - Entrenamiento: kcal netas = (MET − 1) × 3,5 × kg / 200 × minutos, promediadas por día.
 * Todos los valores son estimaciones orientativas, no mediciones.
 */
import type { DailyActivity, DietStyle, Goal, HealthFlags, Macros, UserBasics } from "./types";

export const ENGINE_VERSION = "energy-1.0.0";

const NEAT_FACTOR: Record<DailyActivity, number> = {
  sedentary: 1.2,
  light: 1.3,
  moderate: 1.4,
  high: 1.55,
};

export function mifflinStJeor({ age, sex, weight_kg, height_cm }: UserBasics): number {
  const s = sex === "male" ? 5 : sex === "female" ? -161 : -78;
  return 10 * weight_kg + 6.25 * height_cm - 5 * age + s;
}

export function trainingKcalPerDay(weight_kg: number, sessionsPerWeek: number, minutes: number, goal: Goal): number {
  const met = goal === "endurance" ? 7 : 5;
  const perSession = ((met - 1) * 3.5 * weight_kg) / 200 * minutes;
  return (perSession * sessionsPerWeek) / 7;
}

export function bmi(weight_kg: number, height_cm: number): number {
  const h = height_cm / 100;
  return weight_kg / (h * h);
}

export interface EnergyInput extends UserBasics {
  goal: Goal;
  daily_activity: DailyActivity;
  sessions_per_week: number;
  session_minutes: number;
  style?: DietStyle;
  health?: HealthFlags;
}

export interface SafetyNotice {
  code: "minor" | "pregnancy" | "medical" | "underweight" | "floor_applied" | "no_sex_data";
  message: string;
}

export interface EnergyResult {
  bmr: number;
  tdee: number;
  /** Rango de incertidumbre del gasto (±) */
  tdee_range: [number, number];
  target: Macros;
  adjustment_pct: number;
  protein_g_per_kg: number;
  notices: SafetyNotice[];
  /** Si es false no se aplica déficit (seguridad). */
  deficit_allowed: boolean;
  engine_version: string;
}

const KCAL_FLOOR = { female: 1200, male: 1500, unspecified: 1400 } as const;

export function deficitBlockers(age: number, health?: HealthFlags, bmiValue?: number): SafetyNotice[] {
  const out: SafetyNotice[] = [];
  if (age < 18)
    out.push({
      code: "minor",
      message:
        "Como eres menor de 18 años, RUNN no propone déficit calórico. Tu plan prioriza el rendimiento, el crecimiento y hábitos saludables.",
    });
  if (health?.pregnant_or_lactating)
    out.push({
      code: "pregnancy",
      message:
        "Durante el embarazo o la lactancia no se proponen déficits. Consulta a tu profesional de salud antes de cambiar tu alimentación o entrenamiento.",
    });
  const risky = (health?.conditions ?? []).filter((c) => c !== "hypertension");
  if (risky.length > 0)
    out.push({
      code: "medical",
      message:
        "Indicaste una condición que requiere orientación profesional. RUNN mantiene objetivos de mantenimiento y te recomienda revisar el plan con tu médico o nutricionista.",
    });
  if (bmiValue !== undefined && bmiValue < 18.5)
    out.push({
      code: "underweight",
      message: "Tu índice de masa corporal estimado está por debajo del rango habitual, así que no se propone déficit calórico.",
    });
  return out;
}

/** Mínimo de energía que nunca se rebasa al aplicar déficits o ajustes semanales. */
export function safeMinimumKcal(sex: "female" | "male" | undefined, bmr: number): number {
  return Math.max(KCAL_FLOOR[sex ?? "unspecified"], Math.round(bmr));
}

const round = (n: number, step = 1) => Math.round(n / step) * step;

export function computeEnergy(input: EnergyInput): EnergyResult {
  const notices: SafetyNotice[] = [];
  const bmr = mifflinStJeor(input);
  const tdee =
    bmr * NEAT_FACTOR[input.daily_activity] +
    trainingKcalPerDay(input.weight_kg, input.sessions_per_week, input.session_minutes, input.goal);

  const uncertainty = input.sex ? 0.1 : 0.15;
  if (!input.sex)
    notices.push({
      code: "no_sex_data",
      message: "Sin el dato de variable fisiológica, la estimación usa un valor intermedio y tiene un margen de error mayor.",
    });

  const bmiValue = bmi(input.weight_kg, input.height_cm);
  const blockers = deficitBlockers(input.age, input.health, bmiValue);
  notices.push(...blockers);
  const deficit_allowed = blockers.length === 0;

  let adjustment = 0;
  switch (input.goal) {
    case "lose_fat":
      adjustment = deficit_allowed ? -0.2 : 0;
      break;
    case "recomposition":
      adjustment = deficit_allowed ? -0.05 : 0;
      break;
    case "gain_muscle":
      adjustment = 0.1;
      break;
    default:
      adjustment = 0;
  }

  let kcal = tdee * (1 + adjustment);
  if (adjustment < 0) {
    const floor = Math.max(KCAL_FLOOR[input.sex ?? "unspecified"], bmr);
    if (kcal < floor) {
      kcal = Math.min(floor, tdee);
      notices.push({
        code: "floor_applied",
        message: "Se limitó el déficit para no bajar de un mínimo seguro de energía.",
      });
    }
  }

  // Proteína por kg de peso de referencia.
  const baseProtein: Record<Goal, number> = {
    lose_fat: 2.0,
    recomposition: 2.0,
    gain_muscle: 1.8,
    maintain: 1.6,
    endurance: 1.6,
  };
  let gPerKg = baseProtein[input.goal] + (input.style === "high_protein" ? 0.2 : 0);
  gPerKg = Math.min(gPerKg, 2.2);
  if (input.health?.conditions?.includes("kidney")) gPerKg = Math.min(gPerKg, 1.0);
  const h = input.height_cm / 100;
  const refWeight = bmiValue > 27 ? 25 * h * h : input.weight_kg;

  kcal = round(kcal, 10);
  const protein_g = round(refWeight * gPerKg);
  const fat_g = round(Math.max((kcal * 0.27) / 9, 0.6 * input.weight_kg));
  const carbs_g = Math.max(0, round((kcal - protein_g * 4 - fat_g * 9) / 4));

  return {
    bmr: round(bmr),
    tdee: round(tdee, 10),
    tdee_range: [round(tdee * (1 - uncertainty), 10), round(tdee * (1 + uncertainty), 10)],
    target: { kcal: protein_g * 4 + carbs_g * 4 + fat_g * 9, protein_g, carbs_g, fat_g },
    adjustment_pct: Math.round(((kcal - tdee) / tdee) * 100),
    protein_g_per_kg: gPerKg,
    notices,
    deficit_allowed,
    engine_version: ENGINE_VERSION,
  };
}

export function ageFromBirthDate(birth: Date, today = new Date()): number {
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}
