"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import {
  emailSchema, fieldErrors, keep, LEGAL_VERSION, newPasswordSchema, safeNext, signInSchema, signUpSchema, type FormState,
} from "@/lib/validation/auth";

const GENERIC_LOGIN_ERROR = "Correo o contraseña incorrectos.";

/** En local los correos no salen a internet: Supabase los guarda en el buzón de pruebas (Mailpit). */
const LOCAL_MAIL_HINT =
  /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "")
    ? " Estás en modo local: el correo no llega a tu bandeja real, ábrelo en el buzón de pruebas http://127.0.0.1:54324."
    : "";

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const values = keep(form, ["display_name", "email", "birth_date"]);
  const parsed = signUpSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  const { email, password, display_name, birth_date } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${publicEnv().NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/bienvenida`,
      data: { display_name, birth_date, legal_version: LEGAL_VERSION },
    },
  });
  if (error) {
    if (error.code === "weak_password") return { errors: { password: "Esa contraseña es demasiado común o débil. Prueba con otra." }, values };
    if (error.status === 429) return { message: "Demasiados intentos. Espera unos minutos y vuelve a probar.", values };
    // No revelar si el correo ya existe.
    console.error("signUp", error.code);
  }
  return { ok: true, message: `Te enviamos un enlace a ${email}. Ábrelo para verificar tu correo y continuar.${LOCAL_MAIL_HINT}` };
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const values = keep(form, ["email"]);
  const parsed = signInSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") return { message: `Verifica tu correo antes de entrar. Revisa tu bandeja de entrada.${LOCAL_MAIL_HINT}`, values };
    if (error.status === 429) return { message: "Demasiados intentos. Espera unos minutos y vuelve a probar.", values };
    return { message: GENERIC_LOGIN_ERROR, values };
  }
  redirect(safeNext(form.get("next")));
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const parsed = emailSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${publicEnv().NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/auth/nueva-clave`,
  });
  // Misma respuesta exista o no la cuenta.
  return { ok: true, message: `Si existe una cuenta con ese correo, recibirás un enlace para crear una contraseña nueva.${LOCAL_MAIL_HINT}` };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { message: "El enlace caducó o no es válido. Solicita uno nuevo." };
  // Cierra las demás sesiones tras cambiar la contraseña.
  await supabase.auth.signOut({ scope: "others" });
  redirect("/hoy");
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function signOutEverywhere(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "global" });
  redirect("/login");
}
