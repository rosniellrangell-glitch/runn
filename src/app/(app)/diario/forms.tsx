"use client";
import { useActionState, useTransition } from "react";
import { addCatalogFood, addCustomFood, addWater, deleteFoodLog, setSleep } from "./actions";
import { Button, inputClass, Notice } from "@/components/ui";
import { Submit } from "@/components/submit";

export function CatalogFoodForm({ date, foods }: { date: string; foods: { id: string; name_es: string }[] }) {
  const [state, action] = useActionState(addCatalogFood, undefined);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_8rem_auto] sm:items-end">
      <input type="hidden" name="log_date" value={date} />
      <label className="flex flex-col gap-1.5 text-sm">Alimento
        <select name="food_id" required className={inputClass} defaultValue="">
          <option value="" disabled>Elige…</option>
          {foods.map((f) => <option key={f.id} value={f.id}>{f.name_es}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">Gramos
        <input name="grams" type="number" inputMode="numeric" min={1} max={3000} required className={inputClass} />
      </label>
      <Submit pending="Añadiendo…" className="sm:w-auto">Añadir</Submit>
      {state?.error && <div className="sm:col-span-3"><Notice tone="error">{state.error}</Notice></div>}
    </form>
  );
}

export function CustomFoodForm({ date }: { date: string }) {
  const [state, action] = useActionState(addCustomFood, undefined);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_7rem_7rem_auto] sm:items-end">
      <input type="hidden" name="log_date" value={date} />
      <label className="flex flex-col gap-1.5 text-sm">Descripción
        <input name="label" maxLength={120} required placeholder="Ej.: empanada de queso" className={inputClass} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">kcal
        <input name="kcal" type="number" min={0} max={5000} required className={inputClass} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">Proteína (g)
        <input name="protein_g" type="number" min={0} max={500} defaultValue={0} className={inputClass} />
      </label>
      <Submit pending="Añadiendo…" className="sm:w-auto">Añadir</Submit>
      {state?.error && <div className="sm:col-span-4"><Notice tone="error">{state.error}</Notice></div>}
    </form>
  );
}

export function DeleteLog({ id, label }: { id: string; label: string }) {
  const [pending, start] = useTransition();
  return <button type="button" disabled={pending} aria-label={`Borrar ${label}`} onClick={() => start(() => deleteFoodLog(id))} className="grid size-10 place-items-center rounded-full text-faint hover:text-danger">×</button>;
}

export function WaterButtons({ date }: { date: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap gap-2">
      {[250, 500].map((ml) => <Button key={ml} variant="ghost" disabled={pending} onClick={() => start(() => addWater(date, ml))}>+ {ml} ml</Button>)}
      <Button variant="quiet" disabled={pending} onClick={() => start(() => addWater(date, -250))}>− 250 ml</Button>
    </div>
  );
}

export function SleepForm({ date, value }: { date: string; value: number | null }) {
  const [state, action] = useActionState(setSleep, undefined);
  return (
    <form action={action} className="flex items-end gap-3">
      <input type="hidden" name="log_date" value={date} />
      <label className="flex flex-col gap-1.5 text-sm">Horas de sueño
        <input name="sleep_hours" type="number" step="0.5" min={0} max={24} defaultValue={value ?? ""} required className={`${inputClass} w-32`} />
      </label>
      <Submit pending="…" className="w-auto">Guardar</Submit>
      {state?.error && <p className="text-xs text-danger">{state.error}</p>}
    </form>
  );
}
