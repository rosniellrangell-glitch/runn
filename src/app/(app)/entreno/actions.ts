"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { decideLoad, type LoadDecision, type SetResult } from "@/lib/engine/progression";

const uuid = z.uuid();
const slug = z.string().regex(/^[a-z0-9_]{2,60}$/);
const LOWER = ["squat", "hinge", "lunge", "glute", "knee_flexion", "calves"];

export async function startSession(dayId: string) {
  const id = uuid.parse(dayId);
  const { supabase, id: userId } = await requireUser();
  const { data: open } = await supabase.from("workout_sessions").select("id").eq("user_id", userId).is("ended_at", null).maybeSingle();
  if (open) redirect(`/entreno/sesion/${open.id}`);
  const { data: day } = await supabase.from("program_days").select("id").eq("id", id).maybeSingle();
  if (!day) throw new Error("Sesión no encontrada.");
  const { data, error } = await supabase.from("workout_sessions").insert({ user_id: userId, program_day_id: id }).select("id").single();
  if (error) throw new Error("No pudimos iniciar la sesión.");
  redirect(`/entreno/sesion/${data.id}`);
}

const setSchema = z.object({
  session_id: uuid,
  exercise_slug: slug,
  set_number: z.number().int().min(1).max(20),
  weight_kg: z.number().min(0).max(1000).nullable(),
  reps: z.number().int().min(0).max(100).nullable(),
  duration_seconds: z.number().int().min(0).max(7200).nullable(),
  rir: z.number().int().min(0).max(10).nullable(),
});

async function openSession(sessionId: string) {
  const { supabase, id: userId } = await requireUser();
  const { data: s } = await supabase.from("workout_sessions").select("id, ended_at").eq("id", sessionId).maybeSingle();
  if (!s) throw new Error("Sesión no encontrada.");
  if (s.ended_at) throw new Error("Esta sesión ya terminó.");
  return { supabase, userId };
}

export async function logSet(input: z.input<typeof setSchema>) {
  const v = setSchema.parse(input);
  const { supabase, userId } = await openSession(v.session_id);
  const { error } = await supabase.from("set_logs").upsert({ ...v, user_id: userId }, { onConflict: "session_id,exercise_slug,set_number" });
  if (error) throw new Error("No pudimos guardar la serie.");
}

export async function removeSet(sessionId: string, exerciseSlug: string, setNumber: number) {
  const { supabase } = await openSession(uuid.parse(sessionId));
  await supabase.from("set_logs").delete().eq("session_id", sessionId).eq("exercise_slug", slug.parse(exerciseSlug)).eq("set_number", setNumber);
}

export async function sendFeedback(exerciseSlug: string, kind: "too_easy" | "too_hard" | "uncomfortable") {
  const { supabase, id: userId } = await requireUser();
  const k = z.enum(["too_easy", "too_hard", "uncomfortable"]).parse(kind);
  await supabase.from("exercise_feedback").insert({ user_id: userId, exercise_slug: slug.parse(exerciseSlug), feedback: k });
}

export async function discardSession(sessionId: string) {
  const { supabase } = await openSession(uuid.parse(sessionId));
  await supabase.from("workout_sessions").delete().eq("id", sessionId);
  redirect("/entreno");
}

const finishSchema = z.object({
  session_rpe: z.number().int().min(1).max(10),
  recovery: z.number().int().min(1).max(5),
  notes: z.string().trim().max(1000).nullable(),
});

type ExerciseRow = { id: string; exercise_slug: string; rep_min: number; rep_max: number; target_rir: number; load_kg: number | null; exercises: { pattern: string; timed: boolean } };
export type SessionSummaryItem = { exercise_slug: string; name?: string } & LoadDecision;

export async function finishSession(sessionId: string, input: z.input<typeof finishSchema>) {
  const id = uuid.parse(sessionId);
  const v = finishSchema.parse(input);
  const { supabase, userId } = await openSession(id);
  const { data: session } = await supabase.from("workout_sessions").select("id, started_at, program_day_id").eq("id", id).single();

  const summary: SessionSummaryItem[] = [];
  if (session?.program_day_id) {
    const { data: exercises } = await supabase
      .from("program_exercises")
      .select("id, exercise_slug, rep_min, rep_max, target_rir, load_kg, exercises(pattern, timed)")
      .eq("day_id", session.program_day_id)
      .returns<ExerciseRow[]>();
    const { data: sets } = await supabase.from("set_logs").select("exercise_slug, set_number, weight_kg, reps, rir").eq("session_id", id);
    const { data: feedback } = await supabase
      .from("exercise_feedback").select("exercise_slug, feedback").eq("user_id", userId)
      .gte("created_at", session.started_at).order("created_at", { ascending: false });

    for (const ex of exercises ?? []) {
      if (ex.exercises.timed) continue;
      const last: SetResult[] = (sets ?? []).filter((s) => s.exercise_slug === ex.exercise_slug)
        .map((s) => ({ weight_kg: s.weight_kg === null ? null : Number(s.weight_kg), reps: s.reps, rir: s.rir }));
      if (last.length === 0) continue;
      // Sesión anterior terminada con este ejercicio, para no reaccionar a una sola mala sesión.
      const { data: prevRows } = await supabase
        .from("set_logs").select("session_id, weight_kg, reps, rir, workout_sessions!inner(ended_at)")
        .eq("user_id", userId).eq("exercise_slug", ex.exercise_slug).neq("session_id", id)
        .not("workout_sessions.ended_at", "is", null).order("created_at", { ascending: false }).limit(20);
      const prevSession = prevRows?.[0]?.session_id;
      const previous = prevRows?.filter((r) => r.session_id === prevSession).map((r) => ({ weight_kg: r.weight_kg === null ? null : Number(r.weight_kg), reps: r.reps, rir: r.rir }));
      const used = Math.max(0, ...last.map((s) => s.weight_kg ?? 0));
      const load = ex.load_kg !== null ? Number(ex.load_kg) : used > 0 ? used : null;
      const fb = feedback?.find((f) => f.exercise_slug === ex.exercise_slug)?.feedback as "too_easy" | "too_hard" | "uncomfortable" | undefined;
      const decision = decideLoad({
        rep_min: ex.rep_min, rep_max: ex.rep_max, target_rir: ex.target_rir, current_load_kg: load,
        lower_body: LOWER.includes(ex.exercises.pattern), last, previous, feedback: fb,
      });
      summary.push({ exercise_slug: ex.exercise_slug, ...decision });
      if (decision.next_load_kg !== null && decision.next_load_kg !== ex.load_kg) {
        await supabase.from("program_exercises").update({ load_kg: decision.next_load_kg }).eq("id", ex.id);
      }
    }
  }

  const { error } = await supabase.from("workout_sessions")
    .update({ ended_at: new Date().toISOString(), session_rpe: v.session_rpe, recovery: v.recovery, notes: v.notes, summary })
    .eq("id", id);
  if (error) throw new Error("No pudimos cerrar la sesión.");
  revalidatePath("/entreno", "layout");
  revalidatePath("/hoy");
  revalidatePath("/progreso");
}
