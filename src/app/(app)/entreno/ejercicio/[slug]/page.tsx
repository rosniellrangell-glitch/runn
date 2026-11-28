import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { Card, Notice } from "@/components/ui";

export const metadata: Metadata = { title: "Ejercicio" };
const DIFF = ["", "Básico", "Intermedio", "Avanzado"];

export default async function ExercisePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9_]{2,60}$/.test(slug)) notFound();
  const { supabase } = await requireUser();
  const { data: ex } = await supabase.from("exercises").select("*").eq("slug", slug).maybeSingle();
  if (!ex) notFound();
  const { data: alts } = ex.alternatives.length
    ? await supabase.from("exercises").select("slug, name_es").in("slug", ex.alternatives)
    : { data: [] as { slug: string; name_es: string }[] };

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link href="/entreno" className="text-sm text-mute hover:text-chalk">← Entrenamiento</Link>
      <header>
        <p className="text-sm text-mute">{DIFF[ex.difficulty]} · {ex.primary_muscles.join(", ")}{ex.secondary_muscles.length > 0 && ` (y ${ex.secondary_muscles.join(", ")})`}</p>
        <h1 className="display mt-1 text-4xl font-extrabold">{ex.name_es}</h1>
      </header>
      {ex.media_url ? (
        <video src={ex.media_url} controls muted playsInline className="w-full rounded-[var(--radius-card)] bg-surface" />
      ) : (
        <Notice>El vídeo demostrativo de este ejercicio está pendiente de incorporar desde una fuente con licencia. Mientras tanto, sigue las indicaciones técnicas.</Notice>
      )}
      <Card>
        <h2 className="font-semibold">Cómo hacerlo</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-mute">{ex.cues.map((c: string) => <li key={c}>{c}</li>)}</ol>
      </Card>
      <Card>
        <h2 className="font-semibold">Errores frecuentes</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-mute">{ex.common_errors.map((c: string) => <li key={c}>{c}</li>)}</ul>
      </Card>
      {alts && alts.length > 0 && (
        <Card>
          <h2 className="font-semibold">Alternativas</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {alts.map((a) => <li key={a.slug}><Link href={`/entreno/ejercicio/${a.slug}`} className="inline-flex h-10 items-center rounded-full border border-line px-4 text-sm hover:border-mute">{a.name_es}</Link></li>)}
          </ul>
        </Card>
      )}
    </div>
  );
}
