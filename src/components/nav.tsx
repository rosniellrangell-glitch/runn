"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx, Logo } from "./ui";

const I = {
  hoy: <path d="M4 12l8-7 8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" />,
  plan: <path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 3c-2 0-3 3-3 6s1 4 3 4v8" />,
  entreno: <path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12" />,
  progreso: <path d="M4 19h16M6 15l4-5 4 3 5-7" />,
  perfil: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" />,
};
const ITEMS = [
  { href: "/hoy", label: "Hoy", icon: I.hoy },
  { href: "/plan", label: "Comida", icon: I.plan },
  { href: "/entreno", label: "Entreno", icon: I.entreno },
  { href: "/progreso", label: "Progreso", icon: I.progreso },
  { href: "/perfil", label: "Perfil", icon: I.perfil },
];

function Icon({ d }: { d: React.ReactNode }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>;
}

export function AppNav() {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(href + "/");
  return (
    <>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col gap-8 border-r border-line px-5 py-7 lg:flex">
        <Link href="/hoy" aria-label="RUNN, inicio"><Logo /></Link>
        <nav aria-label="Principal" className="flex flex-col gap-1">
          {ITEMS.map((it) => (
            <Link key={it.href} href={it.href} aria-current={active(it.href) ? "page" : undefined}
              className={cx("flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium", active(it.href) ? "bg-raised text-chalk" : "text-mute hover:text-chalk")}>
              <span className={active(it.href) ? "text-accent-ink" : ""}><Icon d={it.icon} /></span>{it.label}
            </Link>
          ))}
        </nav>
      </aside>
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {ITEMS.map((it) => (
            <li key={it.href}>
              <Link href={it.href} aria-current={active(it.href) ? "page" : undefined}
                className={cx("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", active(it.href) ? "text-accent-ink" : "text-mute")}>
                <Icon d={it.icon} />{it.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
