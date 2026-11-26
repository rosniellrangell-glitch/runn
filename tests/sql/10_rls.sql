-- Pruebas de aislamiento entre usuarios. Falla (ERROR) ante cualquier fuga.
\set ON_ERROR_STOP on
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111','a@test.dev','{"display_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222','b@test.dev','{"display_name":"Beto"}');

-- El trigger crea perfiles.
do $$ begin
  if (select count(*) from public.profiles) <> 2 then raise exception 'perfil no creado'; end if;
end $$;


set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', false);

insert into public.body_metrics (user_id, measured_on, weight_kg) values (auth.uid(), current_date, 70);
insert into public.meal_plans (id,user_id,week_start,targets,engine_version,seed)
  values ('aaaaaaaa-0000-0000-0000-000000000001', auth.uid(), current_date, '{}','t',1);
update public.profiles set display_name = 'Ana R' where id = auth.uid();

-- Ana no puede insertar en nombre de Beto.
do $$ begin
  begin
    insert into public.body_metrics (user_id, measured_on, weight_kg)
      values ('22222222-2222-2222-2222-222222222222', current_date, 80);
    raise exception 'FUGA: insert ajeno permitido';
  exception when insufficient_privilege then null; end;
end $$;

-- Ana no puede autoasignarse una suscripción.
do $$ begin
  begin
    insert into public.subscriptions (user_id, status) values (auth.uid(), 'active');
    raise exception 'FUGA: suscripción escrita por el cliente';
  exception when insufficient_privilege then null; end;
end $$;

-- Ana no puede editar el catálogo.
do $$ declare n int; begin
  update public.foods set kcal = 1 where id = 'egg_whole';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FUGA: catálogo editable'; end if;
end $$;

-- Ana solo puede subir fotos a su carpeta.
insert into storage.objects (bucket_id, name) values ('progress-photos', '11111111-1111-1111-1111-111111111111/a.jpg');
do $$ begin
  begin
    insert into storage.objects (bucket_id, name) values ('progress-photos', '22222222-2222-2222-2222-222222222222/x.jpg');
    raise exception 'FUGA: foto en carpeta ajena';
  exception when insufficient_privilege then null; end;
end $$;

-- Ahora Beto.
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select count(*) from public.body_metrics) <> 0 then raise exception 'FUGA: Beto ve métricas de Ana'; end if;
  if (select count(*) from public.profiles) <> 1 then raise exception 'FUGA: Beto ve otros perfiles'; end if;
  if (select count(*) from storage.objects) <> 0 then raise exception 'FUGA: Beto ve fotos de Ana'; end if;
  if (select count(*) from public.foods) < 40 then raise exception 'catálogo no legible'; end if;
end $$;

-- Beto no puede colgar comidas del plan de Ana aunque ponga su propio user_id.
do $$ begin
  begin
    insert into public.plan_meals (plan_id,user_id,day_index,slot,template_id,name,items,kcal,protein_g,carbs_g,fat_g)
    values ('aaaaaaaa-0000-0000-0000-000000000001', auth.uid(), 0, 'lunch', 'x', 'x', '[]', 0,0,0,0);
    raise exception 'FUGA: hijo en plan ajeno';
  exception when insufficient_privilege then null; end;
end $$;

-- Beto no puede borrar ni modificar datos de Ana.
do $$ declare n int; begin
  delete from public.meal_plans; get diagnostics n = row_count;
  if n <> 0 then raise exception 'FUGA: borrado ajeno'; end if;
end $$;

reset role;
select 'RLS OK' as resultado;
