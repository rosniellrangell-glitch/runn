import type { Metadata } from "next";
import { getUserBundle } from "@/lib/dal";
import { getCurrentMealPlan } from "@/lib/services/queries";
import { project } from "@/lib/engine/projection";
import { Card, EmptyState, Notice, Track } from "@/components/ui";
import { WeightChart } from "@/components/weight-chart";
import { WeightForm } from "./weight-form";

export const metadata: Metadata = { title: "Progreso" };

export default async function ProgressPage() {
  const { user, goal, weighIns } = await getUserBundle();
  const current = await getCurrentMealPlan(user.supabase, user.id);
  const latest = weighIns[0];
  const proj = goal && latest
    ? project({ goal: goal.goal, experience: goal.experience, weight_kg: latest.weight_kg, target_weight_kg: goal.target_weight_kg, weighIns, deficit_allowed: current?.plan.targets.deficit_allowed ?? true })
    : null;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="display text-4xl font-black">Progreso</h1>

      <Card>
        <h2 className="font-semibold">Registrar peso</h2>
        <p className="mt-1 text-sm text-mute">Pésate en condiciones parecidas (por ejemplo, al despertar). Usamos la tendencia, no un pesaje aislado.</p>
        <div className="mt-4"><WeightForm today={today} /></div>
      </Card>

      <Card>
        <h2 className="font-semibold">Evolución del peso</h2>
        {weighIns.length >= 2 ? (
          <div className="mt-4"><WeightChart points={weighIns} /></div>
        ) : (
          <div className="mt-4"><EmptyState title="Necesitamos al menos dos registros">Registra tu peso un par de veces por semana para ver la gráfica.</EmptyState></div>
        )}
      </Card>

      {proj && (
        <Card>
          <h2 className="font-semibold">Proyección orientativa</h2>
          <p className="mt-1 text-sm text-mute">Incertidumbre {proj.uncertainty}{proj.weight?.based_on === "user_trend" ? " · basada en tu ritmo real" : " · basada en ritmos de referencia"}</p>
          {proj.weight ? (
            <div className="mt-5 space-y-5">
              <p className="text-sm">De {proj.weight.from_kg} kg a {proj.weight.to_kg} kg</p>
              {proj.weight.scenarios.map((s) => {
                const max = Math.max(...proj.weight!.scenarios.map((x) => x.weeks));
                return (
                  <div key={s.label}>
                    <div className="mb-1.5 flex justify-between text-sm"><span>{s.label}</span><span className="num text-mute">≈ {s.weeks} semanas · {s.pct_per_week.toLocaleString("es")} %/sem</span></div>
                    <Track value={s.weeks} max={max} label={`${s.label}: ${s.weeks} semanas`} over={false} />
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-4 text-sm text-mute">Indica un peso objetivo en tu perfil para estimar plazos de peso.</p>
          )}
          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
            {([["Rendimiento", proj.performance], ["Medidas", proj.measurements], ["Cambios visibles", proj.visual]] as const).map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-raised p-4">
                <dt className="text-mute">{k}</dt>
                <dd className="display num mt-1 text-xl font-extrabold">{v.weeks_range[0]}–{v.weeks_range[1]} semanas</dd>
                <dd className="mt-2 text-xs leading-relaxed text-mute">{v.text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-xs leading-relaxed text-faint">{proj.disclaimer}</p>
        </Card>
      )}

      <Notice>Fotos de progreso con comparador, medidas corporales, historial de entrenamientos y resumen semanal llegan en la fase 5.</Notice>
    </div>
  );
}
