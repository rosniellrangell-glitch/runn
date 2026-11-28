import type { Metadata } from "next";
import Link from "next/link";
import { getUserBundle } from "@/lib/dal";
import { getCurrentMealPlan } from "@/lib/services/queries";
import { getStreak, localDate, mondayOf } from "@/lib/services/tracking";
import { project } from "@/lib/engine/projection";
import type { WeekSummary } from "@/lib/engine/tracking";
import { ButtonLink, Card, EmptyState, Stat, Track } from "@/components/ui";
import { WeightChart } from "@/components/weight-chart";
import { WeightForm } from "./weight-form";
import { DeleteWeight, MeasurementsForm, ReviewButton } from "./forms";

export const metadata: Metadata = { title: "Progreso" };
const fmtDate = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("es", { day: "numeric", month: "short", timeZone: "UTC" });

export default async function ProgressPage() {
  const { user, goal, weighIns, profile } = await getUserBundle();
  const today = localDate(profile.timezone);
  const lastMonday = new Date(new Date(mondayOf(today) + "T12:00:00Z").getTime() - 7 * 86400000).toISOString().slice(0, 10);
  const [current, streak, { data: sessions }, { data: measures }, { data: review }, { data: firstPlan }] = await Promise.all([
    getCurrentMealPlan(user.supabase, user.id),
    getStreak(user.supabase, user.id, today),
    user.supabase.from("workout_sessions").select("id, started_at, ended_at, session_rpe, program_days(name)").eq("user_id", user.id)
      .not("ended_at", "is", null).order("started_at", { ascending: false }).limit(10),
    user.supabase.from("body_metrics").select("measured_on, waist_cm, hip_cm, chest_cm, arm_cm, thigh_cm").eq("user_id", user.id)
      .or("waist_cm.not.is.null,hip_cm.not.is.null,chest_cm.not.is.null,arm_cm.not.is.null,thigh_cm.not.is.null")
      .order("measured_on", { ascending: false }).limit(6),
    user.supabase.from("weekly_reviews").select("week_start, summary").eq("user_id", user.id).order("week_start", { ascending: false }).limit(1).maybeSingle(),
    user.supabase.from("meal_plans").select("week_start").eq("user_id", user.id).order("week_start").limit(1).maybeSingle(),
  ]);
  // Solo hay semana que revisar si tu plan ya existía durante la semana pasada.
  const canReview = Boolean(firstPlan && firstPlan.week_start <= lastMonday);
  const latest = weighIns[0];
  const proj = goal && latest
    ? project({ goal: goal.goal, experience: goal.experience, weight_kg: latest.weight_kg, target_weight_kg: goal.target_weight_kg, weighIns, deficit_allowed: current?.plan.targets.deficit_allowed ?? true })
    : null;
  const summary = review?.summary as WeekSummary | undefined;
  const reviewIsCurrent = review?.week_start === lastMonday;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-3xl font-bold sm:text-4xl">Progreso</h1>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/diario" variant="ghost">Diario</ButtonLink>
          <ButtonLink href="/progreso/fotos" variant="ghost">Fotos</ButtonLink>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <h2 className="font-semibold">Constancia</h2>
          <div className="mt-4 grid grid-cols-2 gap-5">
            <Stat value={streak} unit={streak === 1 ? "día" : "días"} label="seguidos con algún registro" />
            <Stat value={sessions?.length ?? 0} label="sesiones recientes completadas" />
          </div>
          <p className="mt-4 text-xs text-faint">Cuenta cualquier registro: entreno, comida, peso o agua. Un día sin registrar no borra tu progreso.</p>
        </Card>

        <Card>
          <h2 className="font-semibold">Revisión semanal</h2>
          {summary ? (
            <>
              <p className="mt-1 text-sm text-mute">Semana del {fmtDate(summary.week_start)}</p>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div><dt className="text-mute">Entrenos</dt><dd className="display num text-xl font-extrabold">{summary.training_adherence_pct ?? "—"}{summary.training_adherence_pct !== null && " %"}</dd></div>
                <div><dt className="text-mute">Plan de comidas</dt><dd className="display num text-xl font-extrabold">{summary.nutrition_adherence_pct ?? "—"}{summary.nutrition_adherence_pct !== null && " %"}</dd></div>
                <div><dt className="text-mute">Esfuerzo medio</dt><dd className="display num text-xl font-extrabold">{summary.avg_rpe ?? "—"}</dd></div>
                <div><dt className="text-mute">Peso</dt><dd className="display num text-xl font-extrabold">{summary.weight_trend_pct_per_week !== null ? `${summary.weight_trend_pct_per_week.toLocaleString("es")} %/sem` : "—"}</dd></div>
              </dl>
              <ul className="mt-4 space-y-1.5 text-sm">{summary.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
              <p className="mt-3 text-sm text-mute">{summary.calorie.reason}{summary.calorie.delta_kcal !== 0 && " Se aplicará al renovar tu menú."}</p>
            </>
          ) : (
            <p className="mt-2 text-sm text-mute">Revisa cómo fue la semana pasada: entrenos, comidas, recuperación y tendencia de peso.</p>
          )}
          {!reviewIsCurrent && canReview && <div className="mt-5"><ReviewButton label={summary ? "Revisar la semana pasada" : "Hacer mi primera revisión"} /></div>}
          {!summary && !canReview && <p className="mt-3 text-sm text-mute">Tu primera revisión estará disponible el lunes, cuando completes tu primera semana con RUNN.</p>}
        </Card>
      </div>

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
        {weighIns.length > 0 && (
          <details className="mt-4">
            <summary className="cursor-pointer text-sm text-mute hover:text-chalk">Ver y corregir registros</summary>
            <ul className="mt-3 divide-y divide-line">
              {weighIns.slice(0, 20).map((w) => (
                <li key={w.date} className="flex items-center justify-between py-1.5 text-sm"><span>{fmtDate(w.date)}</span><span className="flex items-center gap-2"><span className="num">{w.weight_kg.toLocaleString("es")} kg</span><DeleteWeight date={w.date} /></span></li>
              ))}
            </ul>
          </details>
        )}
      </Card>

      <Card>
        <h2 className="font-semibold">Medidas corporales (opcional)</h2>
        <div className="mt-4"><MeasurementsForm today={today} /></div>
        {measures && measures.length > 0 && (
          <div className="mt-6 overflow-x-auto">
            <table className="num w-full min-w-[28rem] text-left text-sm">
              <thead className="text-mute"><tr><th className="py-2 font-normal">Fecha</th><th className="font-normal">Cintura</th><th className="font-normal">Cadera</th><th className="font-normal">Pecho</th><th className="font-normal">Brazo</th><th className="font-normal">Muslo</th></tr></thead>
              <tbody className="divide-y divide-line">
                {measures.map((m) => (
                  <tr key={m.measured_on}><td className="py-2">{fmtDate(m.measured_on)}</td>
                    {[m.waist_cm, m.hip_cm, m.chest_cm, m.arm_cm, m.thigh_cm].map((v, i) => <td key={i}>{v ?? "—"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="font-semibold">Historial de entrenamientos</h2>
        {sessions && sessions.length > 0 ? (
          <ul className="mt-4 divide-y divide-line">
            {sessions.map((s) => {
              const day = s.program_days as unknown as { name: string } | null;
              const mins = Math.round((new Date(s.ended_at!).getTime() - new Date(s.started_at).getTime()) / 60000);
              return (
                <li key={s.id}>
                  <Link href={`/entreno/sesion/${s.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-accent-ink">
                    <span>{day?.name ?? "Entrenamiento"}<span className="block text-xs text-mute">{new Date(s.started_at).toLocaleDateString("es", { weekday: "long", day: "numeric", month: "short" })}</span></span>
                    <span className="num shrink-0 text-sm text-mute">{mins} min · esfuerzo {s.session_rpe}/10</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mt-4"><EmptyState title="Aún no hay sesiones" action={<ButtonLink href="/entreno">Ir a entrenamiento</ButtonLink>}>Cuando termines tu primera sesión aparecerá aquí.</EmptyState></div>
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
    </div>
  );
}
