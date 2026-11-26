/**
 * Plantillas de comidas. Gramos de referencia en el estado indicado por cada alimento
 * (crudo/seco salvo productos listos). El motor escala las porciones para cada usuario
 * y recalcula los macros desde el catálogo: aquí no se escriben calorías a mano.
 *
 * key = alimento que da nombre al plato (no se sustituye automáticamente).
 */
import type { DietStyle, MealSlot } from "../types";

export interface TemplateItem {
  food_id: string;
  grams: number;
  key?: boolean;
}

export interface MealTemplate {
  id: string;
  name_es: string;
  slots: MealSlot[];
  /** Estilos donde la plantilla encaja especialmente bien (aumenta su probabilidad). */
  styles: DietStyle[];
  prep_minutes: number;
  instructions: string[];
  items: TemplateItem[];
}

export const TEMPLATE_DATASET_VERSION = "templates-2026.11-1";

const i = (food_id: string, grams: number, key = false): TemplateItem => ({ food_id, grams, key });
const BREAKFAST: MealSlot[] = ["breakfast"];
const SNACK: MealSlot[] = ["snack_am", "snack_pm"];
const MAIN: MealSlot[] = ["lunch", "dinner"];

export const MEAL_TEMPLATES: MealTemplate[] = [
  // ── Desayunos ──
  { id: "bk_oats_banana", name_es: "Avena cremosa con cambur y maní", slots: BREAKFAST, styles: ["budget", "balanced"], prep_minutes: 10,
    instructions: ["Cocina la avena con la leche a fuego medio 4–5 minutos, removiendo.", "Sirve con el cambur en rodajas.", "Añade la mantequilla de maní por encima."],
    items: [i("oats", 50, true), i("milk_2", 200), i("banana", 100, true), i("peanut_butter", 15, true)] },
  { id: "bk_eggs_toast", name_es: "Huevos revueltos con pan integral y tomate", slots: BREAKFAST, styles: ["balanced", "high_protein", "budget"], prep_minutes: 10,
    instructions: ["Bate los huevos y las claras con una pizca de sal.", "Cuaja a fuego bajo con el aceite, sin dejar de mover.", "Sirve con el pan tostado y el tomate en rodajas."],
    items: [i("egg_whole", 100, true), i("egg_white", 66), i("bread_whole", 60, true), i("tomato", 80), i("olive_oil", 5)] },
  { id: "bk_arepa_egg_cheese", name_es: "Arepa con huevo y queso blanco", slots: BREAKFAST, styles: ["traditional", "budget"], prep_minutes: 20,
    instructions: ["Amasa la harina con agua tibia y sal hasta que no se pegue.", "Forma las arepas y cocínalas en budare 6–8 minutos por lado.", "Rellena con el huevo revuelto y el queso rallado."],
    items: [i("corn_flour", 70, true), i("egg_whole", 100, true), i("fresh_cheese", 30, true)] },
  { id: "bk_yogurt_bowl", name_es: "Bol de yogur griego, avena y fresas", slots: BREAKFAST, styles: ["high_protein", "balanced"], prep_minutes: 5,
    instructions: ["Sirve el yogur en un bol.", "Añade la avena, las fresas troceadas y las nueces."],
    items: [i("greek_yogurt", 200, true), i("oats", 30, true), i("strawberries", 100, true), i("walnuts", 10)] },
  { id: "bk_oat_pancakes", name_es: "Panquecas de avena y claras", slots: BREAKFAST, styles: ["high_protein", "budget"], prep_minutes: 15,
    instructions: ["Tritura la avena, las claras y medio cambur hasta obtener una mezcla lisa.", "Cocina porciones pequeñas en sartén antiadherente 2 minutos por lado.", "Sirve con el resto del cambur y la miel."],
    items: [i("oats", 50, true), i("egg_white", 150, true), i("banana", 60), i("honey", 10)] },
  { id: "bk_tofu_scramble", name_es: "Revuelto de tofu con espinaca y tostadas", slots: BREAKFAST, styles: ["vegetarian", "lactose_free"], prep_minutes: 12,
    instructions: ["Desmenuza el tofu con un tenedor.", "Saltéalo con el aceite y la espinaca 5 minutos; sazona al gusto.", "Sirve con el pan tostado y el tomate."],
    items: [i("tofu_firm", 150, true), i("spinach", 50, true), i("bread_whole", 60, true), i("tomato", 80), i("olive_oil", 5)] },
  { id: "bk_cottage_papaya", name_es: "Requesón con lechosa, almendras y tostada", slots: BREAKFAST, styles: ["high_protein", "vegetarian"], prep_minutes: 5,
    instructions: ["Sirve el requesón con la lechosa en cubos.", "Añade las almendras troceadas y acompaña con la tostada."],
    items: [i("cottage_cheese", 200, true), i("papaya", 150, true), i("almonds", 10), i("bread_whole", 30)] },

  { id: "bk_criollo_beans", name_es: "Desayuno criollo: plátano, caraotas y aguacate", slots: BREAKFAST, styles: ["traditional", "vegetarian", "lactose_free"], prep_minutes: 20,
    instructions: ["Hornea o cocina a la plancha el plátano en tajadas.", "Calienta las caraotas cocidas (40 g en seco ≈ 100 g cocidas) con cebolla.", "Sirve con el aguacate en láminas."],
    items: [i("plantain", 150, true), i("black_beans", 40, true), i("avocado", 40, true), i("onion", 30)] },
  { id: "bk_arepa_chicken", name_es: "Arepa con pollo, tomate y aguacate", slots: BREAKFAST, styles: ["traditional", "high_protein"], prep_minutes: 20,
    instructions: ["Prepara las arepas en budare 6–8 minutos por lado.", "Rellena con pollo cocido desmechado, tomate y aguacate."],
    items: [i("corn_flour", 60, true), i("chicken_breast", 100, true), i("tomato", 60), i("avocado", 30, true)] },

  // ── Meriendas ──
  { id: "sn_yogurt_apple", name_es: "Yogur griego con manzana", slots: SNACK, styles: ["high_protein", "balanced"], prep_minutes: 2,
    instructions: ["Trocea la manzana y mézclala con el yogur."],
    items: [i("greek_yogurt", 170, true), i("apple", 120, true)] },
  { id: "sn_pb_toast", name_es: "Tostada con mantequilla de maní y cambur", slots: SNACK, styles: ["budget", "balanced"], prep_minutes: 3,
    instructions: ["Tuesta el pan, unta la mantequilla de maní y cubre con rodajas de cambur."],
    items: [i("bread_whole", 30, true), i("peanut_butter", 15, true), i("banana", 80, true)] },
  { id: "sn_tuna_tostadas", name_es: "Tostadas de maíz con atún y tomate", slots: SNACK, styles: ["high_protein", "budget"], prep_minutes: 5,
    instructions: ["Calienta las tortillas en sartén hasta que estén crujientes.", "Cubre con el atún escurrido y el tomate picado."],
    items: [i("tuna_water", 60, true), i("corn_tortilla", 50, true), i("tomato", 50)] },
  { id: "sn_almonds_orange", name_es: "Naranja y almendras", slots: SNACK, styles: ["vegetarian", "lactose_free"], prep_minutes: 1,
    instructions: ["Pela la naranja y acompáñala con las almendras."],
    items: [i("orange", 150, true), i("almonds", 20, true)] },
  { id: "sn_shake", name_es: "Batido de proteína con leche y cambur", slots: SNACK, styles: ["high_protein"], prep_minutes: 3,
    instructions: ["Licúa la leche, el cambur y la proteína 30 segundos.", "La proteína en polvo es opcional: puedes cambiarla por yogur griego."],
    items: [i("whey_protein", 30, true), i("milk_2", 250, true), i("banana", 80, true)] },
  { id: "sn_boiled_eggs", name_es: "Huevos duros con zanahoria y pan", slots: SNACK, styles: ["budget", "balanced"], prep_minutes: 12,
    instructions: ["Cuece los huevos 10 minutos y enfríalos en agua.", "Acompaña con bastones de zanahoria y el pan."],
    items: [i("egg_whole", 100, true), i("carrot", 80, true), i("bread_whole", 30)] },
  { id: "sn_hummus", name_es: "Hummus casero con bastones de zanahoria", slots: SNACK, styles: ["vegetarian", "lactose_free", "budget"], prep_minutes: 10,
    instructions: ["Usa garbanzos cocidos (40 g en seco ≈ 100 g cocidos).", "Tritúralos con el aceite, limón, ajo y agua hasta que quede cremoso.", "Sirve con zanahoria y pan."],
    items: [i("chickpeas", 40, true), i("carrot", 100, true), i("bread_whole", 30), i("olive_oil", 5)] },
  { id: "sn_cottage_berries", name_es: "Requesón con fresas", slots: SNACK, styles: ["high_protein", "vegetarian"], prep_minutes: 2,
    instructions: ["Sirve el requesón con las fresas troceadas."],
    items: [i("cottage_cheese", 150, true), i("strawberries", 100, true)] },

  // ── Almuerzos y cenas ──
  { id: "mn_chicken_rice", name_es: "Pollo a la plancha con arroz y brócoli", slots: MAIN, styles: ["balanced", "high_protein"], prep_minutes: 25,
    instructions: ["Cocina el arroz (relación 1:2 con agua) unos 18 minutos.", "Sazona el pollo y cocínalo a la plancha 5–6 minutos por lado hasta que no quede rosado.", "Cuece el brócoli al vapor 5 minutos y aliña con el aceite."],
    items: [i("chicken_breast", 150, true), i("rice_white", 70, true), i("broccoli", 100, true), i("olive_oil", 8)] },
  { id: "mn_beef_potato", name_es: "Carne molida guisada con papas y ensalada", slots: MAIN, styles: ["balanced", "traditional"], prep_minutes: 30,
    instructions: ["Sofríe cebolla y pimentón, añade la carne y cocina hasta dorar.", "Agrega las papas en cubos y un poco de agua; cocina tapado 15 minutos.", "Sirve con la lechuga aliñada."],
    items: [i("beef_lean", 140, true), i("potato", 250, true), i("onion", 40), i("bell_pepper", 40), i("lettuce", 80), i("olive_oil", 8)] },
  { id: "mn_pabellon", name_es: "Pabellón ligero: carne mechada, arroz, caraotas y tajadas", slots: ["lunch"], styles: ["traditional"], prep_minutes: 45,
    instructions: ["Cocina las caraotas remojadas hasta que estén tiernas (o usa 125 g ya cocidas).", "Cocina y desmecha la carne con cebolla y pimentón.", "Hornea el plátano en tajadas en lugar de freírlo.", "Sirve con el arroz."],
    items: [i("beef_lean", 120, true), i("rice_white", 60, true), i("black_beans", 50, true), i("plantain", 100, true), i("onion", 40), i("bell_pepper", 40), i("olive_oil", 5)] },
  { id: "mn_lentil_stew", name_es: "Guiso de lentejas con arroz y huevo", slots: MAIN, styles: ["budget", "vegetarian", "lactose_free"], prep_minutes: 35,
    instructions: ["Cocina las lentejas con zanahoria y cebolla picadas unos 25 minutos.", "Prepara el arroz aparte.", "Sirve con el huevo duro o pochado."],
    items: [i("lentils", 70, true), i("rice_white", 40, true), i("egg_whole", 100, true), i("carrot", 60), i("onion", 50), i("olive_oil", 5)] },
  { id: "mn_pasta_tuna", name_es: "Pasta con atún y salsa de tomate", slots: MAIN, styles: ["budget", "balanced"], prep_minutes: 20,
    instructions: ["Cuece la pasta según el paquete.", "Sofríe la cebolla en el aceite, añade el tomate y cocina 8 minutos.", "Incorpora el atún escurrido y mezcla con la pasta."],
    items: [i("pasta", 80, true), i("tuna_water", 120, true), i("tomato", 150), i("onion", 40), i("olive_oil", 8)] },
  { id: "mn_fish_sweet_potato", name_es: "Pescado blanco al horno con batata y calabacín", slots: MAIN, styles: ["balanced", "high_protein"], prep_minutes: 30,
    instructions: ["Hornea la batata en cubos 25 minutos a 200 °C.", "Añade el pescado y el calabacín los últimos 12 minutos.", "Termina con el aceite y limón."],
    items: [i("white_fish", 180, true), i("sweet_potato", 220, true), i("zucchini", 120, true), i("olive_oil", 8)] },
  { id: "mn_chickpea_bowl", name_es: "Bol de garbanzos, arroz, espinaca y queso", slots: MAIN, styles: ["vegetarian"], prep_minutes: 25,
    instructions: ["Usa garbanzos cocidos (70 g en seco ≈ 175 g cocidos).", "Saltea la espinaca y el tomate con el aceite.", "Monta el bol con arroz, garbanzos, verduras y queso desmenuzado."],
    items: [i("chickpeas", 70, true), i("rice_white", 50, true), i("spinach", 60, true), i("tomato", 80), i("fresh_cheese", 30, true), i("olive_oil", 8)] },
  { id: "mn_chicken_arepa", name_es: "Arepas con pollo desmechado y aguacate", slots: MAIN, styles: ["traditional"], prep_minutes: 30,
    instructions: ["Cocina y desmecha el pollo con cebolla y tomate.", "Prepara las arepas en budare.", "Rellena con el pollo y el aguacate en láminas."],
    items: [i("chicken_breast", 130, true), i("corn_flour", 70, true), i("avocado", 40, true), i("tomato", 60), i("onion", 30)] },
  { id: "mn_pork_beans", name_es: "Lomo de cerdo con arroz, caraotas y ensalada", slots: MAIN, styles: ["traditional", "balanced"], prep_minutes: 35,
    instructions: ["Cocina las caraotas (o usa 100 g ya cocidas).", "Dora el lomo en sartén 4 minutos por lado y deja reposar.", "Sirve con arroz y lechuga aliñada."],
    items: [i("pork_loin", 140, true), i("rice_white", 60, true), i("black_beans", 40, true), i("lettuce", 80), i("olive_oil", 5)] },
  { id: "mn_tofu_stirfry", name_es: "Salteado de tofu con pimentón, brócoli y arroz", slots: MAIN, styles: ["vegetarian", "lactose_free"], prep_minutes: 20,
    instructions: ["Dora el tofu en cubos con la mitad del aceite.", "Saltea pimentón y brócoli a fuego alto 4 minutos.", "Mezcla y sirve sobre el arroz."],
    items: [i("tofu_firm", 180, true), i("rice_white", 70, true), i("bell_pepper", 100, true), i("broccoli", 80, true), i("olive_oil", 8)] },
  { id: "mn_salmon_potato", name_es: "Salmón con papas al horno y espinaca", slots: MAIN, styles: ["high_protein"], prep_minutes: 30,
    instructions: ["Hornea las papas en gajos 25 minutos a 200 °C.", "Cocina el salmón 10–12 minutos en el mismo horno.", "Sirve con la espinaca salteada."],
    items: [i("salmon", 140, true), i("potato", 200, true), i("spinach", 80, true)] },
  { id: "mn_omelette", name_es: "Tortilla de espinaca y queso con pan", slots: ["dinner"], styles: ["vegetarian", "budget", "high_protein"], prep_minutes: 12,
    instructions: ["Bate huevos y claras, añade la espinaca y el queso.", "Cuaja a fuego medio-bajo con tapa 5 minutos.", "Acompaña con pan y tomate."],
    items: [i("egg_whole", 100, true), i("egg_white", 99), i("spinach", 50, true), i("fresh_cheese", 30, true), i("bread_whole", 60), i("tomato", 80)] },
  { id: "mn_chicken_wrap", name_es: "Tacos de pollo con aguacate", slots: ["dinner"], styles: ["balanced"], prep_minutes: 20,
    instructions: ["Cocina el pollo en tiras con especias.", "Calienta las tortillas.", "Rellena con pollo, lechuga, tomate y aguacate."],
    items: [i("chicken_breast", 130, true), i("corn_tortilla", 75, true), i("lettuce", 50), i("tomato", 60), i("avocado", 30, true)] },
  { id: "mn_sardine_toast", name_es: "Tostas de sardina con tomate y ensalada", slots: ["dinner"], styles: ["budget"], prep_minutes: 8,
    instructions: ["Tuesta el pan y frota con tomate.", "Coloca las sardinas escurridas.", "Acompaña con lechuga."],
    items: [i("sardines_oil", 90, true), i("bread_whole", 70, true), i("tomato", 100), i("lettuce", 80)] },
  { id: "mn_beans_egg_arepa", name_es: "Arepa con caraotas, huevo y queso", slots: ["dinner"], styles: ["traditional", "budget"], prep_minutes: 20,
    instructions: ["Prepara las arepas en budare.", "Rellena con caraotas cocidas (40 g en seco ≈ 100 g cocidas), huevo revuelto y queso rallado."],
    items: [i("corn_flour", 60, true), i("black_beans", 40, true), i("egg_whole", 100, true), i("fresh_cheese", 20, true)] },
];
