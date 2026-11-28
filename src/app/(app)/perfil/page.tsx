import type { Metadata } from "next";
import { getUserBundle } from "@/lib/dal";
import { signOut, signOutEverywhere } from "@/app/(auth)/actions";
import { Button, ButtonLink, Card, Notice } from "@/components/ui";
import { es } from "@/lib/i18n/es";

export const metadata: Metadata = { title: "Perfil" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ actualizado?: string }> }) {
  const { actualizado } = await searchParams;
  const { user, profile, goal, prefs } = await getUserBundle();
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="display text-3xl font-bold sm:text-4xl">Perfil</h1>
      {actualizado && <Notice title="Datos actualizados">Regeneramos tu rutina y tu menú con la nueva información.</Notice>}
      <Card>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          {([
            ["Nombre", profile.display_name || "—"],
            ["Correo", user.email ?? "—"],
            ["Altura", profile.height_cm ? `${profile.height_cm} cm` : "—"],
            ["Unidades", profile.unit_system === "metric" ? "kg · cm" : "lb · pies"],
            ["Objetivo", goal ? es.goal[goal.goal] : "—"],
            ["Nivel", goal ? es.experience[goal.experience] : "—"],
            ["Días", goal ? goal.training_days.map((d) => es.weekday[d]).join(", ") : "—"],
            ["Alimentación", prefs ? `${es.style[prefs.style]} · ${prefs.meals_per_day} comidas` : "—"],
            ["Alergias", prefs?.allergies.length ? prefs.allergies.map((a) => es.allergen[a as keyof typeof es.allergen]).join(", ") : "Ninguna"],
          ] as const).map(([k, v]) => (
            <div key={k}><dt className="text-faint">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>
          ))}
        </dl>
        <ButtonLink href="/bienvenida?editar=1" variant="ghost" className="mt-6">Editar mis datos</ButtonLink>
      </Card>
      <Notice>Suscripción y pagos, notificaciones, exportación de datos y eliminación de la cuenta se implementan en las fases 7 y 8.</Notice>
      <Card>
        <h2 className="font-semibold">Sesiones</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <form action={signOut}><Button variant="ghost" type="submit">Cerrar sesión</Button></form>
          <form action={signOutEverywhere}><Button variant="danger" type="submit">Cerrar sesión en todos los dispositivos</Button></form>
        </div>
      </Card>
    </div>
  );
}
