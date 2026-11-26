"use client";
import { useActionState } from "react";
import Link from "next/link";
import { signIn } from "../actions";
import { Field, inputClass, Notice } from "@/components/ui";
import { Submit } from "@/components/submit";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signIn, undefined);
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state?.message && <Notice tone="error">{state.message}</Notice>}
      <input type="hidden" name="next" value={next ?? "/hoy"} />
      <Field label="Correo" htmlFor="email" error={state?.errors?.email}>
        <input id="email" name="email" defaultValue={state?.values?.email} type="email" autoComplete="email" required className={inputClass} aria-invalid={!!state?.errors?.email} />
      </Field>
      <Field label="Contraseña" htmlFor="password" error={state?.errors?.password}>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} aria-invalid={!!state?.errors?.password} />
      </Field>
      <Link href="/recuperar" className="-mt-2 self-end text-sm text-mute hover:text-chalk">¿Olvidaste tu contraseña?</Link>
      <Submit pending="Entrando…">Entrar</Submit>
    </form>
  );
}
