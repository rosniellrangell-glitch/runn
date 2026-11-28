import type { Metadata } from "next";
import Link from "next/link";
import { getUserBundle } from "@/lib/dal";
import { getCurrentMealPlan } from "@/lib/services/queries";
import { loadCatalog } from "@/lib/services/catalog";
import { shoppingList } from "@/lib/engine/meal-plan";
import { Card, EmptyState } from "@/components/ui";
import { es } from "@/lib/i18n/es";

export const metadata: Metadata = { title: "Lista de compras" };

const GROUP: Record<string, string> = { protein: "Proteínas", dairy_drink: "Lácteos y bebidas", legume: "Legumbres", starch: "Cereales y tubérculos", veg: "Verduras", fruit: "Frutas y dulces", fat: "Grasas y frutos secos" };

export default async function ShoppingPage() {
  const { user } = await getUserBundle();
  const current = await getCurrentMealPlan(user.supabase, user.id);
  if (!current) return <EmptyState title="Sin menú">Genera tu menú para ver la lista de compras.</EmptyState>;
  const catalog = await loadCatalog(user.supabase);
  const list = shoppingList(current.meals, catalog.foods);
  const groups = [...new Set(list.map((l) => l.group))];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link href="/plan" className="text-sm text-mute hover:text-chalk">← Alimentación</Link>
      <header>
        <h1 className="display text-3xl font-bold sm:text-4xl">Lista de compras</h1>
        <p className="mt-2 text-mute">Cantidades totales para los 7 días. Los granos y legumbres van en seco; las carnes y verduras, en crudo.</p>
      </header>
      {groups.map((g) => (
        <Card key={g}>
          <h2 className="font-semibold">{GROUP[g] ?? g}</h2>
          <ul className="mt-3 divide-y divide-line">
            {list.filter((l) => l.group === g).map((l) => (
              <li key={l.food_id} className="flex items-baseline justify-between gap-4 py-2.5">
                <label className="flex min-w-0 items-center gap-3">
                  <input type="checkbox" className="size-5 accent-[var(--accent)]" />
                  <span>{l.name}</span>
                </label>
                <span className="num max-w-[50%] text-right text-sm text-mute">
                  {l.grams >= 1000 ? `${(l.grams / 1000).toLocaleString("es", { maximumFractionDigits: 2 })} kg` : `${l.grams} g`} {es.basis[l.basis]}
                  {l.units && ` · ${l.units}`}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}
