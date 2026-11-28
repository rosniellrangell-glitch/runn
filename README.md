# RUNN

Entrenador personal y guía de alimentación: rutinas y menús de 7 días personalizados, seguimiento y proyecciones honestas.

Stack: **Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres + Auth + Storage) · Zod · Vitest**.
Decisiones de arquitectura y plan por fases: [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

## Requisitos

- Node.js 20.9 o superior
- Para desarrollo local con base de datos: Docker (Supabase local) **o** un proyecto en [supabase.com](https://supabase.com)

## Puesta en marcha (local, con Supabase en Docker)

```bash
npm install
npx supabase start        # aplica migraciones y la semilla del catálogo
npm run setup:env         # crea .env.local con los datos de tu Supabase local
```

`setup:env` funciona en Windows, macOS y Linux, no muestra claves por pantalla y conserva otras variables que ya tengas en `.env.local`.

```bash
npm run dev               # http://localhost:3000
```

Los correos de verificación y recuperación se ven en el buzón de pruebas: http://127.0.0.1:54324

## Con un proyecto de Supabase en la nube

1. Crea el proyecto y enlázalo: `npx supabase link --project-ref <ref>`.
2. Aplica el esquema: `npx supabase db push`.
3. Carga el catálogo: ejecuta `supabase/seed/catalog.sql` en el editor SQL (o `psql`).
4. En *Authentication → URL Configuration* define `Site URL` y añade `https://tu-dominio/auth/confirm` a las URLs de redirección.
5. Activa *Confirm email*, contraseña mínima de 10 caracteres con letras y números, y revisa los límites de *Rate Limits*.
6. Configura las variables de entorno en tu plataforma de despliegue (nunca en el código).

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm run preview` | Compila y arranca en modo producción (recomendado para probar; no depende del canal de recarga en caliente) |
| `npm test` | Pruebas de los motores (energía, menús, rutinas, progresión, proyección) |
| `npm run test:db` | Aplica migraciones en un Postgres temporal y prueba RLS, alta y consentimientos |
| `npm run setup:env` | Crea o actualiza `.env.local` desde el Supabase local |
| `npm run db:seed:generate` | Regenera `supabase/seed/catalog.sql` desde los catálogos TypeScript |
| `npm run typecheck` / `npm run lint` | Tipos y lint |

## Estructura

```
src/lib/engine/     Motores puros y deterministas (sin red, con pruebas)
src/lib/services/   Persistencia de planes y consultas (servidor)
src/lib/dal.ts      Identidad verificada del usuario (getClaims)
src/app/(app)/      Área privada · (auth) acceso · (onboarding) bienvenida · (marketing) landing y legal
supabase/           Migraciones, semilla y configuración local
tests/              Unitarias (Vitest) y SQL (RLS)
```
