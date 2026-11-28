/** Gráfica de peso con los datos reales registrados (sin interpolar valores inexistentes). */
export function WeightChart({ points }: { points: { date: string; weight_kg: number }[] }) {
  if (points.length < 2) return null;
  const data = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const W = 640, H = 200, P = 28;
  const t = data.map((d) => new Date(d.date + "T12:00:00Z").getTime());
  const w = data.map((d) => d.weight_kg);
  const [t0, t1] = [Math.min(...t), Math.max(...t)];
  const lo = Math.floor(Math.min(...w) - 0.5), hi = Math.ceil(Math.max(...w) + 0.5);
  const x = (v: number) => P + ((v - t0) / Math.max(1, t1 - t0)) * (W - 2 * P);
  const y = (v: number) => H - P - ((v - lo) / Math.max(0.1, hi - lo)) * (H - 2 * P);
  const path = data.map((d, i) => `${i ? "L" : "M"}${x(t[i]).toFixed(1)},${y(d.weight_kg).toFixed(1)}`).join(" ");
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Evolución del peso: de ${w[0]} kg a ${w[w.length - 1]} kg en ${data.length} registros`}>
        {[lo, (lo + hi) / 2, hi].map((g) => (
          <g key={g}>
            <line x1={P} x2={W - P} y1={y(g)} y2={y(g)} stroke="var(--line)" strokeDasharray="2 6" />
            <text x={4} y={y(g) + 4} fill="var(--faint)" fontSize="11">{g.toFixed(1)}</text>
          </g>
        ))}
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => <circle key={d.date} cx={x(t[i])} cy={y(d.weight_kg)} r="3.5" fill="var(--bg)" stroke="var(--accent)" strokeWidth="2" />)}
      </svg>
    </figure>
  );
}
