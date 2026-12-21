insert into public.love_admins values ('11111111-1111-4111-8111-111111111111');
do $$ begin
  assert (select release_at from public.love_letters where id=1) = timestamptz '2026-12-21 09:00:00-05';
end $$;

-- Preparación exclusiva de esta base temporal para probar cartas futuras y abiertas
-- en cualquier fecha en que se ejecute CI. Esta excepción no se usa en producción.
alter table public.love_letters drop constraint letter_day;
update public.love_letters set release_at = (date_trunc('day', now() at time zone 'America/Guayaquil') + interval '1 day 9 hours') at time zone 'America/Guayaquil', photo_path='2/photo/future.jpg' where id=2;
update public.love_letters set release_at = (date_trunc('day', now() at time zone 'America/Guayaquil') - interval '1 day' + interval '9 hours') at time zone 'America/Guayaquil', photo_path='3/photo/open.jpg', body='Carta abierta de prueba' where id=3;
insert into storage.objects (bucket_id,name) values ('love-media','2/photo/future.jpg'),('love-media','3/photo/open.jpg');

set role anon;
do $$ declare data jsonb; hidden jsonb; begin
  assert not public.is_love_admin();
  assert not exists(select 1 from public.love_letters where id=2);
  assert exists(select 1 from public.love_letters where id=3);
  data := public.love_calendar();
  select value into hidden from jsonb_array_elements(data->'days') where (value->>'id')::integer=2;
  assert hidden->>'unlocked' = 'false';
  assert not (hidden ? 'body') and not (hidden ? 'title') and not (hidden ? 'photo');
  assert not exists(select 1 from storage.objects where name='2/photo/future.jpg');
  assert exists(select 1 from storage.objects where name='3/photo/open.jpg');
end $$;
reset role;

select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
set role authenticated;
do $$ declare changed integer; begin
  assert not public.is_love_admin();
  update public.love_letters set body='No autorizado' where id=2;
  get diagnostics changed=row_count;
  assert changed=0;
  begin
    insert into public.love_admins values ('22222222-2222-4222-8222-222222222222');
    raise exception 'Un usuario pudo darse acceso';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into storage.objects(bucket_id,name) values ('love-media','2/photo/not-allowed.jpg');
    raise exception 'Un usuario pudo subir un archivo';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
set role authenticated;
do $$ declare changed integer; begin
  assert public.is_love_admin();
  assert exists(select 1 from public.love_letters where id=2);
  assert exists(select 1 from storage.objects where name='2/photo/future.jpg');
  update public.love_letters set body='Cambio del administrador' where id=2;
  get diagnostics changed=row_count;
  assert changed=1;
  update public.love_content set data=jsonb_set(data,'{authorName}','"Mi nombre"') where key='settings';
  assert (select data->>'authorName' from public.love_content where key='settings')='Mi nombre';
  insert into storage.objects(bucket_id,name) values ('love-media','2/audio/voice.mp3');
  -- El administrador puede cambiar la hora de cualquier día, incluso del primero
  -- o de una carta ya abierta, a cualquier hora de ese mismo día.
  update public.love_letters set release_at = timestamptz '2026-12-21 23:30:00-05' where id=1;
  assert (select release_at from public.love_letters where id=1) = timestamptz '2026-12-21 23:30:00-05';
  update public.love_letters set release_at = timestamptz '2026-12-22 20:15:00-05' where id=3;
  assert (select release_at from public.love_letters where id=3) = timestamptz '2026-12-22 20:15:00-05';
end $$;
reset role;
select 'OK: administrador, RLS, horas editables, cartas futuras, archivos privados y cartas abiertas.' as result;
