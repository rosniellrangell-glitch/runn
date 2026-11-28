# RUNN — Arquitectura técnica y plan de implementación

Documento vivo. Cada fase actualiza la sección **Estado** al final.

## 1. Decisiones de arquitectura

| Área | Decisión | Motivo |
|---|---|---|
| Frontend | **Next.js 16 (App Router) + TypeScript + React 19** | SSR para datos privados, Server Actions para mutaciones (las operaciones privilegiadas nunca salen del servidor), un solo despliegue. |
| Estilos | **Tailwind CSS v4** con tokens de diseño en `globals.css` (azul marino + acento azul `#2F6FED`, tipografía Plus Jakarta Sans e Inter; contrastes AA verificados) | Sistema de diseño propio sin dependencia de un kit de componentes genérico. |
| Backend / BD | **Supabase**: PostgreSQL + Auth + Storage privado | Row Level Security (RLS) nativa, auth con verificación de correo y recuperación de contraseña, buckets privados con URLs firmadas de corta duración. |
| Validación | **Zod** en servidor (y reutilizada en cliente) | Una sola fuente de verdad para las reglas de entrada. |
| Pagos | **Stripe Billing** (Checkout + Customer Portal + webhooks firmados) | No tocamos datos de tarjeta (PCI SAQ-A). Prueba gratuita de 30 días nativa. Disponible en EE. UU., UE, LatAm parcial: **verificar país de la entidad legal antes del lanzamiento** (Venezuela no está soportada como país de cuenta Stripe). |
| IA | **API de Claude** llamada solo desde el servidor | La clave nunca llega al navegador; el contexto del usuario se construye en servidor con sus datos autorizados; límites de uso por usuario y día. |
| Nutrición | Catálogo propio versionado (`foods`, `dataset_version`) con valores por 100 g tomados de **USDA FoodData Central (SR Legacy / Foundation)** | Valores trazables (`source`, `source_ref`). Cada alimento queda `reviewed=false` hasta revisión por un nutricionista. |
| Motor de planes | **Determinista y en TypeScript puro** (`src/lib/engine/*`), con pruebas | Los cálculos de calorías, macros, menús y rutinas no dependen de un LLM: son reproducibles, auditables y no inventan valores. La IA solo explica y responde. |
| Despliegue | Vercel o Netlify (Next.js) + Supabase Cloud | Ambos soportan Next 16. HTTPS/TLS obligatorio. |
| i18n | Textos centralizados en `src/lib/i18n/es.ts`, `locale` y `currency` en el perfil | Preparado para añadir idiomas y monedas sin reescribir pantallas. |

`cacheComponents` está desactivado: casi todas las pantallas leen la sesión y son dinámicas por usuario.

## 2. Estructura del proyecto

```
runn/
├─ docs/                      Arquitectura, seguridad, privacidad
├─ supabase/
│  ├─ migrations/             SQL versionado (tablas, índices, RLS, storage)
│  └─ seed/                   Catálogos: alimentos, plantillas de comidas, ejercicios
├─ src/
│  ├─ proxy.ts                (antes "middleware") refresco de sesión + redirecciones optimistas
│  ├─ app/
│  │  ├─ (marketing)/         Landing, términos, privacidad
│  │  ├─ (auth)/              Login, registro, recuperación
│  │  ├─ (app)/               Área privada: dashboard, plan, entreno, progreso, asistente, perfil…
│  │  ├─ admin/               Panel administrativo (rol verificado en servidor)
│  │  └─ api/                 Webhooks de Stripe, asistente (streaming)
│  ├─ components/             UI propia
│  └─ lib/
│     ├─ engine/              Motores puros: energía, menús, rutinas, progresión, proyección
│     ├─ supabase/            Clientes server/browser/admin
│     ├─ validation/          Esquemas Zod
│     └─ i18n/
└─ tests/                     Vitest (motores) + SQL de pruebas RLS
```

## 3. Modelo de datos (resumen)

Todas las tablas privadas tienen `user_id` y RLS `user_id = auth.uid()`.

- **Identidad**: `profiles`, `goals`, `nutrition_preferences`, `health_screening`, `consents` (append-only), `admin_users`.
- **Catálogos (lectura pública autenticada)**: `foods`, `meal_templates`, `exercises`.
- **Alimentación**: `meal_plans` → `plan_meals` (ítems con gramos y macros calculados); `food_logs`.
- **Entrenamiento**: `workout_programs` → `program_days` → `program_exercises`; `workout_sessions` → `set_logs`; `exercise_feedback`.
- **Progreso**: `body_metrics`, `daily_logs` (agua, sueño), `progress_photos` (metadatos; el archivo vive en el bucket privado `progress-photos/<user_id>/…`), `weekly_reviews`.
- **Comercial**: `subscriptions` (solo lectura para el usuario; escritura exclusiva del webhook con service role), `billing_events` (idempotencia), `trial_claims` (huella de tarjeta de Stripe para evitar pruebas duplicadas).
- **Comunicación**: `notifications`, `notification_prefs`, `announcements`.
- **Asistente**: `assistant_messages`, `ai_usage`.
- **Operación**: `audit_log`, `abuse_reports`, `data_requests`.

## 4. Seguridad (controles previstos)

- Auth de Supabase: hash de contraseñas (bcrypt) gestionado por el proveedor, verificación de correo, recuperación, límites de intentos (configurables en el panel de Supabase) + rate limiting propio en acciones sensibles.
- RLS en **todas** las tablas; catálogos con solo `select`. `subscriptions`/`billing_events` sin políticas de escritura para usuarios.
- `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ANTHROPIC_API_KEY`: solo variables de entorno del servidor, importadas desde módulos `server-only`.
- Fotografías: bucket privado, ruta con prefijo del `user_id`, URLs firmadas de 60 s, borrado definitivo (objeto + metadatos), consentimiento explícito previo, sin acceso administrativo.
- Webhooks Stripe: firma verificada con `constructEvent`, idempotencia por `event.id`, el estado de pago solo se escribe en servidor.
- Cabeceras: HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, CSP.
- Server Actions: Next valida el origen (protección CSRF); entradas validadas con Zod.
- Auditoría sin secretos ni datos de salud en claro.

Riesgos pendientes y controles no implementados se listan en el **Estado**.

## 5. Reglas del dominio (seguridad del usuario)

- Edad mínima de registro: **16 años**. De 16 a 17: sin déficit calórico (mantenimiento), sin proyecciones de pérdida de peso.
- Embarazo, lactancia, trastornos de la conducta alimentaria, diabetes con medicación, enfermedad renal o cardiovascular declarada → no se genera déficit, se muestra recomendación de consultar a un profesional.
- Déficit máximo 20 % del gasto estimado, nunca por debajo de un suelo (1.200 / 1.500 kcal según variable fisiológica) ni del metabolismo basal estimado.
- Ajuste semanal máximo ±150 kcal y solo con tendencia de peso de ≥ 2 semanas.
- Cargas: nunca un peso exacto inventado; carga inicial por RIR (repeticiones en reserva) y doble progresión.
- Proyecciones: rangos, tres escenarios, incertidumbre visible, nunca garantías ni imágenes de "antes/después" generadas.

## 6. Plan por fases

| Fase | Contenido |
|---|---|
| 1 | Arquitectura, sistema de diseño, estructura, landing |
| 2 | Auth (registro, login, verificación, recuperación), migraciones, RLS, proxy de sesión |
| 3 | Onboarding por pasos, perfil, evaluación inicial, consentimientos |
| 4 | Motores (energía, menús, rutinas) + pantallas de plan, comida, lista de compras, rutina, ejercicio |
| 5 | Registro de entrenos/comidas/peso, progresión automática, proyecciones, fotos privadas y comparador |
| 6 | Asistente IA con límites y guardas |
| 7 | Stripe: prueba de 30 días, US$5/mes, portal, webhooks, estados |
| 8 | Seguridad, pruebas, accesibilidad, rendimiento; panel admin |
| 9 | Despliegue, dominios, documentación legal, checklist de lanzamiento |

## 7. Estado (actualizado 2026-11-26)

### Fases 1–4: implementado y verificado

| Área | Estado | Verificación |
|---|---|---|
| Arquitectura, sistema de diseño, landing | ✅ | Build de producción; capturas móvil/escritorio sin desbordamiento |
| Esquema completo (30 tablas), índices, RLS en todas, bucket privado de fotos | ✅ | `npm run test:db` (Postgres 16) y `supabase start` (Postgres 17) |
| Registro con edad mínima (servidor + trigger SQL), consentimientos append-only | ✅ | `tests/sql/20_signup.sql`, E2E |
| Verificación de correo, login, recuperación de contraseña, cierre de sesión global | ✅ | E2E (registro → Mailpit → verificación) |
| Proxy de sesión (`getClaims`), DAL, redirección segura (`safeNext`) | ✅ | E2E |
| Onboarding por pasos (6), unidades kg/lb, consentimiento de salud explícito | ✅ | E2E |
| Motor de energía y macros con reglas de seguridad | ✅ | 8 pruebas unitarias |
| Generador de menús de 7 días, sustituciones, alternativas, lista de compras | ✅ | 13 pruebas + estadística sobre 1.620 días simulados |
| Generador de rutinas (división, equipo, nivel, limitaciones, duración) | ✅ | 9 pruebas |
| Progresión de cargas y de calorías, proyecciones con 3 escenarios | ✅ motor | 12 pruebas — **la revisión semanal automática que los aplica es Fase 5** |
| Pantallas: Hoy, plan semanal, comida, compras, entrenamiento, sesión, ejercicio, progreso (peso + gráfica + proyección), perfil | ✅ | E2E |

### Fase 5: implementado y verificado (2026-11-27)

| Área | Verificación |
|---|---|
| Modo entreno activo: series (peso, reps, RIR), temporizador de descanso con vibración, valoración por ejercicio, cierre con esfuerzo y recuperación | E2E |
| Progresión automática de cargas al cerrar la sesión (doble progresión + valoración) y resumen "para la próxima sesión" | E2E (20 kg × 12 → sube a 21 kg) |
| Diario: alimentos del catálogo (macros calculados en servidor), registro libre marcado como estimación propia, agua, sueño | E2E |
| Medidas corporales, corrección de pesajes, historial de sesiones | E2E |
| Racha de constancia (no penaliza el día en curso) | 3 pruebas unitarias |
| Revisión semanal: adherencia, RPE, recuperación, sueño, tendencia; ajuste ±100 kcal solo con ≥2 semanas de datos y ≥70 % de adherencia; acumulado limitado a ±400 kcal y nunca por debajo del mínimo seguro | 4 unitarias + E2E |
| Fotos privadas: consentimiento explícito, recodificación en el navegador (elimina EXIF/GPS), bucket privado, URLs firmadas de 2 min, comparador deslizante accesible con teclado, borrado definitivo de archivo y metadatos, retirar consentimiento borra todo | E2E + `tests/sql/30_phase5.sql` |
| Editar perfil y regenerar plan conservando cargas de trabajo | E2E |

Sin análisis de fotos por IA: no se implementa porque no aporta mediciones fiables; la app lo explica al usuario.

### Limitaciones conocidas

- El ajuste de menús optimiza calorías y proteína; carbohidratos y grasas pueden desviarse ±20 % en algunos días (se muestra en ámbar). Pendiente: ajuste de 3 factores.
- Catálogo nutricional (49 alimentos) con valores USDA marcados `reviewed=false`: **requiere revisión de un nutricionista antes del lanzamiento**.
- Ejercicios sin vídeo: falta contratar o producir material con licencia.
- Limitación de peticiones propia: solo en renovación de menú (5/día). Login y registro dependen de los límites de Supabase Auth. Pendiente un limitador distribuido (p. ej. Upstash) en Fase 8.
- Textos legales en borrador, pendientes de asesoría legal.

### Pendiente por fase

- **Fase 5**: ✅ completada. Pendiente menor: la revisión semanal se lanza con un botón; el aviso automático cada lunes llegará con las notificaciones (fase 8).
- **Fase 6**: asistente IA (API de Claude desde el servidor, contexto autorizado, límites diarios, guardas médicas).
- **Fase 7**: Stripe Billing (prueba 30 días, US$5/mes, Checkout, portal, webhooks firmados, `trial_claims`).
- **Fase 8**: panel de administración, exportación y eliminación de cuenta, notificaciones, CSP con nonces, limitador distribuido, auditoría, pruebas de seguridad.
- **Fase 9**: despliegue, dominio, plantillas de correo, legal definitivo.
