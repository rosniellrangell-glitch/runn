\set ON_ERROR_STOP on
-- Menor de 16: el alta se rechaza en la base de datos.
do $$ begin
  begin
    insert into auth.users (email, raw_user_meta_data) values ('kid@test.dev', jsonb_build_object('birth_date', (current_date - interval '14 years')::date::text));
    raise exception 'FALLO: se permitió un registro de 14 años';
  exception when invalid_parameter_value then null; end;
end $$;
-- Mayor de edad con términos: perfil + 2 consentimientos.
insert into auth.users (id, email, raw_user_meta_data) values
  ('33333333-3333-3333-3333-333333333333', 'c@test.dev', '{"display_name":"Cami","birth_date":"1995-05-05","legal_version":"2026-11-26"}');
do $$ begin
  if (select birth_date from public.profiles where id = '33333333-3333-3333-3333-333333333333') <> '1995-05-05' then raise exception 'FALLO: fecha'; end if;
  if (select count(*) from public.consents where user_id = '33333333-3333-3333-3333-333333333333') <> 2 then raise exception 'FALLO: consentimientos'; end if;
end $$;
-- El usuario no puede modificar ni borrar consentimientos (append-only).
set role authenticated;
select set_config('request.jwt.claim.sub','33333333-3333-3333-3333-333333333333', false);
do $$ declare n int; begin
  update public.consents set granted = false; get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: consentimiento editable'; end if;
  delete from public.consents; get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: consentimiento borrable'; end if;
end $$;
reset role;
select 'SIGNUP OK' as resultado;
