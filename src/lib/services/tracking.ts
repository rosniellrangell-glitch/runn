import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { computeStreak, summarizeWeek, type WeekSummary } from "@/lib/engine/tracking";
import type { WeighIn } from "@/lib/engine/progression";
import type { Goal } from "@/lib/engine/types";

/** Fecha local (YYYY-MM-DD) en la zona horaria del usuario. */
export function localDate(timezone = "UTC", now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
const shift = (d: string, n: number) => new Date(new Date(d + "T12:00:00Z").getTime() + n * 86400000).toISOString().slice(0, 10);
export const mondayOf = (d: string) => shift(d, -((new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7));

/** Días con actividad registrada (entreno, comida marcada, registro de comida, pesaje o agua). */
export async function getStreak(supabase: SupabaseClient, userId: string, today: string) {
  const since = shift(today, -90);
  const [sessions, meals, foods, weights, daily] = await Promise.all([
    supabase.from("workout_sessions").select("started_at").eq("user_id", userId).not("ended_at", "is", null).gte("started_at", since),
    supabase.from("plan_meals").select("completed_at").eq("user_id", userId).not("completed_at", "is", null).gte("completed_at", since),
    supabase.from("food_logs").select("log_date").eq("user_id", userId).gte("log_date", since),
    supabase.from("body_metrics").select("measured_on").eq("user_id", userId).gte("measured_on", since),
    supabase.from("daily_logs").select("log_date, water_ml").eq("user_id", userId).gt("water_ml", 0).gte("log_date", since),
  ]);
  const dates = [
    ...(sessions.data ?? []).map((r) => String(r.started_at).slice(0, 10)),
    ...(meals.data ?? []).map((r) => String(r.completed_at).slice(0, 10)),
    ...(foods.data ?? []).map((r) => r.log_date as string),
    ...(weights.data ?? []).map((r) => r.measured_on as string),
    ...(daily.data ?? []).map((r) => r.log_date as string),
  ];
  return computeStreak(dates, today);
}

/** Calcula y guarda la revisión de la semana que empieza en `weekStart`. */
export async function buildWeeklyReview(
  supabase: SupabaseClient, userId: string,
  opts: { weekStart: string; goal: Goal; trainingDays: number; deficitAllowed: boolean; weighIns: WeighIn[] },
): Promise<WeekSummary> {
  const end = shift(opts.weekStart, 7);
  const [sessions, plan, daily] = await Promise.all([
    supabase.from("workout_sessions").select("session_rpe, recovery").eq("user_id", userId).not("ended_at", "is", null)
      .gte("started_at", opts.weekStart).lt("started_at", end),
    supabase.from("meal_plans").select("id").eq("user_id", userId).eq("week_start", opts.weekStart).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("daily_logs").select("sleep_hours").eq("user_id", userId).gte("log_date", opts.weekStart).lt("log_date", end).not("sleep_hours", "is", null),
  ]);
  let planned = 0, completed = 0;
  if (plan.data) {
    const { data: meals } = await supabase.from("plan_meals").select("completed_at").eq("plan_id", plan.data.id);
    planned = meals?.length ?? 0;
    completed = meals?.filter((m) => m.completed_at).length ?? 0;
  }
  const s = sessions.data ?? [];
  const summary = summarizeWeek({
    week_start: opts.weekStart,
    planned_sessions: opts.trainingDays,
    completed_sessions: s.length,
    planned_meals: planned,
    completed_meals: completed,
    session_rpe: s.map((x) => x.session_rpe).filter((x): x is number => x !== null),
    recovery: s.map((x) => x.recovery).filter((x): x is number => x !== null),
    sleep_hours: (daily.data ?? []).map((x) => Number(x.sleep_hours)),
    weighIns: opts.weighIns,
    goal: opts.goal,
    deficit_allowed: opts.deficitAllowed,
    today: new Date(end + "T12:00:00Z"),
  });
  await supabase.from("weekly_reviews").upsert(
    { user_id: userId, week_start: opts.weekStart, summary, adjustments: { calorie_delta: summary.calorie.delta_kcal } },
    { onConflict: "user_id,week_start" },
  );
  return summary;
}

/** Ajuste calórico acumulado por revisiones (limitado a ±400 kcal sobre la estimación inicial). */
export async function cumulativeCalorieDelta(supabase: SupabaseClient, userId: string, sinceIso: string): Promise<number> {
  // Solo revisiones posteriores al objetivo actual: si cambias de objetivo se parte de cero.
  const { data } = await supabase.from("weekly_reviews").select("adjustments").eq("user_id", userId).gte("created_at", sinceIso);
  const total = (data ?? []).reduce((a, r) => a + Number((r.adjustments as { calorie_delta?: number })?.calorie_delta ?? 0), 0);
  return Math.max(-400, Math.min(400, total));
}
