import Link from "next/link";
import { Logo } from "./ui";

export function AuthShell({ title, lead, children, footer }: { title: string; lead?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 py-8 sm:px-6">
      <Link href="/" aria-label="Inicio"><Logo /></Link>
      <main className="flex flex-1 flex-col justify-center py-10">
        <h1 className="display text-3xl font-bold sm:text-4xl">{title}</h1>
        {lead && <p className="mt-3 text-mute">{lead}</p>}
        <div className="mt-8">{children}</div>
      </main>
      {footer && <footer className="text-sm text-mute">{footer}</footer>}
    </div>
  );
}
