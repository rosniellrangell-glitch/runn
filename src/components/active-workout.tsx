"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { discardSession, finishSession, logSet, removeSet, sendFeedback } from "@/app/(app)/entreno/actions";
import { Button, Card, cx, Notice } from "./ui";
import { ExerciseGuide } from "./exercise-guide";

export type ActiveExercise = {
  slug: string; name: string; timed: boolean; sets: number; rep_min: number; rep_max: number; duration_seconds: number | null;
  rest_seconds: number; target_rir: number; load_kg: number | null; load_guidance: string; last: string | null;
  primary: string[]; secondary: string[]; cues: string[]; errors: string[];
};
export type LoggedSet = { exercise_slug: string; set_number: number; weight_kg: number | null; reps: number | null; duration_seconds: number | null; rir: number | null };

const key = (slug: string, n: number) => `${slug}#${n}`;

function RestTimer({ endsAt, onDone }: { endsAt: number; onDone: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  useEffect(() => {
    if (left === 0) {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.([200, 100, 200]);
      onDone();
    }
  }, [left, onDone]);
  return (
    <div role="timer" aria-live="polite" className="fixed inset-x-0 bottom-16 z-30 mx-auto flex max-w-lg items-center justify-between gap-4 rounded-t-3xl border border-b-0 border-line bg-raised px-6 py-4 lg:bottom-6 lg:rounded-3xl lg:border-b">
      <div>
        <p className="text-xs text-mute">Descanso</p>
        <p className="display num text-4xl font-extrabold text-accent-ink">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>
      </div>
      <Button variant="ghost" onClick={onDone}>Saltar</Button>
    </div>
  );
}

function SetRow({ ex, n, saved, onSaved, onRemoved, sessionId }: {
  ex: ActiveExercise; n: number; saved?: LoggedSet; sessionId: string;
  onSaved: (s: LoggedSet) => void; onRemoved: () => void;
}) {
  const [weight, setWeight] = useState(saved?.weight_kg?.toString() ?? (ex.load_kg ? String(ex.load_kg) : ""));
  const [reps, setReps] = useState(saved?.reps?.toString() ?? saved?.duration_seconds?.toString() ?? "");
  const [rir, setRir] = useState(saved?.rir?.toString() ?? String(ex.target_rir));
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const done = !!saved;

  const save = () =>
    start(async () => {
      setError(null);
      const value = reps === "" ? null : Number(reps);
      if (value === null || !Number.isFinite(value)) return setError(ex.timed ? "Indica los segundos." : "Indica las repeticiones.");
      const s: LoggedSet = {
        exercise_slug: ex.slug, set_number: n,
        weight_kg: ex.timed || weight === "" ? null : Number(weight),
        reps: ex.timed ? null : value, duration_seconds: ex.timed ? value : null,
        rir: ex.timed ? null : Number(rir),
      };
      try {
        await logSet({ session_id: sessionId, ...s });
        onSaved(s);
      } catch (e) {
        setError((e as Error).message);
      }
    });

  const input = "h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-1 text-center text-base text-chalk num focus:border-accent focus:outline-none";
  return (
    <li className={cx("grid grid-cols-[1.25rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-1.5 rounded-2xl p-1.5 sm:gap-2 sm:p-2", done && "bg-accent/10")}>
      <span className="text-center text-sm text-mute">{n}</span>
      {ex.timed ? <span className="text-center text-xs text-faint">—</span> : (
        <input aria-label={`Peso serie ${n} (kg)`} inputMode="decimal" type="number" step="0.5" min="0" placeholder="–" value={weight} onChange={(e) => setWeight(e.target.value)} className={input} />
      )}
      <input aria-label={ex.timed ? `Segundos serie ${n}` : `Repeticiones serie ${n}`} inputMode="numeric" type="number" min="0" placeholder="–" value={reps} onChange={(e) => setReps(e.target.value)} className={input} />
      {ex.timed ? <span /> : (
        <select aria-label={`Repeticiones en reserva serie ${n}`} value={rir} onChange={(e) => setRir(e.target.value)} className={input}>
          {[0, 1, 2, 3, 4, 5].map((r) => <option key={r} value={r}>{r}{r === 5 ? "+" : ""}</option>)}
        </select>
      )}
      <div className="flex items-center">
        <button type="button" onClick={save} disabled={pending} aria-label={done ? `Actualizar serie ${n}` : `Guardar serie ${n}`}
          className={cx("grid size-11 place-items-center rounded-full border-2", done ? "border-accent bg-accent text-on-accent" : "border-line text-mute hover:border-mute")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden><path d="M5 12l5 5 9-10" /></svg>
        </button>
        {done && (
          <button type="button" aria-label={`Borrar serie ${n}`} className="grid h-11 w-7 place-items-center text-faint hover:text-danger"
            onClick={() => start(async () => { await removeSet(sessionId, ex.slug, n); onRemoved(); })}>×</button>
        )}
      </div>
      {error && <p className="col-span-5 text-xs text-danger" role="alert">{error}</p>}
    </li>
  );
}

function Feedback({ slug }: { slug: string }) {
  const [sent, setSent] = useState<string | null>(null);
  const [, start] = useTransition();
  const opts = [["too_easy", "Demasiado fácil"], ["too_hard", "Demasiado difícil"], ["uncomfortable", "Incómodo"]] as const;
  if (sent) return <p className="text-xs text-mute">Anotado: {opts.find((o) => o[0] === sent)?.[1].toLowerCase()}. Lo tendremos en cuenta al ajustar.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {opts.map(([k, l]) => (
        <button key={k} type="button" className="h-9 rounded-full border border-line px-3 text-xs text-mute hover:border-mute hover:text-chalk"
          onClick={() => start(async () => { await sendFeedback(slug, k); setSent(k); })}>{l}</button>
      ))}
    </div>
  );
}

export function ActiveWorkout({ sessionId, exercises, initialSets }: { sessionId: string; exercises: ActiveExercise[]; initialSets: LoggedSet[] }) {
  const [sets, setSets] = useState(() => new Map(initialSets.map((s) => [key(s.exercise_slug, s.set_number), s])));
  const [extra, setExtra] = useState<Record<string, number>>({});
  const [restEnd, setRestEnd] = useState<number | null>(null);
  const [rpe, setRpe] = useState<number | null>(null);
  const [recovery, setRecovery] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const finishRef = useRef<HTMLDivElement>(null);
  const total = exercises.reduce((a, e) => a + e.sets, 0);
  const doneCount = sets.size;

  return (
    <>
      <p className="text-sm text-mute"><span className="num font-semibold text-chalk">{doneCount}</span> de {total} series registradas</p>
      <ol className="flex flex-col gap-4">
        {exercises.map((ex, i) => {
          const count = Math.max(ex.sets + (extra[ex.slug] ?? 0), ...[...sets.values()].filter((s) => s.exercise_slug === ex.slug).map((s) => s.set_number));
          return (
            <li key={ex.slug}>
              <Card as="article">
                <p className="text-xs text-faint">Ejercicio {i + 1} de {exercises.length}</p>
                <h2 className="mt-0.5 text-lg font-semibold">{ex.name}</h2>
                <p className="num mt-1 text-sm text-mute">
                  {ex.timed ? `${ex.sets} × ${ex.duration_seconds ?? 30} s` : `${ex.sets} × ${ex.rep_min}–${ex.rep_max} reps · RIR ${ex.target_rir}`} · descanso {ex.rest_seconds} s
                </p>
                {ex.load_kg !== null && <p className="mt-1 text-sm">Carga de trabajo: <span className="num font-semibold">{ex.load_kg} kg</span></p>}
                {ex.last && <p className="mt-1 text-xs text-faint">Última vez: {ex.last}</p>}
                <ExerciseGuide primary={ex.primary} secondary={ex.secondary} cues={ex.cues} errors={ex.errors} open={!ex.last} />
                {!ex.last && ex.load_kg === null && <p className="mt-3 text-xs leading-relaxed text-mute">{ex.load_guidance}</p>}
                <div aria-hidden className="mt-4 grid grid-cols-[1.25rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.75rem] gap-1.5 px-1.5 text-center text-[11px] text-faint sm:gap-2 sm:px-2">
                  <span>#</span><span>{ex.timed ? "" : "kg"}</span><span>{ex.timed ? "seg" : "reps"}</span><span>{ex.timed ? "" : "RIR"}</span><span />
                </div>
                <ul className="mt-1 flex flex-col gap-1.5">
                  {Array.from({ length: count }, (_, k) => k + 1).map((n) => (
                    <SetRow key={n} ex={ex} n={n} sessionId={sessionId} saved={sets.get(key(ex.slug, n))}
                      onSaved={(s) => { setSets((m) => new Map(m).set(key(ex.slug, n), s)); setRestEnd(Date.now() + ex.rest_seconds * 1000); }}
                      onRemoved={() => setSets((m) => { const c = new Map(m); c.delete(key(ex.slug, n)); return c; })} />
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <button type="button" className="text-sm text-mute hover:text-chalk" onClick={() => setExtra((x) => ({ ...x, [ex.slug]: (x[ex.slug] ?? 0) + 1 }))}>+ Añadir serie</button>
                  <Feedback slug={ex.slug} />
                </div>
              </Card>
            </li>
          );
        })}
      </ol>

      <div ref={finishRef}>
        <Card>
          <h2 className="font-semibold">Terminar sesión</h2>
          <fieldset className="mt-4">
            <legend className="text-sm text-mute">¿Qué tan exigente fue? (1 muy suave · 10 máximo)</legend>
            <div className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-10">
              {Array.from({ length: 10 }, (_, k) => k + 1).map((n) => (
                <button key={n} type="button" aria-pressed={rpe === n} onClick={() => setRpe(n)}
                  className={cx("num h-11 rounded-xl border text-sm", rpe === n ? "border-accent bg-accent font-semibold text-on-accent" : "border-line")}>{n}</button>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-5">
            <legend className="text-sm text-mute">¿Cómo llegaste de recuperado? (1 muy cansado · 5 muy bien)</legend>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" aria-pressed={recovery === n} onClick={() => setRecovery(n)}
                  className={cx("num h-11 rounded-xl border text-sm", recovery === n ? "border-accent bg-accent font-semibold text-on-accent" : "border-line")}>{n}</button>
              ))}
            </div>
          </fieldset>
          <label className="mt-5 flex flex-col gap-1.5 text-sm text-mute">Notas (opcional)
            <textarea value={notes} maxLength={1000} rows={2} onChange={(e) => setNotes(e.target.value)} className="rounded-xl border border-line bg-raised px-4 py-3 text-chalk focus:border-accent focus:outline-none" />
          </label>
          {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
          <div className="mt-5 flex flex-wrap gap-3">
            <Button size="lg" disabled={pending} onClick={() => {
              if (!rpe || !recovery) return setError("Indica el esfuerzo y la recuperación para terminar.");
              if (doneCount === 0) return setError("Registra al menos una serie, o descarta la sesión.");
              start(async () => {
                try { await finishSession(sessionId, { session_rpe: rpe, recovery, notes: notes.trim() || null }); location.reload(); }
                catch (e) { setError((e as Error).message); }
              });
            }}>{pending ? "Guardando…" : "Terminar sesión"}</Button>
            <Button variant="quiet" disabled={pending} onClick={() => { if (confirm("¿Descartar esta sesión y sus series?")) start(() => discardSession(sessionId)); }}>Descartar</Button>
          </div>
        </Card>
      </div>
      {restEnd && <RestTimer endsAt={restEnd} onDone={() => setRestEnd(null)} />}
    </>
  );
}
