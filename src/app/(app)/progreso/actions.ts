"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";

const schema = z.object({
  weight_kg: z.coerce.number().min(25, "Revisa el peso.").max(400, "Revisa el peso."),
  measured_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => new Date(d) <= new Date(), "La fecha no puede ser futura."),
});

export async function logWeight(_: unknown, form: FormData): Promise<{ error?: string; ok?: boolean }> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { supabase, id } = await requireUser();
  const { error } = await supabase.from("body_metrics").upsert({ user_id: id, ...parsed.data }, { onConflict: "user_id,measured_on" });
  if (error) return { error: "No pudimos guardar el peso." };
  revalidatePath("/progreso");
  revalidatePath("/hoy");
  return { ok: true };
}

export async function deleteWeight(date: string) {
  const d = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(date);
  const { supabase, id } = await requireUser();
  await supabase.from("body_metrics").delete().eq("user_id", id).eq("measured_on", d);
  revalidatePath("/progreso");
}
