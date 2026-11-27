"use client";
import { useActionState, useTransition, useState } from "react";
import { deleteWeight, logMeasurements, runWeeklyReview } from "./actions";
import { Button, inputClass, Notice } from "@/components/ui";
import { Submit } from "@/components/submit";

export function MeasurementsForm({ today }: { today: string }) {
  const [state, action] = useActionState(logMeasurements, undefined);
  const fields = [["waist_cm", "Cintura"], ["hip_cm", "Cadera"], ["chest_cm", "Pecho"], ["arm_cm", "Brazo"], ["thigh_cm", "Muslo"]] as const;
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {fields.map(([n, l]) => (
          <label key={n} className="flex flex-col gap-1.5 text-sm">{l} (cm)
            <input name={n} type="number" step="0.1" inputMode="decimal" className={inputClass} />
          </label>
        ))}
        <label className="flex flex-col gap-1.5 text-sm">Fecha
          <input name="measured_on" type="date" defaultValue={today} max={today} required className={inputClass} />
        </label>
      </div>
      <Submit pending="Guardando…" className="self-start">Guardar medidas</Submit>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.ok && <Notice>Medidas guardadas.</Notice>}
    </form>
  );
}

export function DeleteWeight({ date }: { date: string }) {
  const [pending, start] = useTransition();
  return <button type="button" disabled={pending} aria-label={`Borrar registro del ${date}`} onClick={() => start(() => deleteWeight(date))} className="grid size-10 place-items-center rounded-full text-faint hover:text-danger">×</button>;
}

export function ReviewButton({ label }: { label: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <Button className="self-start" disabled={pending} onClick={() => start(async () => { const r = await runWeeklyReview(); if (r?.error) setError(r.error); })}>
        {pending ? "Calculando…" : label}
      </Button>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
