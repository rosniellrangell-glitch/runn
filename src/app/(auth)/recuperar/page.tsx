"use client";
import { useActionState } from "react";
import { requestReset } from "../actions";
import { AuthShell } from "@/components/auth-shell";
import { Field, inputClass, Notice } from "@/components/ui";
import { Submit } from "@/components/submit";

export default function ResetPage() {
  const [state, action] = useActionState(requestReset, undefined);
  return (
    <AuthShell title="Recupera tu acceso" lead="Te enviaremos un enlace para crear una contraseña nueva.">
      {state?.ok ? (
        <Notice title="Revisa tu correo">{state.message}</Notice>
      ) : (
        <form action={action} className="flex flex-col gap-5" noValidate>
          <Field label="Correo" htmlFor="email" error={state?.errors?.email}>
            <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
          </Field>
          <Submit pending="Enviando…">Enviar enlace</Submit>
        </form>
      )}
    </AuthShell>
  );
}
