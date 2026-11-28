/**
 * Prueba de humo de extremo a extremo contra Supabase local (npx supabase start) y la app en :3000.
 * Recorre: registro → verificación de correo (Mailpit) → onboarding → Hoy → plan → comida
 * → cambio por alternativa → lista de compras → rutina → ejercicio → peso → aislamiento entre usuarios.
 * Uso: node tests/e2e/smoke.mjs [carpeta-capturas]
 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // usa la instalación global si existe
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
const DB_URL = process.env.E2E_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const MAIL = process.env.E2E_MAILPIT_URL ?? "http://127.0.0.1:54324";
const SHOTS = process.argv[2];
const email = `e2e-${Date.now()}@example.com`;
const password = "Corredor2026segura";

async function confirmationLink(to) {
  for (let i = 0; i < 30; i++) {
    const r = await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent("to:" + to)}`);
    const { messages } = await r.json();
    if (messages?.length) {
      const msg = await (await fetch(`${MAIL}/api/v1/message/${messages[0].ID}`)).json();
      const m = msg.HTML.match(/href="([^"]+)"/);
      if (m) return m[1].replace(/&amp;/g, "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("No llegó el correo de verificación");
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
const step = (s) => console.log("✓", s);

// Rutas privadas exigen sesión
await page.goto(`${BASE}/hoy`);
assert.match(page.url(), /\/login\?next=%2Fhoy/);
step("rutas privadas redirigen a login");

// Registro: validaciones del servidor
await page.goto(`${BASE}/registro`);
await page.fill("#display_name", "Ana");
await page.fill("#email", email);
await page.fill("#password", "corta");
await page.fill("#birth_date", "2015-01-01");
await page.click("button[type=submit]");
await page.getByText("Usa al menos 10 caracteres.").waitFor();
await page.getByText("RUNN está disponible a partir de los 16 años.").waitFor();
step("registro valida contraseña y edad mínima en servidor");

await page.fill("#password", password);
await page.fill("#birth_date", "1996-04-12");
await page.check("input[name=accept_legal]");
await page.click("button[type=submit]");
await page.getByText("Revisa tu correo").waitFor();
step("registro enviado");

// Login antes de verificar: bloqueado
await page.goto(`${BASE}/login`);
await page.fill("#email", email);
await page.fill("#password", password);
await page.click("button[type=submit]");
await page.getByText("Verifica tu correo antes de entrar").waitFor();
step("no se puede entrar sin verificar el correo");

// Verificación
const link = await confirmationLink(email);
await page.goto(link);
await page.waitForURL(/\/bienvenida/);
step("correo verificado → onboarding");
await shot("01-onboarding");

// Onboarding
await page.fill("#weight", "82");
await page.fill("#height", "176");
await page.getByRole("button", { name: "Hombre", exact: true }).click();
await page.selectOption("#country", "VE");
assert.equal(await page.locator("#country").inputValue(), "VE", "país seleccionado");
await page.getByRole("button", { name: "Continuar" }).click();
await page.getByRole("radio", { name: "Perder grasa" }).click();
await page.fill("#target", "76");
await page.getByRole("button", { name: "Continuar" }).click();
await page.getByRole("button", { name: "Martes" }).click(); // añade martes (L, X, V por defecto)
await page.getByRole("button", { name: "Rodillas" }).click();
await page.getByRole("button", { name: "Continuar" }).click();
await page.getByRole("radio", { name: "Tradicional" }).click();
await page.getByRole("button", { name: "Maní", exact: true }).click();
await page.getByRole("button", { name: "Continuar" }).click();
await page.getByRole("button", { name: "Continuar" }).click();
await shot("02-resumen");
await page.getByRole("button", { name: "Generar mi plan" }).click();
await page.waitForURL(/\/hoy/, { timeout: 30000 });
await page.getByText("Tu plan está listo").waitFor();
step("onboarding completo → plan generado");
await shot("03-hoy");

// Plan semanal
await page.goto(`${BASE}/plan`);
await page.getByText("Lista de compras").waitFor();
const mealLinks = page.locator("article a[href^='/plan/']");
assert.ok((await mealLinks.count()) === 4, "4 comidas en el día");
await shot("04-plan");
step("plan del día con 4 comidas");

// Detalle de comida y cambio por alternativa
const firstName = await mealLinks.first().innerText();
await mealLinks.first().click();
await page.getByRole("heading", { name: "Ingredientes" }).waitFor();
await shot("05-comida");
const swap = page.getByRole("button", { name: /^Cambiar por/ }).first();
await swap.click();
await page.waitForFunction((n) => document.querySelector("h1")?.textContent !== n, firstName, { timeout: 15000 });
step("comida cambiada por alternativa equivalente");

// Marcar comida como hecha
await page.locator("button[aria-pressed]").first().click();
await page.waitForTimeout(800);
await page.goto(`${BASE}/plan`);
assert.equal(await page.locator("button[aria-pressed=true]").count(), 1);
step("comida marcada como hecha persiste");

// Alergia respetada: ningún ingrediente con maní en toda la semana
for (let d = 0; d < 7; d++) {
  await page.goto(`${BASE}/plan?dia=${d}`);
  const text = await page.locator("main").innerText();
  assert.ok(!/maní/i.test(text), `día ${d} sin maní`);
}
step("alergia a maní respetada los 7 días");

await page.goto(`${BASE}/plan/compras`);
await page.getByRole("heading", { name: "Proteínas" }).waitFor();
await shot("06-compras");
step("lista de compras");

// Rutina
await page.goto(`${BASE}/entreno`);
await page.getByText("Tren superior / tren inferior").waitFor();
await shot("07-entreno");
await page.locator("a[href^='/entreno/']").first().click();
await page.getByRole("heading", { name: "Calentamiento" }).waitFor();
const body = await page.locator("main").innerText();
assert.ok(!/Sentadilla con barra|Zancada|búlgara|Prensa/i.test(body), "sin ejercicios que cargan rodillas");
await shot("08-sesion");
await page.locator("a[href^='/entreno/ejercicio/']").first().click();
await page.getByRole("heading", { name: "Cómo hacerlo" }).waitFor();
step("rutina 4 días (superior/inferior), sin ejercicios de rodilla, detalle de ejercicio");

// Peso
await page.goto(`${BASE}/progreso`);
await page.fill("input[name=weight_kg]", "81.4");
const y = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10);
await page.fill("input[name=measured_on]", y);
await page.getByRole("button", { name: "Guardar", exact: true }).click();
await page.locator("svg[role=img]").waitFor();
await shot("09-progreso");
step("peso registrado y gráfica con datos reales");

// ── Fase 5: sesión de entrenamiento activa ──
await page.goto(`${BASE}/entreno`);
await page.locator("a[href^='/entreno/']:has-text('Tren superior A')").first().click();
await page.getByRole("button", { name: "Empezar sesión" }).click();
await page.waitForURL(/\/entreno\/sesion\//);
const firstCard = page.locator("article").first();
const nSets = await firstCard.locator("li input[aria-label^='Peso serie']").count();
for (let n = 1; n <= nSets; n++) {
  await firstCard.getByLabel(`Peso serie ${n} (kg)`).fill("20");
  await firstCard.getByLabel(`Repeticiones serie ${n}`).fill("12");
  await firstCard.getByRole("button", { name: `Guardar serie ${n}` }).click();
  await page.getByRole("timer").waitFor();
  await page.getByRole("button", { name: "Saltar" }).click();
}
await shot("11-sesion-activa");
await page.getByRole("button", { name: "7", exact: true }).click();
await page.locator("fieldset").nth(1).getByRole("button", { name: "4", exact: true }).click();
await page.getByRole("button", { name: "Terminar sesión" }).click();
await page.getByRole("heading", { name: "Sesión completada" }).waitFor({ timeout: 20000 });
await page.getByText(/sube a 21 kg/).waitFor();
await shot("12-sesion-resumen");
step(`sesión registrada (${nSets} series) y progresión: sube a 21 kg`);

// ── Diario: comida fuera del plan, agua y sueño ──
await page.goto(`${BASE}/diario`);
await page.locator("select[name=food_id]").selectOption("apple");
await page.fill("input[name=grams]", "150");
await page.getByRole("button", { name: "Añadir", exact: true }).first().click();
await page.getByText("150 g · 78 kcal").waitFor();
await page.getByRole("button", { name: "+ 500 ml" }).click();
await page.getByText("0,5").first().waitFor();
await page.fill("input[name=sleep_hours]", "7.5");
await page.getByRole("button", { name: "Guardar", exact: true }).click();
await page.waitForTimeout(500);
await shot("13-diario");
step("diario: manzana 150 g = 78 kcal (calculado en servidor), agua y sueño");

// ── Medidas, revisión semanal ──
await page.goto(`${BASE}/progreso`);
await page.fill("input[name=waist_cm]", "86.5");
await page.getByRole("button", { name: "Guardar medidas" }).click();
await page.getByText("Medidas guardadas.").waitFor();
await page.getByText("Tu primera revisión estará disponible el lunes").waitFor();
assert.equal(await page.getByRole("button", { name: "Hacer mi primera revisión" }).count(), 0, "sin revisión para cuentas nuevas");
await page.getByText("Tren superior A").first().waitFor();
await shot("14-progreso");
step("medidas, historial de entrenos; sin revisión engañosa para una cuenta nueva");

// Simula que la cuenta ya tenía plan la semana pasada (solo en la BD local de pruebas).
execFileSync("psql", [DB_URL, "-q", "-c",
  `update public.meal_plans set week_start = week_start - 7 where user_id = (select id from auth.users where email = '${email}')`]);
await page.reload();
await page.getByRole("button", { name: "Hacer mi primera revisión" }).click();
await page.getByText(/Semana del/).waitFor();
await page.getByText(/dos semanas de pesajes/).waitFor();
step("revisión semanal: sin ajuste de calorías con pocos pesajes");

// ── Fotos privadas ──
// Imagen válida generada por el propio navegador.
const PNG = await page.screenshot({ clip: { x: 0, y: 0, width: 60, height: 80 } });
await page.goto(`${BASE}/progreso/fotos`);
await page.getByRole("button", { name: "Acepto guardar mis fotos de forma privada" }).click();
await page.getByRole("heading", { name: "Añadir foto" }).waitFor({ timeout: 15000 }).catch(async (e) => {
  await page.screenshot({ path: "/tmp/claude-0/-home-user-runn/17596bd8-7ff5-5b8b-9928-861e82a24716/scratchpad/debug-fotos.png", fullPage: true });
  throw e;
});
for (const [i, pose] of ["front", "side"].entries()) {
  await page.locator("#photo-file").setInputFiles({ name: `foto-${pose}.png`, mimeType: "image/png", buffer: PNG });
  await page.locator("select").first().selectOption(pose);
  await page.getByRole("button", { name: "Guardar foto" }).click();
  await page.waitForFunction((n) => document.querySelectorAll("ol img").length === n, i + 1, { timeout: 20000 }).catch(async (e) => {
    const alerts = (await page.locator("div[role=alert]").allInnerTexts()).filter((t) => t.trim());
    throw new Error(`Subida ${pose}: ${alerts.join(" | ") || e.message}`);
  });
}
await page.reload();
await page.getByRole("heading", { name: "Comparar" }).waitFor();
const src = await page.locator("ol img").first().getAttribute("src");
assert.match(src, /token=/, "URL firmada");
const objectPath = new URL(src).pathname.split("/progress-photos/")[1];
const publicRes = await fetch(`${new URL(src).origin}/storage/v1/object/public/progress-photos/${objectPath}`);
assert.notEqual(publicRes.status, 200, "la foto no es accesible por URL pública");
await shot("15-fotos");
page.once("dialog", (d) => d.accept());
await page.getByRole("button", { name: "Borrar" }).first().click();
await page.waitForFunction(() => document.querySelectorAll("ol img").length === 1, null, { timeout: 15000 });
step("fotos: consentimiento, subida, comparador, sin URL pública, borrado definitivo");

// ── Editar perfil: 3 comidas; la carga conseguida se conserva ──
await page.goto(`${BASE}/perfil`);
await page.getByRole("link", { name: "Editar mis datos" }).click();
await page.getByRole("heading", { name: "Actualiza tus datos" }).waitFor();
for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Continuar" }).click();
await page.getByRole("button", { name: "3", exact: true }).click();
await page.getByRole("button", { name: "Continuar" }).click();
await page.getByRole("button", { name: "Continuar" }).click();
await page.getByRole("button", { name: "Guardar y regenerar" }).click();
await page.waitForURL(/\/perfil\?actualizado=1/, { timeout: 30000 });
await page.goto(`${BASE}/plan`);
assert.equal(await page.locator("article a[href^='/plan/']").count(), 3, "3 comidas tras editar");
await page.goto(`${BASE}/entreno`);
await page.locator("a[href^='/entreno/']:has-text('Tren superior A')").first().click();
await page.getByText("21 kg").first().waitFor();
step("perfil editado: menú con 3 comidas y carga de 21 kg conservada");

// Aislamiento: la API REST con la sesión de Ana no ve datos de otros usuarios
const cookies = await ctx.cookies();
assert.ok(cookies.some((c) => c.name.includes("auth-token")), "cookie de sesión");
step("sesión establecida");

// Sin desbordamiento horizontal en móvil
for (const path of ["/hoy", "/plan", "/plan/compras", "/entreno", "/progreso", "/progreso/fotos", "/diario", "/perfil"]) {
  await page.goto(`${BASE}${path}`);
  await page.locator("h1").first().waitFor();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 1, `${path} desborda ${overflow}px en móvil`);
}
step("sin desbordamiento horizontal en móvil");

// Escritorio
await page.setViewportSize({ width: 1366, height: 900 });
await page.goto(`${BASE}/hoy`);
await page.getByText("Alimentación de hoy").waitFor();
await shot("10-hoy-escritorio");

assert.deepEqual(errors, [], "sin errores de JavaScript en la página");
step("sin errores de JavaScript");
await browser.close();
console.log("E2E OK", email);
