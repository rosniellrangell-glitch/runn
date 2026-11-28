"use client";
import { useState, useTransition } from "react";
import { regenerateMealPlan, swapMeal, toggleMealCompleted } from "@/app/(app)/plan/actions";
import { Button, cx, Notice } from "./ui";

export function MealCheck({ id, done, label }: { id: string; done: boolean; label: string }) {
  const [pending, start] = useTransition();
  const [optimistic, setOptimistic] = useState(done);
  return (
    <button
      type="button"
      aria-pressed={optimistic}
      aria-label={optimistic ? `Desmarcar ${label}` : `Marcar ${label} como comida`}
      disabled={pending}
      onClick={() => start(async () => { setOptimistic(!optimistic); try { await toggleMealCompleted(id, !optimistic); } catch { setOptimistic(optimistic); } })}
      className={cx("grid size-11 shrink-0 place-items-center rounded-full border-2 transition-colors", optimistic ? "border-accent bg-accent text-on-accent" : "border-line text-transparent hover:border-mute")}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden><path d="M5 12l5 5 9-10" /></svg>
    </button>
  );
}

export function SwapButton({ id, index, name }: { id: string; index: number; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <Button variant="ghost" disabled={pending} onClick={() => start(async () => { try { await swapMeal(id, index); } catch (e) { setError((e as Error).message); } })}>
        {pending ? "Cambiando…" : `Cambiar por ${name.toLowerCase()}`}
      </Button>
      {error && <p className="mt-2 text-xs text-danger" role="alert">{error}</p>}
    </div>
  );
}

export function RegenerateButton() {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!confirm) return <Button variant="ghost" onClick={() => setConfirm(true)}>Renovar menú</Button>;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line p-4">
      <p className="text-sm">Se creará un menú nuevo para esta semana. Las comidas marcadas en el menú actual quedarán en tu historial.</p>
      <div className="flex gap-2">
        <Button disabled={pending} onClick={() => start(async () => { const r = await regenerateMealPlan(); if (r?.error) setError(r.error); else setConfirm(false); })}>
          {pending ? "Generando…" : "Generar menú nuevo"}
        </Button>
        <Button variant="quiet" onClick={() => setConfirm(false)}>Cancelar</Button>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
