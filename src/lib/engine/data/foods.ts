/**
 * Catálogo nutricional semilla. Valores por 100 g de porción comestible.
 * Fuente principal: USDA FoodData Central (SR Legacy / Foundation Foods), redondeados a 0,1.
 * Cuando el alimento es un producto comercial genérico (p. ej. proteína en polvo, harina
 * precocida de maíz) se usa un promedio de etiquetas y se indica en `source`.
 *
 * IMPORTANTE: todos los registros se cargan con reviewed=false. Antes del lanzamiento un
 * nutricionista debe revisar y firmar el dataset (ver docs/NUTRICION.md).
 */
import type { Food } from "../types";

export const FOOD_DATASET_VERSION = "foods-2026.11-1";
const USDA = "USDA FoodData Central (SR Legacy)";
const LABEL = "Promedio de etiquetas comerciales";

type Row = [
  id: string, name: string, group: Food["group"], basis: Food["basis"],
  kcal: number, p: number, c: number, f: number, fiber: number,
  allergens: Food["allergens"], tags: string[], cost: Food["cost_tier"],
  source?: string, unit?: [string, number],
];

const rows: Row[] = [
  // Proteínas
  ["egg_whole", "Huevo entero", "protein", "raw", 143, 12.6, 0.7, 9.5, 0, ["egg"], [], 1, USDA, ["unidad", 50]],
  ["egg_white", "Clara de huevo", "protein", "raw", 52, 10.9, 0.7, 0.2, 0, ["egg"], [], 1, USDA, ["clara", 33]],
  ["chicken_breast", "Pechuga de pollo sin piel", "protein", "raw", 120, 22.5, 0, 2.6, 0, [], ["meat"], 2],
  ["beef_lean", "Carne de res magra molida (95 %)", "protein", "raw", 137, 21.4, 0, 5.0, 0, [], ["meat"], 2],
  ["pork_loin", "Lomo de cerdo magro", "protein", "raw", 143, 21.2, 0, 5.7, 0, [], ["meat"], 2],
  ["tuna_water", "Atún en agua (escurrido)", "protein", "as_sold", 116, 25.5, 0, 0.8, 0, ["fish"], ["fish"], 2, USDA, ["lata escurrida", 120]],
  ["white_fish", "Pescado blanco (tilapia/merluza)", "protein", "raw", 96, 20.1, 0, 1.7, 0, ["fish"], ["fish"], 2],
  ["salmon", "Salmón", "protein", "raw", 208, 20.4, 0, 13.4, 0, ["fish"], ["fish"], 3],
  ["sardines_oil", "Sardinas en aceite (escurridas)", "protein", "as_sold", 208, 24.6, 0, 11.5, 0, ["fish"], ["fish"], 1],
  ["greek_yogurt", "Yogur griego natural descremado", "protein", "as_sold", 59, 10.2, 3.6, 0.4, 0, ["milk"], ["lactose"], 2],
  ["cottage_cheese", "Requesón / queso cottage 2 %", "protein", "as_sold", 84, 11.0, 4.3, 2.3, 0, ["milk"], ["lactose"], 2],
  ["fresh_cheese", "Queso blanco fresco", "protein", "as_sold", 299, 18.1, 3.0, 24.0, 0, ["milk"], ["lactose"], 2],
  ["tofu_firm", "Tofu firme", "protein", "as_sold", 144, 17.3, 2.8, 8.7, 2.3, ["soy"], [], 2],
  ["whey_protein", "Proteína de suero en polvo (opcional)", "protein", "as_sold", 400, 80.0, 8.0, 6.0, 0, ["milk"], ["supplement"], 3, LABEL, ["medida", 30]],
  // Bebidas lácteas y alternativas
  ["milk_2", "Leche semidescremada 2 %", "dairy_drink", "as_sold", 50, 3.3, 4.8, 2.0, 0, ["milk"], ["lactose"], 1],
  ["milk_lactose_free", "Leche sin lactosa semidescremada", "dairy_drink", "as_sold", 50, 3.3, 4.8, 2.0, 0, ["milk"], [], 2],
  ["soy_drink", "Bebida de soya sin azúcar", "dairy_drink", "as_sold", 33, 2.9, 1.7, 1.6, 0.4, ["soy"], [], 2],
  // Almidones y cereales
  ["oats", "Avena en hojuelas", "starch", "raw", 379, 13.2, 67.7, 6.5, 10.1, ["gluten"], [], 1],
  ["rice_white", "Arroz blanco", "starch", "raw", 365, 7.1, 80.0, 0.7, 1.3, [], [], 1],
  ["rice_brown", "Arroz integral", "starch", "raw", 370, 7.9, 77.2, 2.9, 3.5, [], [], 2],
  ["pasta", "Pasta seca", "starch", "raw", 371, 13.0, 74.7, 1.5, 3.2, ["gluten"], [], 1],
  ["potato", "Papa", "starch", "raw", 77, 2.0, 17.5, 0.1, 2.2, [], [], 1],
  ["sweet_potato", "Batata", "starch", "raw", 86, 1.6, 20.1, 0.1, 3.0, [], [], 1],
  ["bread_whole", "Pan integral", "starch", "as_sold", 252, 12.4, 42.7, 3.5, 6.0, ["gluten"], [], 1, USDA, ["rebanada", 30]],
  ["corn_flour", "Harina de maíz precocida", "starch", "raw", 360, 7.5, 78.0, 1.5, 4.0, [], [], 1, LABEL],
  ["corn_tortilla", "Tortilla de maíz", "starch", "as_sold", 218, 5.7, 44.6, 2.9, 6.3, [], [], 1, USDA, ["unidad", 25]],
  ["plantain", "Plátano macho", "starch", "raw", 122, 1.3, 31.9, 0.4, 2.3, [], [], 1],
  // Legumbres (en seco)
  ["black_beans", "Caraotas negras (secas)", "legume", "raw", 341, 21.6, 62.4, 1.4, 15.5, [], [], 1],
  ["lentils", "Lentejas (secas)", "legume", "raw", 352, 24.6, 63.4, 1.1, 10.7, [], [], 1],
  ["chickpeas", "Garbanzos (secos)", "legume", "raw", 378, 20.5, 62.9, 6.0, 12.2, [], [], 1],
  // Frutas
  ["banana", "Cambur / banana", "fruit", "raw", 89, 1.1, 22.8, 0.3, 2.6, [], [], 1, USDA, ["unidad", 118]],
  ["apple", "Manzana", "fruit", "raw", 52, 0.3, 13.8, 0.2, 2.4, [], [], 2, USDA, ["unidad", 180]],
  ["orange", "Naranja", "fruit", "raw", 47, 0.9, 11.8, 0.1, 2.4, [], [], 1, USDA, ["unidad", 140]],
  ["strawberries", "Fresas", "fruit", "raw", 32, 0.7, 7.7, 0.3, 2.0, [], [], 2],
  ["papaya", "Lechosa / papaya", "fruit", "raw", 43, 0.5, 10.8, 0.3, 1.7, [], [], 1],
  // Verduras
  ["broccoli", "Brócoli", "veg", "raw", 34, 2.8, 6.6, 0.4, 2.6, [], [], 2],
  ["spinach", "Espinaca", "veg", "raw", 23, 2.9, 3.6, 0.4, 2.2, [], [], 2],
  ["tomato", "Tomate", "veg", "raw", 18, 0.9, 3.9, 0.2, 1.2, [], [], 1],
  ["onion", "Cebolla", "veg", "raw", 40, 1.1, 9.3, 0.1, 1.7, [], [], 1],
  ["bell_pepper", "Pimentón", "veg", "raw", 31, 1.0, 6.0, 0.3, 2.1, [], [], 1],
  ["carrot", "Zanahoria", "veg", "raw", 41, 0.9, 9.6, 0.2, 2.8, [], [], 1],
  ["lettuce", "Lechuga romana", "veg", "raw", 17, 1.2, 3.3, 0.3, 2.1, [], [], 1],
  ["zucchini", "Calabacín", "veg", "raw", 17, 1.2, 3.1, 0.3, 1.0, [], [], 1],
  // Grasas
  ["olive_oil", "Aceite de oliva", "fat", "as_sold", 884, 0, 0, 100, 0, [], [], 2],
  ["avocado", "Aguacate", "fat", "raw", 160, 2.0, 8.5, 14.7, 6.7, [], [], 2],
  ["peanut_butter", "Mantequilla de maní", "fat", "as_sold", 588, 25.1, 20.0, 50.4, 6.0, ["peanut"], [], 2],
  ["almonds", "Almendras", "fat", "raw", 579, 21.2, 21.6, 49.9, 12.5, ["tree_nuts"], [], 3],
  ["walnuts", "Nueces", "fat", "raw", 654, 15.2, 13.7, 65.2, 6.7, ["tree_nuts"], [], 3],
  ["honey", "Miel", "fruit", "as_sold", 304, 0.3, 82.4, 0, 0.2, [], [], 2],
];

export const FOODS: Food[] = rows.map(([id, name_es, group, basis, kcal, protein_g, carbs_g, fat_g, fiber_g, allergens, tags, cost_tier, source, unit]) => ({
  id, name_es, group, basis, kcal, protein_g, carbs_g, fat_g, fiber_g, allergens, tags, cost_tier,
  source: source ?? USDA,
  unit_name: unit?.[0],
  unit_grams: unit?.[1],
}));

export const FOODS_BY_ID: ReadonlyMap<string, Food> = new Map(FOODS.map((f) => [f.id, f]));
