"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { registerPhoto } from "@/app/(app)/progreso/fotos/actions";
import { Button, inputClass, Notice } from "./ui";

/**
 * Re-codifica la imagen en el navegador: reduce a 1600 px y genera un JPEG nuevo.
 * Así se eliminan los metadatos EXIF (incluida la ubicación GPS) antes de subirla.
 */
async function sanitize(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("No pudimos leer esa imagen. Prueba con otra foto en JPG o PNG.");
  }
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("No se pudo procesar la imagen."))), "image/jpeg", 0.85));
}

export function PhotoUpload({ userId, today }: { userId: string; today: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [pose, setPose] = useState<"front" | "side" | "back">("front");
  const [date, setDate] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [pending, start] = useTransition();

  const upload = () =>
    start(async () => {
      setError(null); setOk(false);
      if (!file) return setError("Elige una foto.");
      if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) return setError("Formato no compatible. Usa JPG, PNG o WebP.");
      if (file.size > 25 * 1024 * 1024) return setError("La foto es demasiado grande (máximo 25 MB).");
      try {
        const blob = await sanitize(file);
        const path = `${userId}/${crypto.randomUUID()}.jpg`;
        const supabase = createClient();
        const { error: upErr } = await supabase.storage.from("progress-photos").upload(path, blob, { contentType: "image/jpeg", upsert: false });
        if (upErr) throw new Error("No pudimos subir la foto.");
        await registerPhoto({ path, pose, taken_on: date });
        setFile(null); setOk(true);
        const input = document.getElementById("photo-file") as HTMLInputElement | null;
        if (input) input.value = "";
      } catch (e) {
        setError((e as Error).message);
      }
    });

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">Foto
        <input id="photo-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="text-sm text-mute file:mr-3 file:h-11 file:rounded-full file:border-0 file:bg-raised file:px-4 file:text-chalk" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">Ángulo
          <select value={pose} onChange={(e) => setPose(e.target.value as typeof pose)} className={inputClass}>
            <option value="front">Frontal</option><option value="side">Lateral</option><option value="back">Posterior</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">Fecha
          <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className={inputClass} />
        </label>
      </div>
      <Button onClick={upload} disabled={pending || !file} className="self-start">{pending ? "Subiendo…" : "Guardar foto"}</Button>
      {ok && <Notice>Foto guardada en tu espacio privado.</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
