"use client";
import { useFormStatus } from "react-dom";
import { Button } from "./ui";

export function Submit({ children, pending, className }: { children: React.ReactNode; pending?: string; className?: string }) {
  const { pending: isPending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={isPending} aria-busy={isPending} className={className ?? "w-full"}>
      {isPending ? pending ?? "Un momento…" : children}
    </Button>
  );
}
