import { ButtonLink, Logo, Track } from "@/components/ui";
import { computeEnergy } from "@/lib/engine/energy";
import { generateWeekPlan } from "@/lib/engine/meal-plan";
import { generateProgram } from "@/lib/engine/workout";
import { project } from "@/lib/engine/projection";
import { FOODS_BY_ID } from "@/lib/engine/data/foods";
import { MEAL_TEMPLATES } from "@/lib/engine/data/meal-templates";
import { EXERCISES } from "@/lib/engine/data/exercises";
import { es } from "@/lib/i18n/es";
import Link from "next/link";

// Perfil de muestra: el ejemplo se calcula con los mismos motores que usa la app.
function sample() {
  const energy = computeEnergy({
    age: 29, sex: "female", weight_kg: 68, height_cm: 166, goal: "recomposition",
    daily_activity: "light", sessions_per_week: 3, session_minutes: 50, style: "traditional",
  });
  const plan = generateWeekPlan({
    targets: energy.target, meals_per_day: 4, templates: MEAL_TEMPLATES, catalog: FOODS_BY_ID, seed: 11,
    restrictions: { allergies: [], intolerances: [], excluded_foods: [], style: "traditional", budget: "medium" },
  });
  const program = generateProgram({
    goal: "recomposition", experience: "beginner", training_days: [0, 2, 4], session_minutes: 50,
    location: "gym", equipment: [], limitations: [], exercises: EXERCISES,
  });
  const proj = project({ goal: "lose_fat", experience: "beginner", weight_kg: 84, target_weight_kg: 78, deficit_allowed: true });
  return { energy, day: plan.days[0], workout: program.days[0], proj };
}

export default function Landing() {
  const { energy, day, workout, proj } = sample();
  const lunch = day.meals.find((m) => m.slot === "lunch")!;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <header className="flex h-20 items-center justify-between">
        <Logo />
        <nav className="flex items-center gap-2">
          <ButtonLink href="/login" variant="quiet">Entrar</ButtonLink>
          <ButtonLink href="/registro">Empezar gratis</ButtonLink>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="grid gap-10 pb-20 pt-8 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:pt-16">
          <div>
            <h1 className="display text-[clamp(2.6rem,7vw,5.2rem)] font-extrabold">
              Entrena con plan.
              <br />
              Come con números claros.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-mute">
              RUNN arma tu rutina y tu menú de 7 días a partir de tus datos, y los ajusta cada semana según lo que registras.
              Sin fórmulas mágicas: estimaciones explicadas y cargas que suben cuando tú estás listo.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <ButtonLink href="/registro" size="lg">Prueba un mes gratis</ButtonLink>
              <p className="text-sm text-mute">Después, US$5 al mes. Cancelas desde tu perfil.</p>
            </div>
          </div>

          <div className="rounded-[1.75rem] bg-surface p-5 sm:p-7" aria-label="Ejemplo de un día en RUNN">
            <p className="text-xs text-faint">Ejemplo calculado para un perfil de muestra · Lunes</p>
            <div className="mt-4 flex items-end justify-between gap-4">
              <div>
                <p className="display num text-5xl font-extrabold">{day.totals.kcal.toLocaleString("es")}</p>
                <p className="mt-1 text-sm text-mute">kcal estimadas del día · objetivo {energy.target.kcal.toLocaleString("es")}</p>
              </div>
            </div>
            <div className="mt-5 space-y-3">
              {([
                ["Proteínas", day.totals.protein_g, energy.target.protein_g],
                ["Carbohidratos", day.totals.carbs_g, energy.target.carbs_g],
                ["Grasas", day.totals.fat_g, energy.target.fat_g],
              ] as const).map(([label, v, t]) => (
                <div key={label}>
                  <div className="mb-1.5 flex justify-between text-sm"><span>{label}</span><span className="num text-mute">{Math.round(v)} / {t} g</span></div>
                  <Track value={v} max={t} label={label} />
                </div>
              ))}
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-raised p-4">
                <p className="text-xs text-faint">{es.slot.lunch}</p>
                <p className="mt-1 font-semibold leading-snug">{lunch.name}</p>
                <p className="num mt-2 text-sm text-mute">{lunch.kcal} kcal · {lunch.protein_g} g proteína</p>
              </div>
              <div className="rounded-2xl bg-raised p-4">
                <p className="text-xs text-faint">Entreno · {workout.estimated_minutes} min</p>
                <p className="mt-1 font-semibold leading-snug">{workout.name}</p>
                <p className="mt-2 text-sm text-mute">{workout.exercises[0].name}: {workout.exercises[0].sets} × {workout.exercises[0].rep_min}–{workout.exercises[0].rep_max}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Cómo funciona: es una secuencia real */}
        <section className="border-t border-line py-20">
          <h2 className="display text-3xl font-extrabold sm:text-4xl">Así funciona</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Cuéntanos de ti", "Objetivo, experiencia, días libres, equipo, gustos y alergias. Cinco minutos."],
              ["Recibe tu semana", "Menú de 7 días con gramos y macros, lista de compras y rutina con series, repeticiones y descansos."],
              ["Registra lo que haces", "Pesos, repeticiones, comidas, agua y peso corporal. Corrige lo que quieras."],
              ["RUNN ajusta", "Sube cargas cuando completas el rango y revisa calorías con tu tendencia de dos semanas, no con un pesaje suelto."],
            ].map(([t, d], i) => (
              <li key={t}>
                <p className="display num text-5xl font-extrabold text-accent-ink">{i + 1}</p>
                <p className="mt-3 font-semibold">{t}</p>
                <p className="mt-2 text-sm leading-relaxed text-mute">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Honestidad en las proyecciones */}
        <section className="grid gap-10 border-t border-line py-20 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="display text-3xl font-extrabold sm:text-4xl">Plazos honestos, no promesas</h2>
            <p className="mt-5 max-w-lg leading-relaxed text-mute">
              Nadie puede garantizarte un cuerpo concreto en 30 días. RUNN te muestra tres escenarios con rangos aproximados y te dice cuánta
              incertidumbre hay. Cuando registras tus datos, la estimación se basa en tu ritmo real.
            </p>
          </div>
          <div className="rounded-[1.75rem] bg-surface p-6">
            <p className="text-sm text-mute">Ejemplo: de 84 a 78 kg</p>
            <div className="mt-5 space-y-5">
              {proj.weight!.scenarios.map((s) => {
                const max = Math.max(...proj.weight!.scenarios.map((x) => x.weeks));
                return (
                  <div key={s.label}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span>{s.label}</span>
                      <span className="num text-mute">≈ {s.weeks} semanas · {s.pct_per_week.toLocaleString("es")} %/sem</span>
                    </div>
                    <Track value={s.weeks} max={max} label={`${s.label}: ${s.weeks} semanas`} over={false} />
                  </div>
                );
              })}
            </div>
            <p className="mt-6 text-xs leading-relaxed text-faint">{proj.disclaimer}</p>
          </div>
        </section>

        {/* Precio */}
        <section className="border-t border-line py-20">
          <div className="mx-auto max-w-md rounded-[1.75rem] bg-surface p-8 text-center">
            <p className="font-semibold">RUNN Premium</p>
            <p className="display num mt-4 text-6xl font-extrabold">US$5<span className="text-xl text-mute">/mes</span></p>
            <p className="mt-3 text-sm text-mute">Primer mes gratis para cuentas nuevas. Te avisamos antes del primer cobro y cancelas en dos toques.</p>
            <ButtonLink href="/registro" size="lg" className="mt-7 w-full">Empezar mi mes gratis</ButtonLink>
          </div>
        </section>
      </main>

      <footer className="flex flex-col gap-4 border-t border-line py-10 text-sm text-faint sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl">RUNN ofrece orientación general de entrenamiento y alimentación. No sustituye el consejo de un médico, nutricionista o entrenador presencial.</p>
        <nav className="flex gap-5">
          <Link href="/legal/privacidad" className="hover:text-chalk">Privacidad</Link>
          <Link href="/legal/terminos" className="hover:text-chalk">Términos</Link>
        </nav>
      </footer>
    </div>
  );
}
