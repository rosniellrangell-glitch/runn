"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => {
  const t = new Date(d + "T12:00:00Z").getTime();
  return t <= Date.now() + 86400000 && t >= Date.now() - 400 * 86400000;
}, "Fecha fuera de rango.");

const refresh = () => { revalidatePath("/diario"); revalidatePath("/hoy"); };
export type DiaryResult = { error?: string } | undefined;

/** Alimento del catálogo: los macros se calculan en servidor desde la base de datos, no desde el cliente. */
export async function addCatalogFood(_: DiaryResult, form: FormData): Promise<DiaryResult> {
  const parsed = z.object({
    log_date: date,
    food_id: z.string().regex(/^[a-z0-9_]{2,40}$/, "Elige un alimento."),
    grams: z.coerce.number().min(1, "Indica los gramos.").max(3000, "Revisa la cantidad."),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { supabase, id } = await requireUser();
  const { data: f } = await supabase.from("foods").select("id, name_es, kcal, protein_g, carbs_g, fat_g").eq("id", parsed.data.food_id).maybeSingle();
  if (!f) return { error: "Alimento no encontrado." };
  const k = parsed.data.grams / 100;
  const r = (n: number) => Math.round(Number(n) * k * 10) / 10;
  const { error } = await supabase.from("food_logs").insert({
    user_id: id, log_date: parsed.data.log_date, food_id: f.id, label: f.name_es, grams: parsed.data.grams,
    kcal: r(f.kcal), protein_g: r(f.protein_g), carbs_g: r(f.carbs_g), fat_g: r(f.fat_g),
  });
  if (error) return { error: "No pudimos guardar el registro." };
  refresh();
}

/** Registro libre: valores que estima el propio usuario (se muestran como tales). */
export async function addCustomFood(_: DiaryResult, form: FormData): Promise<DiaryResult> {
  const parsed = z.object({
    log_date: date,
    label: z.string().trim().min(2, "Describe lo que comiste.").max(120),
    kcal: z.coerce.number().min(0).max(5000, "Revisa las calorías."),
    protein_g: z.coerce.number().min(0).max(500).default(0),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { supabase, id } = await requireUser();
  const { error } = await supabase.from("food_logs").insert({ user_id: id, ...parsed.data, label: `${parsed.data.label} (estimado por ti)` });
  if (error) return { error: "No pudimos guardar el registro." };
  refresh();
}

export async function deleteFoodLog(logId: string) {
  const { supabase } = await requireUser();
  await supabase.from("food_logs").delete().eq("id", z.uuid().parse(logId));
  refresh();
}

export async function addWater(logDate: string, ml: number) {
  const d = date.parse(logDate);
  const delta = z.number().int().min(-2000).max(2000).parse(ml);
  const { supabase, id } = await requireUser();
  const { data } = await supabase.from("daily_logs").select("water_ml").eq("user_id", id).eq("log_date", d).maybeSingle();
  const water_ml = Math.min(15000, Math.max(0, (data?.water_ml ?? 0) + delta));
  await supabase.from("daily_logs").upsert({ user_id: id, log_date: d, water_ml }, { onConflict: "user_id,log_date" });
  refresh();
}

export async function setSleep(_: DiaryResult, form: FormData): Promise<DiaryResult> {
  const parsed = z.object({ log_date: date, sleep_hours: z.coerce.number().min(0).max(24, "Revisa las horas.") }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { supabase, id } = await requireUser();
  await supabase.from("daily_logs").upsert({ user_id: id, ...parsed.data }, { onConflict: "user_id,log_date" });
  refresh();
}
