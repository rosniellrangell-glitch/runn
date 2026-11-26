import { z } from "zod";

const ALLERGENS = ["egg", "fish", "shellfish", "milk", "gluten", "peanut", "tree_nuts", "soy"] as const;
const LIMITATIONS = ["knee", "lower_back", "shoulder", "wrist", "hip"] as const;
const CONDITIONS = ["eating_disorder", "diabetes_meds", "kidney", "cardiac", "hypertension"] as const;
const EQUIPMENT = ["dumbbell", "barbell", "bench", "pullup_bar", "bands", "kettlebell", "machine", "cable"] as const;

/** Todas las magnitudes llegan en sistema métrico; la conversión de unidades es de presentación. */
export const onboardingSchema = z.object({
  unit_system: z.enum(["metric", "imperial"]),
  weight_kg: z.number().min(30, "Revisa tu peso.").max(300, "Revisa tu peso."),
  height_cm: z.number().min(120, "Revisa tu altura.").max(230, "Revisa tu altura."),
  sex: z.enum(["female", "male"]).nullable(),
  country: z.string().regex(/^[A-Z]{2}$/).nullable(),
  goal: z.enum(["gain_muscle", "lose_fat", "recomposition", "endurance", "maintain"]),
  target_weight_kg: z.number().min(30).max(300).nullable(),
  expectations: z.string().trim().max(500).nullable(),
  experience: z.enum(["beginner", "intermediate", "advanced"]),
  training_days: z.array(z.number().int().min(0).max(6)).min(1, "Elige al menos un día.").max(7),
  session_minutes: z.number().int().min(20).max(150),
  location: z.enum(["gym", "home", "outdoor"]),
  equipment: z.array(z.enum(EQUIPMENT)).max(EQUIPMENT.length),
  limitations: z.array(z.enum(LIMITATIONS)).max(LIMITATIONS.length),
  daily_activity: z.enum(["sedentary", "light", "moderate", "high"]),
  style: z.enum(["balanced", "budget", "high_protein", "traditional", "vegetarian", "lactose_free"]),
  meals_per_day: z.union([z.literal(3), z.literal(4), z.literal(5)]),
  allergies: z.array(z.enum(ALLERGENS)).max(ALLERGENS.length),
  lactose_intolerant: z.boolean(),
  excluded_foods: z.array(z.string().regex(/^[a-z0-9_]{2,40}$/)).max(60),
  favorite_foods: z.array(z.string().regex(/^[a-z0-9_]{2,40}$/)).max(60),
  budget: z.enum(["low", "medium", "high"]),
  health_consent: z.boolean(),
  pregnant_or_lactating: z.boolean(),
  conditions: z.array(z.enum(CONDITIONS)).max(CONDITIONS.length),
  injury_notes: z.string().trim().max(500).nullable(),
}).refine((v) => v.target_weight_kg === null || v.goal !== "lose_fat" || v.target_weight_kg < v.weight_kg, {
  message: "Para perder grasa, el peso objetivo debería ser menor que el actual.", path: ["target_weight_kg"],
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
export const OPTIONS = { ALLERGENS, LIMITATIONS, CONDITIONS, EQUIPMENT };
