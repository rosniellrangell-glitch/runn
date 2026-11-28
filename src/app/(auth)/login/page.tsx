import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <AuthShell title="Hola de nuevo" lead="Entra para ver lo que toca hoy." footer={<>¿No tienes cuenta? <Link href="/registro" className="text-accent-ink">Créala gratis</Link></>}>
      {error === "link" && <p className="mb-5 rounded-xl border border-danger/50 bg-danger/10 px-4 py-3 text-sm" role="alert">El enlace no es válido o caducó. Vuelve a solicitarlo.</p>}
      <LoginForm next={next} />
    </AuthShell>
  );
}
