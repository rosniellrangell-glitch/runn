"use client";
import { useActionState } from "react";
import { logWeight } from "./actions";
import { inputClass, Notice } from "@/components/ui";
import { Submit } from "@/components/submit";

export function WeightForm({ today }: { today: string }) {
  const [state, action] = useActionState(logWeight, undefined);
  return (
    <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <label className="flex flex-1 flex-col gap-1.5 text-sm">Peso (kg)
        <input name="weight_kg" type="number" step="0.1" inputMode="decimal" required className={inputClass} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">Fecha
        <input name="measured_on" type="date" defaultValue={today} max={today} required className={inputClass} />
      </label>
      <Submit pending="Guardando…" className="sm:w-auto">Guardar</Submit>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
    </form>
  );
}
