#!/usr/bin/env node
/**
 * Crea o actualiza .env.local con los datos del Supabase LOCAL (npx supabase start).
 * Funciona en Windows, macOS y Linux. No muestra claves por pantalla.
 * Conserva cualquier otra variable que ya tengas en .env.local (por ejemplo ANTHROPIC_API_KEY).
 */
import { execSync } from "node:child_process";
import { existsSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";

const FILE = ".env.local";
const fail = (msg) => { console.error(`\n✖ ${msg}\n`); process.exit(1); };

// 1. Si .env.local es una carpeta (creada por error), se aparta sin borrar nada.
if (existsSync(FILE) && statSync(FILE).isDirectory()) {
  const moved = `${FILE}.carpeta-antigua-${Date.now()}`;
  renameSync(FILE, moved);
  console.log(`• ${FILE} era una carpeta: la renombré a ${moved}`);
}

// 2. Leer los datos del Supabase local.
let raw;
try {
  raw = execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
} catch {
  fail("No pude leer Supabase. Abre Docker Desktop, ejecuta \"npx supabase start\" y vuelve a intentarlo.");
}
let status;
try {
  status = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
} catch {
  fail("La respuesta de \"npx supabase status\" no tiene el formato esperado. Ejecuta \"npx supabase start\" primero.");
}
const values = {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: status.ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: status.SERVICE_ROLE_KEY,
};
for (const [k, v] of Object.entries(values)) if (!v) fail(`Supabase no devolvió ${k}. ¿Está arrancado? Ejecuta "npx supabase start".`);

// 3. Fusionar con lo que ya hubiera (copia de seguridad incluida).
const kept = [];
if (existsSync(FILE)) {
  const old = readFileSync(FILE, "utf8");
  writeFileSync(`${FILE}.bak`, old);
  for (const line of old.split(/\r?\n/)) {
    const key = line.split("=")[0]?.trim();
    if (line.trim() && !(key in values)) kept.push(line.trim());
  }
}
const body = [...Object.entries(values).map(([k, v]) => `${k}=${v}`), ...kept].join("\n") + "\n";
writeFileSync(FILE, body, { encoding: "utf8" });

console.log(`\n✔ ${FILE} listo con tu Supabase local (${values.NEXT_PUBLIC_SUPABASE_URL}).`);
if (kept.length) console.log(`  Conservé ${kept.length} línea(s) que ya tenías.`);
console.log("  Ahora reinicia la app: Ctrl + C y luego npm run dev\n");
