"use client";

import { useState, useTransition } from "react";
import { completeOnboarding } from "./actions";
import { Button, Field, inputClass, Notice, cx } from "@/components/ui";
import { es } from "@/lib/i18n/es";
import { OPTIONS, type OnboardingInput } from "@/lib/validation/onboarding";

type Food = { id: string; name_es: string; category: string };
const STEPS = ["Sobre ti", "Objetivo", "Entrenamiento", "Alimentación", "Salud", "Resumen"] as const;

const initial: OnboardingInput = {
  unit_system: "metric", weight_kg: 70, height_cm: 170, sex: null, country: null,
  goal: "recomposition", target_weight_kg: null, expectations: null,
  experience: "beginner", training_days: [0, 2, 4], session_minutes: 60, location: "gym", equipment: [], limitations: [], daily_activity: "light",
  style: "balanced", meals_per_day: 4, allergies: [], lactose_intolerant: false, excluded_foods: [], favorite_foods: [], budget: "medium",
  health_consent: false, pregnant_or_lactating: false, conditions: [], injury_notes: null,
};

const LB = 0.45359237;
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cx("min-h-11 rounded-full border px-4 text-sm transition-colors", on ? "border-lime bg-lime text-on-lime font-semibold" : "border-line text-chalk hover:border-mute")}>
      {children}
    </button>
  );
}

function Choice<T extends string>({ value, options, onChange, labels, name }: { value: T; options: readonly T[]; onChange: (v: T) => void; labels: Record<T, string>; name: string }) {
  return (
    <div role="radiogroup" aria-label={name} className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(o)}
          className={cx("min-h-14 rounded-2xl border px-4 py-3 text-left text-sm transition-colors", value === o ? "border-lime bg-lime/10 text-chalk" : "border-line text-mute hover:border-mute")}>
          {labels[o]}
        </button>
      ))}
    </div>
  );
}

export function Wizard({ name, foods, initial: start0, editing = false }: { name: string; foods: Food[]; initial?: Partial<OnboardingInput>; editing?: boolean }) {
  const [step, setStep] = useState(0);
  const [v, setV] = useState<OnboardingInput>({ ...initial, ...start0 });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof OnboardingInput>(k: K, val: OnboardingInput[K]) => setV((p) => ({ ...p, [k]: val }));
  const imperial = v.unit_system === "imperial";

  const stepError = (): string | null => {
    if (step === 0 && (v.weight_kg < 30 || v.weight_kg > 300 || v.height_cm < 120 || v.height_cm > 230)) return "Revisa tu peso y tu altura.";
    if (step === 2 && v.training_days.length === 0) return "Elige al menos un día para entrenar.";
    return null;
  };
  const next = () => {
    const e = stepError();
    setError(e);
    if (!e) setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };
  const submit = () =>
    start(async () => {
      setError(null);
      const res = await completeOnboarding(v);
      if (res?.error) setError(res.error);
    });

  const ft = Math.floor(v.height_cm / 30.48);
  const inch = Math.round((v.height_cm - ft * 30.48) / 2.54);

  return (
    <div className="py-8">
      <p className="text-sm text-mute">Paso {step + 1} de {STEPS.length} · {STEPS[step]}</p>
      <div className="mt-3 grid grid-cols-6 gap-1.5" aria-hidden>
        {STEPS.map((s, i) => <span key={s} className={cx("h-1.5 rounded-full", i <= step ? "bg-lime" : "bg-raised")} />)}
      </div>

      <div className="mt-8 flex flex-col gap-7">
        {step === 0 && (
          <>
            <h1 className="display text-4xl font-black">{editing ? "Actualiza tus datos" : <>{name ? `Hola, ${name}.` : "Hola."} Empecemos por ti.</>}</h1>
            <Field label="Unidades">
              <div className="flex gap-2">
                <Chip on={!imperial} onClick={() => set("unit_system", "metric")}>kg · cm</Chip>
                <Chip on={imperial} onClick={() => set("unit_system", "imperial")}>lb · pies</Chip>
              </div>
            </Field>
            <Field label={`Peso actual (${imperial ? "lb" : "kg"})`} htmlFor="weight">
              <input id="weight" type="number" inputMode="decimal" step="0.1" className={inputClass}
                value={imperial ? Math.round((v.weight_kg / LB) * 10) / 10 : v.weight_kg}
                onChange={(e) => set("weight_kg", Math.round((imperial ? Number(e.target.value) * LB : Number(e.target.value)) * 10) / 10)} />
            </Field>
            {imperial ? (
              <Field label="Altura (pies y pulgadas)">
                <div className="flex gap-2">
                  <input aria-label="Pies" type="number" className={inputClass} value={ft} onChange={(e) => set("height_cm", Math.round((Number(e.target.value) * 30.48 + inch * 2.54) * 10) / 10)} />
                  <input aria-label="Pulgadas" type="number" className={inputClass} value={inch} onChange={(e) => set("height_cm", Math.round((ft * 30.48 + Number(e.target.value) * 2.54) * 10) / 10)} />
                </div>
              </Field>
            ) : (
              <Field label="Altura (cm)" htmlFor="height">
                <input id="height" type="number" inputMode="numeric" className={inputClass} value={v.height_cm} onChange={(e) => set("height_cm", Number(e.target.value))} />
              </Field>
            )}
            <Field label="Variable fisiológica para el cálculo (opcional)" hint="Mejora la precisión de la estimación de energía. Si prefieres no indicarla, usamos un valor intermedio con más margen de error.">
              <div className="flex flex-wrap gap-2">
                <Chip on={v.sex === "female"} onClick={() => set("sex", "female")}>Femenina</Chip>
                <Chip on={v.sex === "male"} onClick={() => set("sex", "male")}>Masculina</Chip>
                <Chip on={v.sex === null} onClick={() => set("sex", null)}>Prefiero no indicarla</Chip>
              </div>
            </Field>
            <Field label="País de residencia (código de 2 letras, opcional)" htmlFor="country" hint="Ejemplo: VE, MX, ES, US. Nos ayuda con unidades y moneda.">
              <input id="country" maxLength={2} className={cx(inputClass, "uppercase")} value={v.country ?? ""}
                onChange={(e) => { const c = e.target.value.toUpperCase().replace(/[^A-Z]/g, ""); set("country", c.length === 2 ? c : null); }} />
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <h1 className="display text-4xl font-black">¿Qué quieres conseguir?</h1>
            <Choice name="Objetivo" value={v.goal} options={["gain_muscle", "lose_fat", "recomposition", "endurance", "maintain"] as const} labels={es.goal} onChange={(g) => set("goal", g)} />
            <Field label={`Peso objetivo (${imperial ? "lb" : "kg"}, opcional)`} htmlFor="target" hint="Solo lo usamos para estimar plazos aproximados.">
              <input id="target" type="number" inputMode="decimal" className={inputClass}
                value={v.target_weight_kg === null ? "" : imperial ? Math.round(v.target_weight_kg / LB) : v.target_weight_kg}
                onChange={(e) => set("target_weight_kg", e.target.value === "" ? null : Math.round((imperial ? Number(e.target.value) * LB : Number(e.target.value)) * 10) / 10)} />
            </Field>
            <Field label="¿Qué esperas de RUNN? (opcional)" htmlFor="exp">
              <textarea id="exp" maxLength={500} rows={3} className={cx(inputClass, "h-auto py-3")} value={v.expectations ?? ""}
                placeholder="Por ejemplo: quiero sentirme con más energía y aprender a entrenar sin lesionarme."
                onChange={(e) => set("expectations", e.target.value || null)} />
            </Field>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="display text-4xl font-black">Tu entrenamiento</h1>
            <Field label="Experiencia">
              <Choice name="Experiencia" value={v.experience} options={["beginner", "intermediate", "advanced"] as const} labels={{
                beginner: "Principiante · menos de 6 meses entrenando con constancia",
                intermediate: "Intermedio · de 6 meses a 2 años",
                advanced: "Avanzado · más de 2 años con progresión estructurada",
              }} onChange={(x) => set("experience", x)} />
            </Field>
            <Field label="Días disponibles">
              <div className="flex flex-wrap gap-2">
                {es.weekday.map((d, i) => <Chip key={d} on={v.training_days.includes(i)} onClick={() => set("training_days", toggle(v.training_days, i).sort())}>{d}</Chip>)}
              </div>
            </Field>
            <Field label={`Duración de cada sesión: ${v.session_minutes} min`} htmlFor="mins">
              <input id="mins" type="range" min={20} max={120} step={5} value={v.session_minutes} onChange={(e) => set("session_minutes", Number(e.target.value))} className="accent-[var(--lime)]" />
            </Field>
            <Field label="¿Dónde entrenas?">
              <Choice name="Lugar" value={v.location} options={["gym", "home", "outdoor"] as const} labels={es.location} onChange={(x) => set("location", x)} />
            </Field>
            {v.location !== "gym" && (
              <Field label="Equipamiento disponible" hint="Siempre contamos con ejercicios de peso corporal.">
                <div className="flex flex-wrap gap-2">
                  {OPTIONS.EQUIPMENT.map((eq) => <Chip key={eq} on={v.equipment.includes(eq)} onClick={() => set("equipment", toggle(v.equipment, eq))}>{es.equipment[eq]}</Chip>)}
                </div>
              </Field>
            )}
            <Field label="Zonas que debemos cuidar (opcional)" hint="Evitaremos ejercicios que las carguen. Si tienes una lesión, consulta a un profesional antes de empezar.">
              <div className="flex flex-wrap gap-2">
                {OPTIONS.LIMITATIONS.map((l) => <Chip key={l} on={v.limitations.includes(l)} onClick={() => set("limitations", toggle(v.limitations, l))}>{es.limitation[l]}</Chip>)}
              </div>
            </Field>
            <Field label="Actividad diaria fuera del entrenamiento">
              <Choice name="Actividad" value={v.daily_activity} options={["sedentary", "light", "moderate", "high"] as const} labels={es.activity} onChange={(x) => set("daily_activity", x)} />
            </Field>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="display text-4xl font-black">Tu alimentación</h1>
            <Field label="Estilo">
              <Choice name="Estilo" value={v.style} options={["balanced", "budget", "high_protein", "traditional", "vegetarian", "lactose_free"] as const} labels={es.style} onChange={(x) => set("style", x)} />
            </Field>
            <Field label="Comidas al día">
              <div className="flex gap-2">
                {([3, 4, 5] as const).map((n) => <Chip key={n} on={v.meals_per_day === n} onClick={() => set("meals_per_day", n)}>{n}</Chip>)}
              </div>
            </Field>
            <Field label="Alergias" hint="Nunca incluiremos alimentos con estos alérgenos en tu plan. Revisa siempre las etiquetas de los productos.">
              <div className="flex flex-wrap gap-2">
                {OPTIONS.ALLERGENS.map((a) => <Chip key={a} on={v.allergies.includes(a)} onClick={() => set("allergies", toggle(v.allergies, a))}>{es.allergen[a]}</Chip>)}
              </div>
            </Field>
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" className="size-5 accent-[var(--lime)]" checked={v.lactose_intolerant} onChange={(e) => set("lactose_intolerant", e.target.checked)} />
              Tengo intolerancia a la lactosa
            </label>
            <Field label="Presupuesto para la comida">
              <div className="flex gap-2">
                {(["low", "medium", "high"] as const).map((b) => <Chip key={b} on={v.budget === b} onClick={() => set("budget", b)}>{es.budget[b]}</Chip>)}
              </div>
            </Field>
            <Field label="Alimentos que no comes" hint="Toca para excluirlos.">
              <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto pr-1">
                {foods.map((f) => <Chip key={f.id} on={v.excluded_foods.includes(f.id)} onClick={() => { set("excluded_foods", toggle(v.excluded_foods, f.id)); set("favorite_foods", v.favorite_foods.filter((x) => x !== f.id)); }}>{f.name_es}</Chip>)}
              </div>
            </Field>
            <Field label="Tus favoritos (opcional)" hint="Aparecerán con más frecuencia.">
              <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto pr-1">
                {foods.filter((f) => !v.excluded_foods.includes(f.id)).map((f) => <Chip key={f.id} on={v.favorite_foods.includes(f.id)} onClick={() => set("favorite_foods", toggle(v.favorite_foods, f.id))}>{f.name_es}</Chip>)}
              </div>
            </Field>
          </>
        )}

        {step === 4 && (
          <>
            <h1 className="display text-4xl font-black">Tu salud, solo si quieres</h1>
            <p className="text-mute">
              Algunas situaciones cambian lo que es seguro recomendar. Si nos las indicas, ajustaremos el plan (por ejemplo, sin déficit calórico) y te
              sugeriremos consultar a un profesional. Estos datos son privados y puedes borrarlos cuando quieras.
            </p>
            <label className="flex items-start gap-3 rounded-2xl border border-line p-4 text-sm">
              <input type="checkbox" className="mt-0.5 size-5 accent-[var(--lime)]" checked={v.health_consent} onChange={(e) => set("health_consent", e.target.checked)} />
              <span>Doy mi consentimiento explícito para que RUNN guarde y use estos datos de salud únicamente para adaptar mi plan.</span>
            </label>
            {v.health_consent && (
              <>
                <label className="flex items-center gap-3 text-sm">
                  <input type="checkbox" className="size-5 accent-[var(--lime)]" checked={v.pregnant_or_lactating} onChange={(e) => set("pregnant_or_lactating", e.target.checked)} />
                  Estoy embarazada o en periodo de lactancia
                </label>
                <Field label="Condiciones relevantes">
                  <div className="flex flex-wrap gap-2">
                    {OPTIONS.CONDITIONS.map((c) => <Chip key={c} on={v.conditions.includes(c)} onClick={() => set("conditions", toggle(v.conditions, c))}>{es.condition[c]}</Chip>)}
                  </div>
                </Field>
                <Field label="Lesiones o molestias (opcional)" htmlFor="inj">
                  <textarea id="inj" rows={3} maxLength={500} className={cx(inputClass, "h-auto py-3")} value={v.injury_notes ?? ""} onChange={(e) => set("injury_notes", e.target.value || null)} />
                </Field>
              </>
            )}
            <Notice>RUNN ofrece orientación general y no sustituye a tu médico ni a tu nutricionista.</Notice>
          </>
        )}

        {step === 5 && (
          <>
            <h1 className="display text-4xl font-black">Todo listo</h1>
            <dl className="grid gap-4 rounded-[var(--radius-card)] bg-surface p-6 text-sm sm:grid-cols-2">
              {([
                ["Objetivo", es.goal[v.goal]],
                ["Nivel", es.experience[v.experience]],
                ["Días", v.training_days.map((d) => es.weekday[d]).join(", ")],
                ["Sesión", `${v.session_minutes} min · ${es.location[v.location]}`],
                ["Alimentación", `${es.style[v.style]} · ${v.meals_per_day} comidas`],
                ["Alergias", v.allergies.length ? v.allergies.map((a) => es.allergen[a]).join(", ") : "Ninguna indicada"],
              ] as const).map(([k, val]) => (
                <div key={k}><dt className="text-faint">{k}</dt><dd className="mt-0.5 font-medium">{val}</dd></div>
              ))}
            </dl>
            <p className="text-sm text-mute">
              {editing
                ? "Al guardar regeneraremos tu rutina y tu menú de esta semana con los nuevos datos. Tus registros, tu historial y las cargas de los ejercicios que se mantengan se conservan."
                : "Generaremos tu rutina y tu menú de 7 días. Podrás cambiar cualquier dato después desde tu perfil."}
            </p>
          </>
        )}

        {error && <Notice tone="error">{error}</Notice>}

        <div className="flex items-center justify-between gap-3 pt-2">
          <Button type="button" variant="quiet" onClick={() => { setError(null); setStep((s) => Math.max(0, s - 1)); }} disabled={step === 0 || pending}>Atrás</Button>
          {step < STEPS.length - 1 ? (
            <Button type="button" size="lg" onClick={next}>Continuar</Button>
          ) : (
            <Button type="button" size="lg" onClick={submit} disabled={pending} aria-busy={pending}>{pending ? "Generando tu plan…" : editing ? "Guardar y regenerar" : "Generar mi plan"}</Button>
          )}
        </div>
      </div>
    </div>
  );
}
