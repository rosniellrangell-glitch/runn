import type { Metadata } from "next";
import Link from "next/link";
import { getUserBundle } from "@/lib/dal";
import { getCurrentMealPlan, sumMacros } from "@/lib/services/queries";
import { localDate } from "@/lib/services/tracking";
import { Card, EmptyState, Stat, Track } from "@/components/ui";
import { CatalogFoodForm, CustomFoodForm, DeleteLog, SleepForm, WaterButtons } from "./forms";

export const metadata: Metadata = { title: "Diario" };

const shift = (d: string, n: number) => new Date(new Date(d + "T12:00:00Z").getTime() + n * 86400000).toISOString().slice(0, 10);

export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ fecha?: string }> }) {
  const { user, profile } = await getUserBundle();
  const today = localDate(profile.timezone);
  const { fecha } = await searchParams;
  const day = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha <= today ? fecha : today;

  const [{ data: logs }, { data: daily }, { data: foods }, current] = await Promise.all([
    user.supabase.from("food_logs").select("*").eq("user_id", user.id).eq("log_date", day).order("created_at"),
    user.supabase.from("daily_logs").select("*").eq("user_id", user.id).eq("log_date", day).maybeSingle(),
    user.supabase.from("foods").select("id, name_es").order("name_es"),
    getCurrentMealPlan(user.supabase, user.id),
  ]);
  const extra = sumMacros(logs ?? []);
  const water = daily?.water_ml ?? 0;
  const pretty = new Date(day + "T12:00:00Z").toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-3xl font-bold sm:text-4xl">Diario</h1>
          <p className="mt-2 capitalize text-mute">{pretty}</p>
        </div>
        <nav aria-label="Cambiar día" className="flex gap-2">
          <Link href={`/diario?fecha=${shift(day, -1)}`} className="inline-flex h-11 items-center rounded-full border border-line px-4 text-sm hover:border-mute">Día anterior</Link>
          {day < today && <Link href={`/diario?fecha=${shift(day, 1)}`} className="inline-flex h-11 items-center rounded-full border border-line px-4 text-sm hover:border-mute">Día siguiente</Link>}
        </nav>
      </header>

      <Card>
        <h2 className="font-semibold">Fuera del plan</h2>
        <p className="mt-1 text-sm text-mute">Las comidas del menú se marcan en <Link href="/plan" className="text-chalk underline">Comida</Link>. Aquí anotas lo demás.</p>
        {logs && logs.length > 0 ? (
          <ul className="mt-4 divide-y divide-line">
            {logs.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate">{l.label}</p>
                  <p className="num text-xs text-mute">{l.grams ? `${Number(l.grams)} g · ` : ""}{Math.round(Number(l.kcal))} kcal · P {Number(l.protein_g).toLocaleString("es")} g</p>
                </div>
                <DeleteLog id={l.id} label={l.label} />
              </li>
            ))}
            <li className="num pt-3 text-sm">Total extra: {Math.round(extra.kcal)} kcal · {Math.round(extra.protein_g)} g de proteína</li>
          </ul>
        ) : (
          <div className="mt-4"><EmptyState title="Nada registrado fuera del plan">Si comiste algo distinto, añádelo para que el resumen sea real.</EmptyState></div>
        )}
        <div className="mt-6 flex flex-col gap-6">
          <CatalogFoodForm date={day} foods={foods ?? []} />
          <details>
            <summary className="cursor-pointer text-sm text-mute hover:text-chalk">¿No está en la lista? Añádelo con tu propia estimación</summary>
            <div className="mt-4"><CustomFoodForm date={day} /></div>
          </details>
        </div>
      </Card>

      <div className="grid gap-6 sm:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Agua</h2>
          <div className="mt-3"><Stat value={(water / 1000).toLocaleString("es", { maximumFractionDigits: 2 })} unit="litros" label="registrados" /></div>
          <div className="mt-3"><Track value={water} max={2500} label="Agua" over={false} /></div>
          <p className="mt-2 text-xs text-faint">Referencia orientativa: 2–2,5 l al día; depende del calor y la actividad.</p>
          <div className="mt-4"><WaterButtons date={day} /></div>
        </Card>
        <Card>
          <h2 className="font-semibold">Sueño (opcional)</h2>
          <div className="mt-4"><SleepForm date={day} value={daily?.sleep_hours ? Number(daily.sleep_hours) : null} /></div>
        </Card>
      </div>
      {current && <p className="text-xs text-faint">Valores de alimentos del catálogo estimados con USDA FoodData Central; los registros libres usan tu propia estimación.</p>}
    </div>
  );
}
