/** Ficha breve de un ejercicio: qué trabaja, cómo se hace y qué evitar. */
export function ExerciseGuide({ primary, secondary = [], cues, errors, open = false }: {
  primary: string[]; secondary?: string[]; cues: string[]; errors: string[]; open?: boolean;
}) {
  return (
    <details open={open} className="group mt-3 rounded-2xl bg-raised/60 px-4 py-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-accent-ink">
        Cómo se hace
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="transition-transform group-open:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
      </summary>
      <div className="mt-3 flex flex-col gap-3 text-sm">
        <p className="text-mute">
          <span className="text-chalk">Trabaja:</span> {primary.join(", ")}{secondary.length > 0 && <> · <span className="text-faint">también {secondary.join(", ")}</span></>}
        </p>
        <ol className="flex flex-col gap-2">
          {cues.map((c, i) => (
            <li key={c} className="flex gap-3">
              <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-on-accent">{i + 1}</span>
              <span className="leading-relaxed text-chalk/90">{c}</span>
            </li>
          ))}
        </ol>
        {errors.length > 0 && (
          <div>
            <p className="text-amber">Evita</p>
            <ul className="mt-1 flex flex-col gap-1 text-mute">{errors.map((e) => <li key={e}>• {e}</li>)}</ul>
          </div>
        )}
      </div>
    </details>
  );
}
