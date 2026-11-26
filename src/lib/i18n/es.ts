/** Textos de dominio en español. Añadir otros idiomas con la misma forma (en.ts, pt.ts…). */
export const es = {
  goal: {
    gain_muscle: "Ganar masa muscular",
    lose_fat: "Perder grasa",
    recomposition: "Recomposición corporal",
    endurance: "Mejorar resistencia",
    maintain: "Mantener el peso",
  },
  experience: { beginner: "Principiante", intermediate: "Intermedio", advanced: "Avanzado" },
  location: { gym: "Gimnasio", home: "Casa", outdoor: "Exterior" },
  activity: {
    sedentary: "Sedentaria (oficina, poco movimiento)",
    light: "Ligera (caminas a diario)",
    moderate: "Moderada (trabajo de pie)",
    high: "Alta (trabajo físico)",
  },
  style: {
    balanced: "Equilibrado",
    budget: "Económico",
    high_protein: "Alto en proteínas",
    traditional: "Tradicional",
    vegetarian: "Vegetariano",
    lactose_free: "Sin lactosa",
  },
  budget: { low: "Ajustado", medium: "Medio", high: "Holgado" },
  slot: { breakfast: "Desayuno", snack_am: "Merienda de la mañana", lunch: "Almuerzo", snack_pm: "Merienda de la tarde", dinner: "Cena" },
  allergen: {
    egg: "Huevo", fish: "Pescado", shellfish: "Mariscos", milk: "Leche (proteína)", gluten: "Gluten",
    peanut: "Maní", tree_nuts: "Frutos secos", soy: "Soya",
  },
  limitation: { knee: "Rodillas", lower_back: "Zona lumbar", shoulder: "Hombros", wrist: "Muñecas", hip: "Cadera" },
  condition: {
    eating_disorder: "Trastorno de la conducta alimentaria (actual o pasado)",
    diabetes_meds: "Diabetes con medicación",
    kidney: "Enfermedad renal",
    cardiac: "Enfermedad cardiovascular",
    hypertension: "Hipertensión",
  },
  equipment: {
    dumbbell: "Mancuernas", barbell: "Barra y discos", bench: "Banco", pullup_bar: "Barra de dominadas",
    bands: "Bandas elásticas", kettlebell: "Kettlebell", machine: "Máquinas", cable: "Poleas", bodyweight: "Peso corporal",
  },
  weekday: ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"],
  weekdayShort: ["L", "M", "X", "J", "V", "S", "D"],
  basis: { raw: "en crudo", cooked: "cocido", as_sold: "tal como se vende" },
} as const;
