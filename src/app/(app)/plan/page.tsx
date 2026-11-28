import type { Metadata } from "next";
import Link from "next/link";
import { getUserBundle } from "@/lib/dal";
import { getCurrentMealPlan, sumMacros, todayIndex } from "@/lib/services/queries";
import { ButtonLink, Card, EmptyState, cx } from "@/components/ui";
import { MealCheck, RegenerateButton } from "@/components/meal-actions";
import { es } from "@/lib/i18n/es";

export const metadata: Metadata = { title: "Plan de alimentación" };

export default async function PlanPage({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  const { user, prefs, profile } = await getUserBundle();
  const current = await getCurrentMealPlan(user.supabase, user.id);
  const today = todayIndex(profile.timezone);
  const { dia } = await searchParams;
  const day = Math.min(6, Math.max(0, Number.isFinite(Number(dia)) && dia !== undefined ? Number(dia) : today));

  if (!current) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="display text-3xl font-bold sm:text-4xl">Alimentación</h1>
        <EmptyState title="Todavía no hay menú" action={<RegenerateButton />}>Genera tu primer menú semanal.</EmptyState>
      </div>
    );
  }
  const { plan, meals } = current;
  const dayMeals = meals.filter((m) => m.day_index === day);
  const totals = sumMacros(dayMeals);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-3xl font-bold sm:text-4xl">Alimentación</h1>
          <p className="mt-2 text-mute">{prefs && es.style[prefs.style]} · objetivo estimado {plan.targets.kcal.toLocaleString("es")} kcal y {plan.targets.protein_g} g de proteína al día</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/plan/compras" variant="ghost">Lista de compras</ButtonLink>
          <RegenerateButton />
        </div>
      </header>

      <nav aria-label="Día de la semana" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {es.weekday.map((d, i) => (
          <Link key={d} href={`/plan?dia=${i}`} aria-current={i === day ? "page" : undefined}
            className={cx("flex h-14 min-w-14 flex-col items-center justify-center rounded-2xl px-3 text-sm", i === day ? "bg-accent text-on-accent font-semibold" : "bg-surface text-mute hover:text-chalk")}>
            <span>{d.slice(0, 3)}</span>{i === today && <span className="text-[10px]">hoy</span>}
          </Link>
        ))}
      </nav>

      <Card>
        <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          {([["Energía", `${Math.round(totals.kcal)} kcal`], ["Proteína", `${Math.round(totals.protein_g)} g`], ["Carbohidratos", `${Math.round(totals.carbs_g)} g`], ["Grasas", `${Math.round(totals.fat_g)} g`]] as const).map(([l, v]) => (
            <div key={l}><p className="text-mute">{l}</p><p className="num display mt-1 text-xl font-extrabold">{v}</p></div>
          ))}
        </div>
        <p className="mt-4 text-xs text-faint">Valores estimados a partir de tablas de composición (USDA FoodData Central). Pueden variar según marca, variedad y cocción.</p>
      </Card>

      <ul className="flex flex-col gap-3">
        {dayMeals.map((m) => (
          <li key={m.id}>
            <Card as="article" className="flex items-start gap-4">
              <MealCheck id={m.id} done={!!m.completed_at} label={m.name} />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-faint">{es.slot[m.slot]}</p>
                <Link href={`/plan/${m.id}`} className="mt-0.5 block font-semibold hover:text-accent-ink">{m.name}</Link>
                <p className="mt-2 text-sm text-mute">{m.items.map((i) => `${i.name} ${i.grams} g`).join(" · ")}</p>
                <p className="num mt-2 text-sm">{Math.round(m.kcal)} kcal · P {Math.round(m.protein_g)} g · C {Math.round(m.carbs_g)} g · G {Math.round(m.fat_g)} g</p>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
