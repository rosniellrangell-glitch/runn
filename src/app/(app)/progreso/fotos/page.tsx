import type { Metadata } from "next";
import Link from "next/link";
import { getUserBundle } from "@/lib/dal";
import { localDate } from "@/lib/services/tracking";
import { Card, EmptyState, Notice } from "@/components/ui";
import { PhotoUpload } from "@/components/photo-upload";
import { PhotoCompare } from "@/components/photo-compare";
import { ConsentButtons, DeletePhoto } from "@/components/photo-actions";
import { hasPhotoConsent } from "./actions";

export const metadata: Metadata = { title: "Fotos de progreso" };
const POSE = { front: "Frontal", side: "Lateral", back: "Posterior" } as const;

export default async function PhotosPage() {
  const { user, profile } = await getUserBundle();
  const consent = await hasPhotoConsent();
  const today = localDate(profile.timezone);

  const { data: rows } = consent
    ? await user.supabase.from("progress_photos").select("id, storage_path, pose, taken_on").eq("user_id", user.id).order("taken_on", { ascending: false })
    : { data: [] };
  // URLs firmadas de corta duración (2 min): no existen enlaces públicos permanentes.
  const { data: signed } = rows && rows.length
    ? await user.supabase.storage.from("progress-photos").createSignedUrls(rows.map((r) => r.storage_path), 120)
    : { data: [] };
  const photos = (rows ?? []).map((r, i) => ({
    ...r, url: signed?.[i]?.signedUrl ?? "",
    label: `${new Date(r.taken_on + "T12:00:00Z").toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })} · ${POSE[r.pose as keyof typeof POSE]}`,
  })).filter((p) => p.url);
  const byDate = [...new Set(photos.map((p) => p.taken_on))];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link href="/progreso" className="text-sm text-mute hover:text-chalk">← Progreso</Link>
      <header>
        <h1 className="display text-3xl font-bold sm:text-4xl">Fotos de progreso</h1>
        <p className="mt-2 text-mute">Opcional. Todo RUNN funciona sin fotos.</p>
      </header>

      {!consent ? (
        <Card>
          <h2 className="font-semibold">Antes de empezar</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-mute">
            <li>Tus fotos se guardan en un espacio privado al que solo accede tu cuenta. No hay enlaces públicos ni perfiles públicos.</li>
            <li>Antes de subirlas eliminamos los metadatos de la imagen, incluida la ubicación.</li>
            <li>No las usamos para entrenar modelos ni las compartimos. El equipo de RUNN no tiene acceso a ellas.</li>
            <li>No analizamos tus fotos con IA. Una foto no permite medir con precisión tu grasa corporal ni tu salud.</li>
            <li>Puedes borrar cualquier foto, o todas, cuando quieras.</li>
          </ul>
          <div className="mt-5"><ConsentButtons granted={false} /></div>
        </Card>
      ) : (
        <>
          <Card>
            <h2 className="font-semibold">Añadir foto</h2>
            <p className="mt-1 text-sm text-mute">Para comparar bien: misma luz, misma distancia (unos 2 m), cámara a la altura del pecho, postura relajada y ropa parecida.</p>
            <div className="mt-4"><PhotoUpload userId={user.id} today={today} /></div>
          </Card>

          {photos.length >= 2 && (
            <Card>
              <h2 className="font-semibold">Comparar</h2>
              <div className="mt-4"><PhotoCompare photos={photos} /></div>
              <p className="mt-4 text-xs text-faint">La luz, el ángulo y la hora del día cambian mucho una foto. Úsalas como referencia visual, no como medición.</p>
            </Card>
          )}

          <Card>
            <h2 className="font-semibold">Línea de tiempo</h2>
            {photos.length === 0 ? (
              <div className="mt-4"><EmptyState title="Aún no hay fotos">Sube una foto frontal, otra lateral y otra posterior para tener tu punto de partida.</EmptyState></div>
            ) : (
              <ol className="mt-4 flex flex-col gap-6">
                {byDate.map((d) => (
                  <li key={d}>
                    <p className="text-sm text-mute">{new Date(d + "T12:00:00Z").toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</p>
                    <ul className="mt-2 grid grid-cols-3 gap-2">
                      {photos.filter((p) => p.taken_on === d).map((p) => (
                        <li key={p.id} className="flex flex-col gap-1">
                          {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada temporal */}
                          <img src={p.url} alt={p.label} className="aspect-[3/4] w-full rounded-xl bg-raised object-cover" />
                          <div className="flex items-center justify-between"><span className="text-xs text-mute">{POSE[p.pose as keyof typeof POSE]}</span><DeletePhoto id={p.id} /></div>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            )}
          </Card>
          <Notice><div className="flex flex-col gap-3"><span>Puedes retirar tu consentimiento en cualquier momento.</span><ConsentButtons granted /></div></Notice>
        </>
      )}
    </div>
  );
}
