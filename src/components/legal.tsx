import Link from "next/link";
import { Logo } from "./ui";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href="/"><Logo /></Link>
      <article className="py-10 [&_h2]:mt-8 [&_h2]:font-semibold [&_li]:mt-1 [&_p]:mt-3 [&_p]:leading-relaxed [&_p]:text-mute [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-mute">
        <h1 className="display text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="!mt-4 rounded-xl border border-amber/40 bg-amber/10 px-4 py-3 text-sm !text-chalk">
          Borrador técnico pendiente de revisión por asesoría legal antes del lanzamiento. Describe cómo funciona hoy el producto.
        </p>
        {children}
      </article>
    </div>
  );
}
