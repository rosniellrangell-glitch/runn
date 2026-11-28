"use client";

import { useState } from "react";
import { inputClass } from "./ui";

type Photo = { id: string; url: string; label: string };

/** Comparador con control deslizante. Funciona con teclado (flechas) mediante el input range. */
export function PhotoCompare({ photos }: { photos: Photo[] }) {
  const [a, setA] = useState(photos[photos.length - 1]?.id);
  const [b, setB] = useState(photos[0]?.id);
  const [pos, setPos] = useState(50);
  const before = photos.find((p) => p.id === a);
  const after = photos.find((p) => p.id === b);
  if (!before || !after) return null;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">Antes
          <select value={a} onChange={(e) => setA(e.target.value)} className={inputClass}>{photos.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">Después
          <select value={b} onChange={(e) => setB(e.target.value)} className={inputClass}>{photos.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
        </label>
      </div>
      <div className="relative mx-auto aspect-[3/4] w-full max-w-md select-none overflow-hidden rounded-[var(--radius-card)] bg-raised">
        {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada temporal, no apta para optimización */}
        <img src={after.url} alt={`Después: ${after.label}`} className="absolute inset-0 size-full object-cover" draggable={false} />
        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={before.url} alt={`Antes: ${before.label}`} className="absolute inset-0 size-full object-cover" draggable={false} />
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-accent" style={{ left: `${pos}%` }} aria-hidden />
        <span className="absolute left-3 top-3 rounded-full bg-bg/80 px-3 py-1 text-xs">Antes</span>
        <span className="absolute right-3 top-3 rounded-full bg-bg/80 px-3 py-1 text-xs">Después</span>
      </div>
      <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Deslizar para comparar" className="mx-auto w-full max-w-md accent-[var(--accent)]" />
    </div>
  );
}
