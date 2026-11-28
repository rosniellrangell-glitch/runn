import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { SignUpForm } from "./form";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function SignUpPage() {
  return (
    <AuthShell title="Crea tu cuenta" lead="Después te haremos unas preguntas para armar tu plan." footer={<>¿Ya tienes cuenta? <Link href="/login" className="text-accent-ink">Entra</Link></>}>
      <SignUpForm />
    </AuthShell>
  );
}
