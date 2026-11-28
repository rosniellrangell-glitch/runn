"use client";
import { Button, Notice } from "@/components/ui";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex max-w-lg flex-col gap-4">
      <h1 className="display text-3xl font-extrabold">No se pudo cargar esta pantalla</h1>
      <Notice tone="error">{error.message || "Error inesperado."} {error.digest && <span className="text-faint">Ref. {error.digest}</span>}</Notice>
      <Button onClick={reset} className="self-start">Reintentar</Button>
    </div>
  );
}
