"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { isOwnPhotoPath } from "@/lib/engine/tracking";
import { LEGAL_VERSION } from "@/lib/validation/auth";

const BUCKET = "progress-photos";

export async function hasPhotoConsent(): Promise<boolean> {
  const { supabase, id } = await requireUser();
  const { data } = await supabase.from("consents").select("granted").eq("user_id", id).eq("kind", "photo_storage")
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  return data?.granted === true;
}

export async function grantPhotoConsent() {
  const { supabase, id } = await requireUser();
  await supabase.from("consents").insert({ user_id: id, kind: "photo_storage", granted: true, document_version: LEGAL_VERSION });
  revalidatePath("/progreso/fotos");
}

/** Registra una foto ya subida al bucket privado. La BD verifica además que el objeto exista en la carpeta del usuario. */
export async function registerPhoto(input: { path: string; pose: "front" | "side" | "back"; taken_on: string }) {
  const v = z.object({
    path: z.string().max(200),
    pose: z.enum(["front", "side", "back"]),
    taken_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => new Date(d) <= new Date(Date.now() + 86400000), "Fecha futura."),
  }).parse(input);
  const { supabase, id } = await requireUser();
  if (!isOwnPhotoPath(id, v.path)) throw new Error("Ruta de foto no válida.");
  if (!(await hasPhotoConsent())) throw new Error("Primero acepta el almacenamiento de fotos.");
  const { error } = await supabase.from("progress_photos").insert({ user_id: id, storage_path: v.path, pose: v.pose, taken_on: v.taken_on });
  if (error) {
    await supabase.storage.from(BUCKET).remove([v.path]);
    throw new Error("No pudimos guardar la foto.");
  }
  revalidatePath("/progreso/fotos");
}

/** Borrado definitivo: archivo y metadatos. */
export async function deletePhoto(photoId: string) {
  const { supabase } = await requireUser();
  const { data: photo } = await supabase.from("progress_photos").select("id, storage_path").eq("id", z.uuid().parse(photoId)).maybeSingle();
  if (!photo) return;
  const { error } = await supabase.storage.from(BUCKET).remove([photo.storage_path]);
  if (error) throw new Error("No pudimos borrar el archivo. Inténtalo de nuevo.");
  await supabase.from("progress_photos").delete().eq("id", photo.id);
  revalidatePath("/progreso/fotos");
}

/** Retirar el consentimiento borra todas las fotos. */
export async function revokePhotoConsent() {
  const { supabase, id } = await requireUser();
  const { data: photos } = await supabase.from("progress_photos").select("storage_path").eq("user_id", id);
  const paths = (photos ?? []).map((p) => p.storage_path);
  if (paths.length) {
    const { error } = await supabase.storage.from(BUCKET).remove(paths);
    if (error) throw new Error("No pudimos borrar tus fotos. Inténtalo de nuevo.");
  }
  await supabase.from("progress_photos").delete().eq("user_id", id);
  await supabase.from("consents").insert({ user_id: id, kind: "photo_storage", granted: false, document_version: LEGAL_VERSION });
  revalidatePath("/progreso/fotos");
}
