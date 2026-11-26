export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Cargando">
      <div className="h-10 w-2/3 rounded-xl bg-surface" />
      <div className="h-40 rounded-[var(--radius-card)] bg-surface" />
      <div className="h-40 rounded-[var(--radius-card)] bg-surface" />
    </div>
  );
}
