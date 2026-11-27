\set ON_ERROR_STOP on
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', false);

-- No se puede registrar una foto cuyo archivo no existe.
do $$ begin
  begin
    insert into public.progress_photos (user_id, storage_path, pose, taken_on)
    values (auth.uid(), '11111111-1111-1111-1111-111111111111/no-existe.jpg', 'front', current_date);
    raise exception 'FALLO: foto sin archivo';
  exception when insufficient_privilege then null; end;
end $$;
-- Con archivo propio sí (a.jpg se subió en 10_rls.sql).
insert into public.progress_photos (user_id, storage_path, pose, taken_on)
values (auth.uid(), '11111111-1111-1111-1111-111111111111/a.jpg', 'front', current_date);

-- Una sola sesión abierta.
insert into public.workout_sessions (user_id) values (auth.uid());
do $$ begin
  begin
    insert into public.workout_sessions (user_id) values (auth.uid());
    raise exception 'FALLO: dos sesiones abiertas';
  exception when unique_violation then null; end;
end $$;

-- Revisión semanal propia: permitida.
insert into public.weekly_reviews (user_id, week_start, summary) values (auth.uid(), current_date, '{}');

-- Beto no ve fotos, sesiones ni revisiones de Ana, ni puede escribir revisiones a su nombre.
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select count(*) from public.progress_photos) <> 0 then raise exception 'FUGA: fotos'; end if;
  if (select count(*) from public.workout_sessions) <> 0 then raise exception 'FUGA: sesiones'; end if;
  if (select count(*) from public.weekly_reviews) <> 0 then raise exception 'FUGA: revisiones'; end if;
  begin
    insert into public.weekly_reviews (user_id, week_start, summary) values ('11111111-1111-1111-1111-111111111111', current_date - 7, '{}');
    raise exception 'FUGA: revisión ajena';
  exception when insufficient_privilege then null; end;
  -- Beto no puede registrar como suya una foto de la carpeta de Ana.
  begin
    insert into public.progress_photos (user_id, storage_path, pose, taken_on)
    values (auth.uid(), '11111111-1111-1111-1111-111111111111/a.jpg', 'front', current_date);
    raise exception 'FUGA: foto ajena';
  exception when insufficient_privilege or check_violation or unique_violation then null; end;
end $$;
reset role;
select 'FASE5 OK' as resultado;
