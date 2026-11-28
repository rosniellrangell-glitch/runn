import type { Metadata } from "next";
import Link from "next/link";
import { getUserBundle } from "@/lib/dal";
import { getActiveProgram, getCurrentMealPlan, sumMacros, todayIndex } from "@/lib/services/queries";
import { getStreak, localDate } from "@/lib/services/tracking";
import { ButtonLink, Card, EmptyState, Notice, Stat, Track } from "@/components/ui";
import { MealCheck } from "@/components/meal-actions";
import { es } from "@/lib/i18n/es";

export const metadata: Metadata = { title: "Hoy" };

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ nuevo?: string }> }) {
  const { nuevo } = await searchParams;
  const { user, profile, goal, weighIns } = await getUserBundle();
  const tz = profile.timezone ?? "UTC";
  const today = todayIndex(tz);
  const todayDate = localDate(tz);
  const [current, program, streak, { data: extraLogs }, { data: openSession }, { data: daily }] = await Promise.all([
    getCurrentMealPlan(user.supabase, user.id),
    getActiveProgram(user.supabase, user.id),
    getStreak(user.supabase, user.id, todayDate),
    user.supabase.from("food_logs").select("kcal, protein_g, carbs_g, fat_g").eq("user_id", user.id).eq("log_date", todayDate),
    user.supabase.from("workout_sessions").select("id").eq("user_id", user.id).is("ended_at", null).maybeSingle(),
    user.supabase.from("daily_logs").select("water_ml").eq("user_id", user.id).eq("log_date", todayDate).maybeSingle(),
  ]);

  const todayMeals = current?.meals.filter((m) => m.day_index === today) ?? [];
  const done = todayMeals.filter((m) => m.completed_at);
  const eaten = sumMacros([...done, ...(extraLogs ?? [])]);
  const targets = current?.plan.targets;
  const workout = program?.days.find((d) => d.weekday === today);
  const nextWorkout = workout ?? program?.days.find((d) => d.weekday > today) ?? program?.days[0];

  const weekMeals = current?.meals ?? [];
  const weekDone = weekMeals.filter((m) => m.completed_at).length;
  const latest = weighIns[0];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm text-mute">{es.weekday[today]}</p>
        <h1 className="display mt-1 text-4xl font-extrabold sm:text-5xl">Hola, {profile.display_name || "atleta"}</h1>
        {goal && <p className="mt-2 text-mute">Objetivo: {es.goal[goal.goal].toLowerCase()}</p>}
      </header>

      {openSession && (
        <Notice title="Tienes una sesión en curso">
          <Link href={`/entreno/sesion/${openSession.id}`} className="text-accent-ink underline">Continuar la sesión</Link>
        </Notice>
      )}
      {nuevo && <Notice title="Tu plan está listo">Revisa tu menú de la semana y tu rutina. Todo lo que ves son estimaciones que ajustaremos con tus registros.</Notice>}
      {targets?.notices?.filter((n) => n.code !== "no_sex_data").map((n) => <Notice key={n.code} tone="warn">{n.message}</Notice>)}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* Alimentación del día */}
        <Card>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-semibold">Alimentación de hoy</h2>
            <Link href="/plan" className="text-sm text-mute hover:text-chalk">Ver semana</Link>
          </div>
          {targets ? (
            <>
              <div className="mt-5 flex items-end gap-3">
                <p className="display num text-5xl font-extrabold">{Math.round(eaten.kcal).toLocaleString("es")}</p>
                <p className="num pb-1 text-mute">/ {targets.kcal.toLocaleString("es")} kcal estimadas</p>
              </div>
              <div className="mt-4"><Track value={eaten.kcal} max={targets.kcal} label="Calorías del día" /></div>
              <div className="mt-5 grid grid-cols-3 gap-4 text-sm">
                {([["Proteína", eaten.protein_g, targets.protein_g], ["Carbohidratos", eaten.carbs_g, targets.carbs_g], ["Grasas", eaten.fat_g, targets.fat_g]] as const).map(([l, v, t]) => (
                  <div key={l}><p className="text-mute">{l}</p><p className="num mt-0.5 font-semibold">{Math.round(v)} / {t} g</p><div className="mt-2"><Track value={v} max={t} label={l} /></div></div>
                ))}
              </div>
              <ul className="mt-6 divide-y divide-line">
                {todayMeals.map((m) => (
                  <li key={m.id} className="flex items-center gap-4 py-3">
                    <MealCheck id={m.id} done={!!m.completed_at} label={m.name} />
                    <Link href={`/plan/${m.id}`} className="min-w-0 flex-1">
                      <p className="text-xs text-faint">{es.slot[m.slot]}</p>
                      <p className="truncate font-medium">{m.name}</p>
                    </Link>
                    <p className="num shrink-0 text-sm text-mute">{Math.round(m.kcal)} kcal</p>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-faint">Estimado a partir de las comidas marcadas y de lo que anotas en el diario.</p>
                <Link href="/diario" className="text-sm text-accent-ink">Anotar algo fuera del plan</Link>
              </div>
            </>
          ) : (
            <EmptyState title="Aún no tienes menú" action={<ButtonLink href="/plan">Generar menú</ButtonLink>}>Genera tu menú semanal para ver tus objetivos del día.</EmptyState>
          )}
        </Card>

        <div className="flex flex-col gap-6">
          {/* Entrenamiento */}
          <Card>
            <h2 className="font-semibold">{workout ? "Entrenamiento de hoy" : "Hoy toca descansar"}</h2>
            {nextWorkout ? (
              <>
                {!workout && <p className="mt-1 text-sm text-mute">Próxima sesión: {es.weekday[nextWorkout.weekday]}</p>}
                <p className="display mt-4 text-2xl font-extrabold">{nextWorkout.name}</p>
                <p className="mt-1 text-sm text-mute">{nextWorkout.program_exercises.length} ejercicios</p>
                <ButtonLink href={`/entreno/${nextWorkout.id}`} className="mt-5 w-full" size="lg" variant={workout ? "primary" : "ghost"}>
                  {workout ? "Empezar sesión" : "Ver sesión"}
                </ButtonLink>
              </>
            ) : (
              <EmptyState title="Sin rutina" action={<ButtonLink href="/entreno">Ver entrenamiento</ButtonLink>}>Aún no hay una rutina activa.</EmptyState>
            )}
          </Card>

          <Card>
            <h2 className="font-semibold">Tu semana</h2>
            <div className="mt-4 grid grid-cols-2 gap-5">
              <Stat value={streak} unit={streak === 1 ? "día" : "días"} label="de constancia" />
              <Stat value={((daily?.water_ml ?? 0) / 1000).toLocaleString("es", { maximumFractionDigits: 2 })} unit="l" label="de agua hoy" />
              <Stat value={weekMeals.length ? Math.round((weekDone / weekMeals.length) * 100) : 0} unit="%" label="comidas del plan hechas" />
              <Stat value={latest ? latest.weight_kg.toLocaleString("es") : "—"} unit={latest ? "kg" : undefined} label={latest ? `peso registrado el ${new Date(latest.date + "T12:00:00").toLocaleDateString("es", { day: "numeric", month: "short" })}` : "sin pesajes"} />
            </div>
            <Link href="/progreso" className="mt-5 inline-block text-sm text-mute hover:text-chalk">Registrar peso y ver progreso</Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
