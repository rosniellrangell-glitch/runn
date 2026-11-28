import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getUserBundle } from "@/lib/dal";
import type { PlanMealRow } from "@/lib/services/queries";
import { loadCatalog } from "@/lib/services/catalog";
import { substitutesFor, type Restrictions } from "@/lib/engine/meal-plan";
import type { Allergen } from "@/lib/engine/types";
import { Card, Notice } from "@/components/ui";
import { MealCheck, SwapButton } from "@/components/meal-actions";
import { es } from "@/lib/i18n/es";

export const metadata: Metadata = { title: "Comida" };

export default async function MealPage({ params }: { params: Promise<{ mealId: string }> }) {
  const { mealId } = await params;
  if (!z.uuid().safeParse(mealId).success) notFound();
  const { user, prefs } = await getUserBundle();
  const { data: meal } = await user.supabase.from("plan_meals").select("*").eq("id", mealId).maybeSingle<PlanMealRow>();
  if (!meal || !prefs) notFound();
  const catalog = await loadCatalog(user.supabase);
  const r: Restrictions = { allergies: prefs.allergies as Allergen[], intolerances: prefs.intolerances, excluded_foods: prefs.excluded_foods, style: prefs.style, budget: prefs.budget };
  const instructions = (await user.supabase.from("meal_templates").select("instructions, prep_minutes").eq("id", meal.template_id).maybeSingle()).data;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link href={`/plan?dia=${meal.day_index}`} className="text-sm text-mute hover:text-chalk">← {es.weekday[meal.day_index]}</Link>
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-mute">{es.slot[meal.slot]}{instructions && ` · ${instructions.prep_minutes} min`}</p>
          <h1 className="display mt-1 text-3xl font-extrabold sm:text-4xl">{meal.name}</h1>
        </div>
        <MealCheck id={meal.id} done={!!meal.completed_at} label={meal.name} />
      </header>

      <Card>
        <div className="grid grid-cols-4 gap-3 text-center">
          {([["kcal", meal.kcal], ["proteína", meal.protein_g], ["carbos", meal.carbs_g], ["grasas", meal.fat_g]] as const).map(([l, v]) => (
            <div key={l}><p className="display num text-2xl font-extrabold">{Math.round(Number(v))}</p><p className="text-xs text-mute">{l === "kcal" ? "kcal" : `g ${l}`}</p></div>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="font-semibold">Ingredientes</h2>
        <ul className="mt-4 divide-y divide-line">
          {meal.items.map((it) => {
            const subs = substitutesFor(it.food_id, it.grams, catalog.foods, r, meal.items.map((x) => x.food_id), 2);
            return (
              <li key={it.food_id} className="py-3">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="font-medium">{it.name}</p>
                  <p className="num shrink-0 text-sm">{it.grams} g <span className="text-faint">{es.basis[it.basis]}</span>{it.unit_label && <span className="text-mute"> · {it.unit_label}</span>}</p>
                </div>
                <p className="num mt-1 text-xs text-mute">{Math.round(it.kcal)} kcal · P {it.protein_g} · C {it.carbs_g} · G {it.fat_g}</p>
                {subs.length > 0 && <p className="mt-1 text-xs text-faint">Puedes cambiarlo por: {subs.map((s) => `${s.food.name_es} (${s.grams} g)`).join(" o ")}</p>}
              </li>
            );
          })}
        </ul>
      </Card>

      {instructions && (
        <Card>
          <h2 className="font-semibold">Preparación</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-mute">{instructions.instructions.map((s: string) => <li key={s}>{s}</li>)}</ol>
        </Card>
      )}

      {meal.alternatives.length > 0 && (
        <Card>
          <h2 className="font-semibold">Alternativas equivalentes</h2>
          <p className="mt-1 text-sm text-mute">Ajustadas a las mismas calorías y proteína aproximadas, para no salirte del objetivo del día.</p>
          <ul className="mt-4 flex flex-col gap-4">
            {meal.alternatives.map((a, i) => (
              <li key={a.template_id} className="rounded-2xl bg-raised p-4">
                <p className="font-medium">{a.name}</p>
                <p className="num mt-1 text-sm text-mute">{Math.round(a.kcal)} kcal · P {Math.round(a.protein_g)} g · {a.items.map((x) => `${x.name} ${x.grams} g`).join(", ")}</p>
                <div className="mt-3"><SwapButton id={meal.id} index={i} name={a.name} /></div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Notice>Si tienes alergias, revisa siempre la etiqueta de cada producto: las recetas no sustituyen esa comprobación.</Notice>
    </div>
  );
}
