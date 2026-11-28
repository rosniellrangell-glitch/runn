import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { Card, Notice } from "@/components/ui";
import { ActiveWorkout, type ActiveExercise, type LoggedSet } from "@/components/active-workout";
import type { SessionSummaryItem } from "../../actions";

export const metadata: Metadata = { title: "Sesión en curso" };

type DayRow = {
  name: string;
  program_exercises: {
    position: number; exercise_slug: string; sets: number; rep_min: number; rep_max: number; duration_seconds: number | null;
    rest_seconds: number; target_rir: number; load_kg: number | null; load_guidance: string;
    exercises: { name_es: string; timed: boolean; alternatives: string[]; primary_muscles: string[]; secondary_muscles: string[]; cues: string[]; common_errors: string[] };
  }[];
};

export default async function SessionPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  if (!z.uuid().safeParse(sessionId).success) notFound();
  const { supabase, id: userId } = await requireUser();
  const { data: session } = await supabase.from("workout_sessions").select("*").eq("id", sessionId).maybeSingle();
  if (!session) notFound();

  const { data: day } = session.program_day_id
    ? await supabase.from("program_days")
        .select("name, program_exercises(position, exercise_slug, sets, rep_min, rep_max, duration_seconds, rest_seconds, target_rir, load_kg, load_guidance, exercises(name_es, timed, alternatives, primary_muscles, secondary_muscles, cues, common_errors))")
        .eq("id", session.program_day_id).maybeSingle<DayRow>()
    : { data: null };
  const exercises = (day?.program_exercises ?? []).sort((a, b) => a.position - b.position);
  const names = Object.fromEntries(exercises.map((e) => [e.exercise_slug, e.exercises.name_es]));

  if (session.ended_at) {
    const summary = (session.summary ?? []) as SessionSummaryItem[];
    const minutes = Math.round((new Date(session.ended_at).getTime() - new Date(session.started_at).getTime()) / 60000);
    return (
      <div className="flex max-w-3xl flex-col gap-6">
        <Link href="/entreno" className="text-sm text-mute hover:text-chalk">← Entrenamiento</Link>
        <h1 className="display text-3xl font-bold sm:text-4xl">Sesión completada</h1>
        <Card>
          <dl className="grid grid-cols-3 gap-4">
            <div><dt className="text-xs text-mute">Duración</dt><dd className="display num text-2xl font-extrabold">{minutes} min</dd></div>
            <div><dt className="text-xs text-mute">Esfuerzo</dt><dd className="display num text-2xl font-extrabold">{session.session_rpe}/10</dd></div>
            <div><dt className="text-xs text-mute">Recuperación</dt><dd className="display num text-2xl font-extrabold">{session.recovery}/5</dd></div>
          </dl>
        </Card>
        {summary.length > 0 && (
          <Card>
            <h2 className="font-semibold">Para la próxima sesión</h2>
            <ul className="mt-4 divide-y divide-line">
              {summary.map((s) => (
                <li key={s.exercise_slug} className="py-3">
                  <p className="font-medium">{names[s.exercise_slug] ?? s.exercise_slug}</p>
                  <p className="mt-1 text-sm text-mute">{s.reason}</p>
                  {s.action === "swap" && <Link href={`/entreno/ejercicio/${s.exercise_slug}`} className="mt-1 inline-block text-sm text-accent-ink">Ver alternativas</Link>}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    );
  }

  const { data: logged } = await supabase.from("set_logs").select("exercise_slug, set_number, weight_kg, reps, duration_seconds, rir").eq("session_id", sessionId);
  // Último rendimiento por ejercicio (sesiones terminadas), como referencia al elegir carga.
  const slugs = exercises.map((e) => e.exercise_slug);
  const { data: history } = slugs.length
    ? await supabase.from("set_logs")
        .select("session_id, exercise_slug, weight_kg, reps, workout_sessions!inner(ended_at)")
        .eq("user_id", userId).in("exercise_slug", slugs).neq("session_id", sessionId)
        .not("workout_sessions.ended_at", "is", null).order("created_at", { ascending: false }).limit(300)
    : { data: [] };
  const lastBy = new Map<string, string>();
  for (const slug of slugs) {
    const rows = (history ?? []).filter((h) => h.exercise_slug === slug);
    if (!rows.length) continue;
    const sid = rows[0].session_id;
    lastBy.set(slug, rows.filter((r) => r.session_id === sid).reverse().map((r) => `${r.weight_kg ? `${Number(r.weight_kg)} kg × ` : ""}${r.reps ?? "–"}`).join(" · "));
  }

  const list: ActiveExercise[] = exercises.map((e) => ({
    slug: e.exercise_slug, name: e.exercises.name_es, timed: e.exercises.timed, sets: e.sets, rep_min: e.rep_min, rep_max: e.rep_max,
    duration_seconds: e.duration_seconds, rest_seconds: e.rest_seconds, target_rir: e.target_rir,
    load_kg: e.load_kg === null ? null : Number(e.load_kg), load_guidance: e.load_guidance, last: lastBy.get(e.exercise_slug) ?? null,
    primary: e.exercises.primary_muscles, secondary: e.exercises.secondary_muscles, cues: e.exercises.cues, errors: e.exercises.common_errors,
  }));
  const sets: LoggedSet[] = (logged ?? []).map((s) => ({ ...s, weight_kg: s.weight_kg === null ? null : Number(s.weight_kg) }));

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header>
        <p className="text-sm text-mute">Sesión en curso · empezaste a las {new Date(session.started_at).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}</p>
        <h1 className="display mt-1 text-4xl font-extrabold">{day?.name ?? "Entrenamiento libre"}</h1>
      </header>
      <Notice tone="warn">Detente si notas dolor agudo, mareo, dolor en el pecho o falta de aire inusual.</Notice>
      <ActiveWorkout sessionId={sessionId} exercises={list} initialSets={sets} />
    </div>
  );
}
