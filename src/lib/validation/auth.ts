import { z } from "zod";

export const MIN_AGE = 16;
export const LEGAL_VERSION = "2026-11-26";

export const passwordSchema = z
  .string()
  .min(10, "Usa al menos 10 caracteres.")
  .max(72, "Máximo 72 caracteres.")
  .refine((p) => /[a-zA-Z]/.test(p) && /\d/.test(p), "Combina letras y números.");

export function ageOn(birth: string, today = new Date()): number {
  const b = new Date(birth + "T00:00:00Z");
  let age = today.getUTCFullYear() - b.getUTCFullYear();
  const m = today.getUTCMonth() - b.getUTCMonth();
  if (m < 0 || (m === 0 && today.getUTCDate() < b.getUTCDate())) age--;
  return age;
}

export const signUpSchema = z.object({
  display_name: z.string().trim().min(1, "Escribe tu nombre o apodo.").max(40, "Máximo 40 caracteres."),
  email: z.email("Revisa el correo: no parece válido.").max(254),
  password: passwordSchema,
  birth_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Indica tu fecha de nacimiento.")
    .refine((d) => ageOn(d) >= MIN_AGE, `RUNN está disponible a partir de los ${MIN_AGE} años.`)
    .refine((d) => ageOn(d) <= 100, "Revisa la fecha de nacimiento."),
  accept_legal: z.literal("on", { error: "Necesitas aceptar los términos y la política de privacidad." }),
});

export const signInSchema = z.object({
  email: z.email("Revisa el correo: no parece válido."),
  password: z.string().min(1, "Escribe tu contraseña."),
});

export const emailSchema = z.object({ email: z.email("Revisa el correo: no parece válido.") });
export const newPasswordSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Las contraseñas no coinciden.", path: ["confirm"] });

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, string> } | undefined;

/** Valores no sensibles para repoblar el formulario tras un error (nunca contraseñas). */
export function keep(form: FormData, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, String(form.get(k) ?? "").slice(0, 254)]));
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const k = String(issue.path[0] ?? "form");
    out[k] ??= issue.message;
  }
  return out;
}

/** Evita redirecciones abiertas: solo rutas internas. */
export function safeNext(next: unknown, fallback = "/hoy"): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
