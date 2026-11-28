import type { Metadata } from "next";
import Link from "next/link";
import { getUserBundle } from "@/lib/dal";
import { getActiveProgram, SPLIT_LABEL, todayIndex } from "@/lib/services/queries";
import { Card, EmptyState, cx } from "@/components/ui";
import { es } from "@/lib/i18n/es";

export const metadata: Metadata = { title: "Entrenamiento" };

export default async function TrainingPage() {
  const { user, goal, profile } = await getUserBundle();
  const program = await getActiveProgram(user.supabase, user.id);
  const today = todayIndex(profile.timezone);
  if (!program) return <EmptyState title="Sin rutina activa">Completa tu perfil para generar una rutina.</EmptyState>;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="display text-3xl font-bold sm:text-4xl">Entrenamiento</h1>
        <p className="mt-2 text-mute">{SPLIT_LABEL[program.program.split] ?? program.program.split}{goal && ` · ${es.experience[goal.experience]} · ${goal.session_minutes} min`}</p>
      </header>

      {/* Calendario semanal */}
      <ol className="grid grid-cols-7 gap-1.5" aria-label="Calendario semanal">
        {es.weekdayShort.map((d, i) => {
          const day = program.days.find((x) => x.weekday === i);
          return (
            <li key={i} className={cx("flex flex-col items-center gap-1 rounded-2xl py-3 text-xs", day ? "bg-surface" : "text-faint", i === today && "ring-2 ring-accent")}>
              <span className="font-semibold">{d}</span>
              <span className={cx("size-2 rounded-full", day ? (day.name === "Recuperación activa" ? "bg-mute" : "bg-accent") : "bg-transparent")} aria-hidden />
              <span className="sr-only">{day ? day.name : "Descanso"}</span>
            </li>
          );
        })}
      </ol>

      <ul className="grid gap-4 md:grid-cols-2">
        {program.days.map((d) => (
          <li key={d.id}>
            <Link href={`/entreno/${d.id}`} className="block h-full rounded-[var(--radius-card)] bg-surface p-5 transition-colors hover:bg-raised sm:p-6">
              <p className="text-sm text-mute">{es.weekday[d.weekday]}{d.weekday === today && " · hoy"}</p>
              <p className="display mt-1 text-2xl font-extrabold">{d.name}</p>
              <ul className="mt-4 space-y-1.5 text-sm text-mute">
                {d.program_exercises.map((p) => (
                  <li key={p.id} className="flex justify-between gap-3">
                    <span className="truncate">{p.exercises.name_es}</span>
                    <span className="num shrink-0">{p.duration_seconds ? (p.duration_seconds >= 120 ? `${Math.round(p.duration_seconds / 60)} min` : `${p.sets}×${p.duration_seconds} s`) : `${p.sets}×${p.rep_min}–${p.rep_max}`}</span>
                  </li>
                ))}
              </ul>
            </Link>
          </li>
        ))}
      </ul>
      <Card><p className="text-sm text-mute">Detén cualquier ejercicio que te produzca dolor agudo, mareo o falta de aire inusual. El dolor no es una señal de progreso.</p></Card>
    </div>
  );
}
