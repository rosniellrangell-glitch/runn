"use client";
import { useActionState } from "react";
import Link from "next/link";
import { signUp } from "../actions";
import { Field, inputClass, Notice } from "@/components/ui";
import { Submit } from "@/components/submit";

export function SignUpForm() {
  const [state, action] = useActionState(signUp, undefined);
  if (state?.ok) return <Notice title="Revisa tu correo">{state.message}</Notice>;
  const err = state?.errors ?? {};
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state?.message && <Notice tone="error">{state.message}</Notice>}
      <Field label="Nombre o apodo" htmlFor="display_name" error={err.display_name}>
        <input id="display_name" name="display_name" defaultValue={state?.values?.display_name} autoComplete="nickname" maxLength={40} required className={inputClass} aria-invalid={!!err.display_name} />
      </Field>
      <Field label="Correo" htmlFor="email" error={err.email}>
        <input id="email" name="email" defaultValue={state?.values?.email} type="email" autoComplete="email" required className={inputClass} aria-invalid={!!err.email} />
      </Field>
      <Field label="Contraseña" htmlFor="password" hint="Mínimo 10 caracteres, con letras y números." error={err.password}>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required className={inputClass} aria-invalid={!!err.password} />
      </Field>
      <Field label="Fecha de nacimiento" htmlFor="birth_date" hint="La usamos para estimar tu gasto energético y aplicar límites seguros." error={err.birth_date}>
        <input id="birth_date" name="birth_date" defaultValue={state?.values?.birth_date} type="date" required className={inputClass} aria-invalid={!!err.birth_date} />
      </Field>
      <label className="flex items-start gap-3 text-sm text-mute">
        <input type="checkbox" name="accept_legal" className="mt-1 size-4 accent-[var(--accent)]" aria-invalid={!!err.accept_legal} />
        <span>
          Acepto los <Link href="/legal/terminos" className="text-chalk underline" target="_blank">términos</Link> y la{" "}
          <Link href="/legal/privacidad" className="text-chalk underline" target="_blank">política de privacidad</Link>.
        </span>
      </label>
      {err.accept_legal && <p className="-mt-3 text-xs text-danger" role="alert">{err.accept_legal}</p>}
      <Submit pending="Creando tu cuenta…">Crear cuenta</Submit>
      <p className="text-xs text-faint">Crear la cuenta no activa ningún cobro. La prueba gratuita se confirma aparte.</p>
    </form>
  );
}
