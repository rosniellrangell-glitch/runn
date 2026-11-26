"use client";
import { useActionState } from "react";
import { updatePassword } from "@/app/(auth)/actions";
import { AuthShell } from "@/components/auth-shell";
import { Field, inputClass, Notice } from "@/components/ui";
import { Submit } from "@/components/submit";

export default function NewPasswordPage() {
  const [state, action] = useActionState(updatePassword, undefined);
  return (
    <AuthShell title="Nueva contraseña" lead="Al guardarla cerraremos tus otras sesiones abiertas.">
      <form action={action} className="flex flex-col gap-5" noValidate>
        {state?.message && <Notice tone="error">{state.message}</Notice>}
        <Field label="Contraseña nueva" htmlFor="password" hint="Mínimo 10 caracteres, con letras y números." error={state?.errors?.password}>
          <input id="password" name="password" type="password" autoComplete="new-password" required className={inputClass} />
        </Field>
        <Field label="Repítela" htmlFor="confirm" error={state?.errors?.confirm}>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className={inputClass} />
        </Field>
        <Submit pending="Guardando…">Guardar contraseña</Submit>
      </form>
    </AuthShell>
  );
}
