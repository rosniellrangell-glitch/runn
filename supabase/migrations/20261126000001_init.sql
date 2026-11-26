-- RUNN · Esquema inicial
-- Principios: RLS en todas las tablas, mínimo privilegio, catálogos de solo lectura,
-- estados de pago escritos exclusivamente por el servidor (service role).

create extension if not exists pgcrypto;

-- ───────────────────────── Tipos ─────────────────────────
create type public.goal_type as enum ('gain_muscle','lose_fat','recomposition','endurance','maintain');
create type public.experience_level as enum ('beginner','intermediate','advanced');
create type public.training_location as enum ('gym','home','outdoor');
create type public.unit_system as enum ('metric','imperial');
create type public.physio_sex as enum ('female','male');
create type public.diet_style as enum ('balanced','budget','high_protein','traditional','vegetarian','lactose_free');
create type public.budget_level as enum ('low','medium','high');
create type public.meal_slot as enum ('breakfast','snack_am','lunch','snack_pm','dinner');
create type public.consent_kind as enum ('terms','privacy','health_data','photo_storage','photo_ai','auto_renewal','marketing');
create type public.photo_pose as enum ('front','side','back');
create type public.exercise_feedback_kind as enum ('too_easy','too_hard','uncomfortable');
create type public.subscription_status as enum ('none','trialing','active','past_due','canceled','unpaid','incomplete','incomplete_expired','paused');

-- ───────────────────────── Utilidades ─────────────────────────
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ───────────────────────── Administración ─────────────────────────
create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','content','support')),
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
-- Sin políticas: solo service role. is_admin() se usa en políticas de catálogo.

create or replace function public.is_admin(required text default null) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid() and (required is null or role = required or role = 'admin')
  );
$$;
revoke all on function public.is_admin(text) from public;
grant execute on function public.is_admin(text) to authenticated;

-- ───────────────────────── Perfil ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  birth_date date check (birth_date > date '1900-01-01'),
  sex public.physio_sex,                                  -- opcional
  height_cm numeric(5,1) check (height_cm between 100 and 250),
  unit_system public.unit_system not null default 'metric',
  country char(2),
  locale text not null default 'es',
  currency char(3) not null default 'USD',
  timezone text not null default 'UTC',
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- Crear perfil vacío al registrarse.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'display_name', ''), 40));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal public.goal_type not null,
  experience public.experience_level not null,
  training_days smallint[] not null check (cardinality(training_days) between 1 and 7),
  session_minutes smallint not null check (session_minutes between 15 and 180),
  location public.training_location not null,
  equipment text[] not null default '{}',
  limitations text[] not null default '{}',               -- p. ej. 'knee','lower_back','shoulder'
  daily_activity text not null default 'light' check (daily_activity in ('sedentary','light','moderate','high')),
  target_weight_kg numeric(5,1) check (target_weight_kg between 30 and 300),
  expectations text check (char_length(expectations) <= 500),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index goals_one_active on public.goals(user_id) where active;

create table public.nutrition_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  style public.diet_style not null default 'balanced',
  meals_per_day smallint not null default 4 check (meals_per_day between 3 and 5),
  allergies text[] not null default '{}',                 -- claves de alérgenos del catálogo
  intolerances text[] not null default '{}',
  excluded_foods text[] not null default '{}',            -- ids de foods
  favorite_foods text[] not null default '{}',
  budget public.budget_level not null default 'medium',
  updated_at timestamptz not null default now()
);
create trigger nutrition_prefs_touch before update on public.nutrition_preferences for each row execute function public.touch_updated_at();

-- Datos de salud (sensibles). Solo con consentimiento health_data.
create table public.health_screening (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pregnant_or_lactating boolean not null default false,
  conditions text[] not null default '{}',               -- 'eating_disorder','diabetes_meds','kidney','cardiac','hypertension'
  injury_notes text check (char_length(injury_notes) <= 500),
  updated_at timestamptz not null default now()
);

create table public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind public.consent_kind not null,
  granted boolean not null,
  document_version text not null,
  created_at timestamptz not null default now()
);
create index consents_user_kind on public.consents(user_id, kind, created_at desc);

-- ───────────────────────── Catálogos ─────────────────────────
create table public.foods (
  id text primary key,                                    -- slug estable, p. ej. 'egg_whole'
  name_es text not null,
  category text not null,
  basis text not null check (basis in ('raw','cooked','as_sold')),
  kcal numeric(6,1) not null check (kcal >= 0),           -- por 100 g
  protein_g numeric(5,1) not null check (protein_g >= 0),
  carbs_g numeric(5,1) not null check (carbs_g >= 0),
  fat_g numeric(5,1) not null check (fat_g >= 0),
  fiber_g numeric(5,1) not null default 0,
  unit_name text,                                         -- 'unidad', 'rebanada'
  unit_grams numeric(6,1),
  allergens text[] not null default '{}',
  tags text[] not null default '{}',                      -- 'vegetarian','lactose','animal','budget'
  cost_tier smallint not null default 2 check (cost_tier between 1 and 3),
  source text not null,
  source_ref text,
  dataset_version text not null,
  reviewed boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.meal_templates (
  id text primary key,
  name_es text not null,
  slots public.meal_slot[] not null,
  styles public.diet_style[] not null default '{}',
  prep_minutes smallint not null,
  instructions text[] not null,
  items jsonb not null,                                   -- [{food_id, grams, scalable}]
  image_url text,
  active boolean not null default true,
  dataset_version text not null
);

create table public.exercises (
  slug text primary key,
  name_es text not null,
  primary_muscles text[] not null,
  secondary_muscles text[] not null default '{}',
  equipment text[] not null,
  pattern text not null,
  difficulty smallint not null check (difficulty between 1 and 3),
  stresses text[] not null default '{}',                  -- zonas exigidas: 'knee','lower_back','shoulder'
  timed boolean not null default false,                   -- se prescribe por tiempo, no por repeticiones
  cues text[] not null default '{}',
  common_errors text[] not null default '{}',
  alternatives text[] not null default '{}',
  media_url text,
  media_license text,
  active boolean not null default true
);

-- ───────────────────────── Alimentación ─────────────────────────
create table public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  targets jsonb not null,                                  -- kcal y macros diarios estimados
  engine_version text not null,
  seed integer not null,
  created_at timestamptz not null default now(),
  unique (user_id, week_start, seed)
);
create index meal_plans_user_week on public.meal_plans(user_id, week_start desc);

create table public.plan_meals (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.meal_plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day_index smallint not null check (day_index between 0 and 6),
  slot public.meal_slot not null,
  template_id text not null references public.meal_templates(id),
  name text not null,
  items jsonb not null,                                    -- [{food_id, name, grams, basis, kcal, protein_g, carbs_g, fat_g}]
  kcal numeric(6,1) not null,
  protein_g numeric(5,1) not null,
  carbs_g numeric(5,1) not null,
  fat_g numeric(5,1) not null,
  alternatives jsonb not null default '[]',
  completed_at timestamptz,
  unique (plan_id, day_index, slot)
);
create index plan_meals_user on public.plan_meals(user_id, plan_id);

create table public.food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  plan_meal_id uuid references public.plan_meals(id) on delete set null,
  food_id text references public.foods(id),
  label text not null check (char_length(label) <= 120),
  grams numeric(6,1) check (grams > 0 and grams <= 5000),
  kcal numeric(6,1) not null check (kcal >= 0),
  protein_g numeric(5,1) not null default 0,
  carbs_g numeric(5,1) not null default 0,
  fat_g numeric(5,1) not null default 0,
  created_at timestamptz not null default now()
);
create index food_logs_user_date on public.food_logs(user_id, log_date);

-- ───────────────────────── Entrenamiento ─────────────────────────
create table public.workout_programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  split text not null,
  engine_version text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index workout_programs_one_active on public.workout_programs(user_id) where active;

create table public.program_days (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.workout_programs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  position smallint not null,
  weekday smallint not null check (weekday between 0 and 6),   -- 0 = lunes
  name text not null,
  warmup text[] not null default '{}'
);
create index program_days_program on public.program_days(program_id, position);

create table public.program_exercises (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.program_days(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  position smallint not null,
  exercise_slug text not null references public.exercises(slug),
  sets smallint not null check (sets between 1 and 8),
  rep_min smallint not null check (rep_min between 1 and 50),
  rep_max smallint not null check (rep_max >= rep_min),
  duration_seconds smallint,
  rest_seconds smallint not null check (rest_seconds between 15 and 300),
  target_rir smallint not null check (target_rir between 0 and 5),
  load_kg numeric(6,2) check (load_kg >= 0),              -- carga de trabajo actual, la fija el usuario o la progresión
  load_guidance text not null
);
create index program_exercises_day on public.program_exercises(day_id, position);

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  program_day_id uuid references public.program_days(id) on delete set null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  session_rpe smallint check (session_rpe between 1 and 10),
  recovery smallint check (recovery between 1 and 5),
  notes text check (char_length(notes) <= 1000),
  check (ended_at is null or ended_at >= started_at)
);
create index workout_sessions_user on public.workout_sessions(user_id, started_at desc);

create table public.set_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_slug text not null references public.exercises(slug),
  set_number smallint not null check (set_number between 1 and 20),
  weight_kg numeric(6,2) check (weight_kg >= 0 and weight_kg <= 1000),
  reps smallint check (reps between 0 and 100),
  duration_seconds smallint,
  rir smallint check (rir between 0 and 10),
  created_at timestamptz not null default now()
);
create index set_logs_user_exercise on public.set_logs(user_id, exercise_slug, created_at desc);

create table public.exercise_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_slug text not null references public.exercises(slug),
  feedback public.exercise_feedback_kind not null,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Progreso ─────────────────────────
create table public.body_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  measured_on date not null,
  weight_kg numeric(5,1) check (weight_kg between 25 and 400),
  waist_cm numeric(5,1) check (waist_cm between 30 and 250),
  hip_cm numeric(5,1) check (hip_cm between 30 and 250),
  chest_cm numeric(5,1) check (chest_cm between 30 and 250),
  arm_cm numeric(5,1) check (arm_cm between 10 and 100),
  thigh_cm numeric(5,1) check (thigh_cm between 20 and 150),
  created_at timestamptz not null default now(),
  unique (user_id, measured_on)
);

create table public.daily_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  water_ml integer not null default 0 check (water_ml between 0 and 15000),
  sleep_hours numeric(3,1) check (sleep_hours between 0 and 24),
  primary key (user_id, log_date)
);

create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  pose public.photo_pose not null,
  taken_on date not null,
  created_at timestamptz not null default now(),
  check (storage_path like user_id::text || '/%')
);
create index progress_photos_user on public.progress_photos(user_id, taken_on desc);

create table public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  summary jsonb not null,
  adjustments jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (user_id, week_start)
);

-- ───────────────────────── Suscripción ─────────────────────────
create table public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status public.subscription_status not null default 'none',
  price_id text,
  trial_end timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.billing_events (
  stripe_event_id text primary key,
  type text not null,
  user_id uuid references auth.users(id) on delete set null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

create table public.trial_claims (
  card_fingerprint text primary key,                        -- huella opaca de Stripe, no es el número de tarjeta
  user_id uuid references auth.users(id) on delete set null,
  claimed_at timestamptz not null default now()
);

-- ───────────────────────── Comunicación y asistente ─────────────────────────
create table public.notification_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  workout_reminders boolean not null default true,
  meal_reminders boolean not null default false,
  weekly_summary boolean not null default true,
  reminder_time time not null default '08:00',
  paused_until date
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user on public.notifications(user_id, created_at desc);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null
);

create table public.assistant_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) <= 8000),
  created_at timestamptz not null default now()
);
create index assistant_messages_user on public.assistant_messages(user_id, created_at desc);

create table public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  requests integer not null default 0,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  primary key (user_id, day)
);

-- ───────────────────────── Operación ─────────────────────────
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  target text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.abuse_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  category text not null,
  details text check (char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open','reviewing','closed')),
  created_at timestamptz not null default now()
);

create table public.data_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('export','delete')),
  status text not null default 'pending' check (status in ('pending','done','failed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- ───────────────────────── RLS ─────────────────────────
do $$
declare t text;
begin
  -- Tablas privadas con user_id: CRUD solo del propietario.
  foreach t in array array[
    'goals','nutrition_preferences','health_screening','meal_plans','plan_meals','food_logs',
    'workout_programs','program_days','program_exercises','workout_sessions','set_logs',
    'exercise_feedback','body_metrics','daily_logs','progress_photos','notification_prefs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy owner_all on public.%I for all to authenticated
      using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))$p$, t);
  end loop;

  -- Lectura del propietario; escritura solo desde servidor.
  foreach t in array array['weekly_reviews','subscriptions','ai_usage','data_requests'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy owner_read on public.%I for select to authenticated
      using (user_id = (select auth.uid()))$p$, t);
  end loop;

  -- Solo service role.
  foreach t in array array['billing_events','trial_claims','audit_log'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy profiles_owner_read on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_owner_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Consentimientos: el usuario registra y consulta los suyos, pero no los reescribe (append-only).
alter table public.consents enable row level security;
create policy consents_read on public.consents for select to authenticated using (user_id = (select auth.uid()));
create policy consents_insert on public.consents for insert to authenticated with check (user_id = (select auth.uid()));

-- Notificaciones: leer y marcar como leídas.
alter table public.notifications enable row level security;
create policy notifications_read on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy notifications_mark on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Mensajes del asistente: el usuario lee y borra su historial; la escritura la hace el servidor.
alter table public.assistant_messages enable row level security;
create policy assistant_read on public.assistant_messages for select to authenticated using (user_id = (select auth.uid()));
create policy assistant_delete on public.assistant_messages for delete to authenticated using (user_id = (select auth.uid()));

-- Catálogos: lectura para usuarios autenticados; edición por rol de contenido.
alter table public.foods enable row level security;
alter table public.meal_templates enable row level security;
alter table public.exercises enable row level security;
alter table public.announcements enable row level security;
create policy foods_read on public.foods for select to authenticated using (true);
create policy foods_edit on public.foods for all to authenticated using (public.is_admin('content')) with check (public.is_admin('content'));
create policy templates_read on public.meal_templates for select to authenticated using (active);
create policy templates_edit on public.meal_templates for all to authenticated using (public.is_admin('content')) with check (public.is_admin('content'));
create policy exercises_read on public.exercises for select to authenticated using (active);
create policy exercises_edit on public.exercises for all to authenticated using (public.is_admin('content')) with check (public.is_admin('content'));
create policy announcements_read on public.announcements for select to authenticated using (published_at is not null and published_at <= now());

alter table public.abuse_reports enable row level security;
create policy abuse_insert on public.abuse_reports for insert to authenticated with check (reporter_id = (select auth.uid()));

-- La integridad padre-hijo: un usuario no puede colgar filas propias de un padre ajeno.
create or replace function public.assert_same_owner() returns trigger
language plpgsql security definer set search_path = public as $$
declare parent_owner uuid;
begin
  execute format('select user_id from public.%I where id = $1', tg_argv[0])
    into parent_owner using (to_jsonb(new) ->> tg_argv[1])::uuid;
  if parent_owner is null or parent_owner <> new.user_id then
    raise exception 'owner mismatch' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger plan_meals_owner before insert or update on public.plan_meals
  for each row execute function public.assert_same_owner('meal_plans','plan_id');
create trigger program_days_owner before insert or update on public.program_days
  for each row execute function public.assert_same_owner('workout_programs','program_id');
create trigger program_exercises_owner before insert or update on public.program_exercises
  for each row execute function public.assert_same_owner('program_days','day_id');
create trigger set_logs_owner before insert or update on public.set_logs
  for each row execute function public.assert_same_owner('workout_sessions','session_id');

-- ───────────────────────── Storage: fotos privadas ─────────────────────────
-- Bucket privado; cada usuario solo accede a <su uid>/...  Sin URLs públicas.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('progress-photos', 'progress-photos', false, 8388608, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy photos_owner_select on storage.objects for select to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy photos_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy photos_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ───────────────────────── Registro: edad mínima y consentimientos iniciales ─────────────────────────
-- El alta valida la edad también en la base de datos (defensa en profundidad) y registra
-- la aceptación de términos y privacidad con la versión del documento.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  birth date := nullif(new.raw_user_meta_data->>'birth_date', '')::date;
  legal text := new.raw_user_meta_data->>'legal_version';
begin
  if birth is not null and birth > (current_date - interval '16 years') then
    raise exception 'RUNN requiere al menos 16 años' using errcode = '22023';
  end if;
  insert into public.profiles (id, display_name, birth_date)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'display_name', ''), 40), birth);
  if legal is not null then
    insert into public.consents (user_id, kind, granted, document_version) values
      (new.id, 'terms', true, legal), (new.id, 'privacy', true, legal);
  end if;
  return new;
end $$;
