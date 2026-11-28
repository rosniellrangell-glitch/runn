import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getUserBundle } from "@/lib/dal";
import { getActiveProgram } from "@/lib/services/queries";
import { Button, Card } from "@/components/ui";
import { ExerciseGuide } from "@/components/exercise-guide";
import { startSession } from "../actions";
import { es } from "@/lib/i18n/es";

export const metadata: Metadata = { title: "Sesión" };

const fmtRest = (s: number) => (s >= 60 && s % 30 === 0 ? `${(s / 60).toLocaleString("es")} min` : `${s} s`);

export default async function DayPage({ params }: { params: Promise<{ dayId: string }> }) {
  const { dayId } = await params;
  if (!z.uuid().safeParse(dayId).success) notFound();
  const { user } = await getUserBundle();
  const program = await getActiveProgram(user.supabase, user.id);
  const day = program?.days.find((d) => d.id === dayId);
  if (!day) notFound();

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link href="/entreno" className="text-sm text-mute hover:text-chalk">← Entrenamiento</Link>
      <header>
        <p className="text-sm text-mute">{es.weekday[day.weekday]}</p>
        <h1 className="display mt-1 text-4xl font-extrabold">{day.name}</h1>
      </header>

      <Card>
        <h2 className="font-semibold">Calentamiento</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-mute">{day.warmup.map((w) => <li key={w}>{w}</li>)}</ul>
      </Card>

      <ol className="flex flex-col gap-3">
        {day.program_exercises.map((p, i) => (
          <li key={p.id}>
            <Card as="article">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-faint">Ejercicio {i + 1} · {p.exercises.primary_muscles.join(", ")}</p>
                  <Link href={`/entreno/ejercicio/${p.exercise_slug}`} className="mt-0.5 block text-lg font-semibold hover:text-accent-ink">{p.exercises.name_es}</Link>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3">
                <div><dt className="text-xs text-mute">Series</dt><dd className="display num text-2xl font-extrabold">{p.sets}</dd></div>
                <div><dt className="text-xs text-mute">{p.duration_seconds ? "Duración" : "Repeticiones"}</dt><dd className="display num text-2xl font-extrabold">{p.duration_seconds ? (p.duration_seconds >= 120 ? `${Math.round(p.duration_seconds / 60)}′` : `${p.duration_seconds}″`) : `${p.rep_min}–${p.rep_max}`}</dd></div>
                <div><dt className="text-xs text-mute">Descanso</dt><dd className="display num whitespace-nowrap text-2xl font-extrabold">{fmtRest(p.rest_seconds)}</dd></div>
              </dl>
              <ExerciseGuide primary={p.exercises.primary_muscles} secondary={p.exercises.secondary_muscles} cues={p.exercises.cues} errors={p.exercises.common_errors} open={i === 0} />
              <p className="mt-4 text-sm leading-relaxed text-mute">{p.load_guidance}</p>
              {p.load_kg !== null && <p className="mt-2 text-sm">Carga de trabajo actual: <span className="num font-semibold">{p.load_kg} kg</span></p>}
            </Card>
          </li>
        ))}
      </ol>
      <form action={startSession.bind(null, day.id)} className="sticky bottom-20 lg:bottom-6">
        <Button size="lg" type="submit" className="w-full shadow-lg shadow-black/40">Empezar sesión</Button>
      </form>
    </div>
  );
}
