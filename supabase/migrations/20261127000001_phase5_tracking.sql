-- RUNN · Fase 5: seguimiento.
-- La revisión semanal la calcula el servidor con la sesión del usuario: solo afecta a sus propios
-- objetivos, así que se permite escritura del propietario (no hay ventaja en falsearla).
create policy owner_write on public.weekly_reviews for insert to authenticated with check (user_id = (select auth.uid()));
create policy owner_update on public.weekly_reviews for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Una sola sesión de entrenamiento abierta por usuario.
create unique index workout_sessions_one_open on public.workout_sessions(user_id) where ended_at is null;

-- Una fila por serie dentro de una sesión (permite corregir una serie sin duplicarla).
create unique index set_logs_unique_set on public.set_logs(session_id, exercise_slug, set_number);

-- Consultas frecuentes.
create index body_metrics_user_date on public.body_metrics(user_id, measured_on desc);
create index plan_meals_completed on public.plan_meals(user_id, completed_at) where completed_at is not null;

-- Las fotos se registran solo si el objeto existe en el bucket privado del propio usuario.
create or replace function public.assert_photo_object() returns trigger
language plpgsql security definer set search_path = public, storage as $$
begin
  if not exists (
    select 1 from storage.objects
    where bucket_id = 'progress-photos' and name = new.storage_path
      and (storage.foldername(name))[1] = new.user_id::text
  ) then
    raise exception 'photo object missing' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger progress_photos_object before insert on public.progress_photos
  for each row execute function public.assert_photo_object();

-- Resultado de la progresión calculada al cerrar la sesión (para mostrarlo y auditarlo).
alter table public.workout_sessions add column summary jsonb;
