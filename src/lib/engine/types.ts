export type Goal = "gain_muscle" | "lose_fat" | "recomposition" | "endurance" | "maintain";
export type Experience = "beginner" | "intermediate" | "advanced";
export type Sex = "female" | "male";
export type Location = "gym" | "home" | "outdoor";
export type DailyActivity = "sedentary" | "light" | "moderate" | "high";
export type DietStyle = "balanced" | "budget" | "high_protein" | "traditional" | "vegetarian" | "lactose_free";
export type Budget = "low" | "medium" | "high";
export type MealSlot = "breakfast" | "snack_am" | "lunch" | "snack_pm" | "dinner";
export type Allergen = "egg" | "fish" | "shellfish" | "milk" | "gluten" | "peanut" | "tree_nuts" | "soy";
export type Limitation = "knee" | "lower_back" | "shoulder" | "wrist" | "hip";
export type HealthCondition = "eating_disorder" | "diabetes_meds" | "kidney" | "cardiac" | "hypertension";

export type ExchangeGroup = "protein" | "dairy_drink" | "starch" | "legume" | "fruit" | "veg" | "fat";

export interface Food {
  id: string;
  name_es: string;
  group: ExchangeGroup;
  basis: "raw" | "cooked" | "as_sold";
  /** Valores por 100 g */
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  unit_name?: string;
  unit_grams?: number;
  allergens: Allergen[];
  /** 'meat' | 'fish' | 'lactose' | 'supplement' */
  tags: string[];
  cost_tier: 1 | 2 | 3;
  source: string;
  source_ref?: string;
}

export interface Macros {
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface UserBasics {
  age: number;
  sex?: Sex;
  weight_kg: number;
  height_cm: number;
}

export interface HealthFlags {
  pregnant_or_lactating?: boolean;
  conditions?: HealthCondition[];
}
