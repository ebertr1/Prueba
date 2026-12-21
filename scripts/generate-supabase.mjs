import { writeFile } from 'node:fs/promises';
import { letters } from '../lib/love-calendar.ts';
import { defaultSiteSettings } from '../lib/site-settings.ts';
import { moodLetters } from '../lib/mood-letters.ts';
const json = value => "'" + JSON.stringify(value).replace(/'/g,"''") + "'::jsonb";
const text = value => "'" + value.replace(/'/g,"''") + "'";
const sql = `-- Cerquita de ti: ejecutar una vez en el SQL Editor de Supabase.
-- Se puede volver a ejecutar: conserva cartas y textos ya guardados.
begin;

create table if not exists public.love_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.love_admins enable row level security;
create or replace function public.is_love_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.love_admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_love_admin() from public;
grant execute on function public.is_love_admin() to anon, authenticated;
drop policy if exists "admin sees own role" on public.love_admins;
create policy "admin sees own role" on public.love_admins for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.love_admins from anon, authenticated;
grant select on public.love_admins to authenticated;

create table if not exists public.love_letters (
  id integer primary key check (id between 1 and 15),
  release_at timestamptz not null,
  title text not null check (char_length(title) between 1 and 120),
  symbol text not null default '♡',
  body text not null check (char_length(body) between 1 and 12000),
  gesture text not null default '' check (char_length(gesture) <= 500),
  photo_path text,
  audio_path text,
  song jsonb,
  constraint letter_day check ((release_at at time zone 'America/Guayaquil')::date = date '2026-12-21' + (id - 1)),
  constraint last_hour check ((release_at at time zone 'America/Guayaquil')::time <= time '22:00'),
  constraint first_monday check (id <> 1 or release_at = timestamptz '2026-12-21 09:00:00-05'),
  constraint song_shape check (song is null or (jsonb_typeof(song) = 'object' and jsonb_typeof(song->'title') = 'string' and jsonb_typeof(song->'url') = 'string' and char_length(song->>'title') between 1 and 200 and char_length(song->>'url') <= 2000 and song->>'url' ~ '^https://'))
);
alter table public.love_letters enable row level security;
revoke all on public.love_letters from anon, authenticated;
grant select on public.love_letters to anon;
grant select, update on public.love_letters to authenticated;
drop policy if exists "released letters or admin" on public.love_letters;
create policy "released letters or admin" on public.love_letters for select to anon, authenticated using (release_at <= now() or (select public.is_love_admin()));
drop policy if exists "only admin edits letters" on public.love_letters;
create policy "only admin edits letters" on public.love_letters for update to authenticated using ((select public.is_love_admin())) with check ((select public.is_love_admin()));

create or replace function public.guard_love_release() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.id <> old.id then raise exception 'El día no se cambia.' using errcode = '23514'; end if;
  if new.release_at is distinct from old.release_at and (old.release_at <= now() or new.release_at <= now()) then
    raise exception 'Solo puedes cambiar horarios pendientes hacia un momento futuro.' using errcode = '23514';
  end if;
  return new;
end;
$$;
drop trigger if exists guard_love_release on public.love_letters;
create trigger guard_love_release before update on public.love_letters for each row execute function public.guard_love_release();

create table if not exists public.love_content (
  key text primary key check (key in ('settings', 'moods')),
  data jsonb not null check ((key = 'settings' and jsonb_typeof(data) = 'object') or (key = 'moods' and jsonb_typeof(data) = 'array'))
);
alter table public.love_content enable row level security;
revoke all on public.love_content from anon, authenticated;
grant select on public.love_content to anon;
grant select, insert, update on public.love_content to authenticated;
drop policy if exists "read visible page content" on public.love_content;
create policy "read visible page content" on public.love_content for select to anon, authenticated using (true);
drop policy if exists "admin inserts page content" on public.love_content;
create policy "admin inserts page content" on public.love_content for insert to authenticated with check ((select public.is_love_admin()));
drop policy if exists "admin updates page content" on public.love_content;
create policy "admin updates page content" on public.love_content for update to authenticated using ((select public.is_love_admin())) with check ((select public.is_love_admin()));

insert into public.love_letters (id, release_at, title, symbol, body, gesture) values
${letters.map(letter => `(${letter.id}, ${text(new Date(letter.release).toISOString())}, ${text(letter.title)}, ${text(letter.symbol)}, ${text(letter.body)}, ${text(letter.gesture)})`).join(',\n')}
on conflict (id) do nothing;
insert into public.love_content (key, data) values
('settings', ${json(defaultSiteSettings)}),
('moods', ${json(moodLetters)})
on conflict (key) do nothing;

create or replace function public.love_clock() returns double precision
language sql volatile set search_path = '' as $$ select extract(epoch from clock_timestamp())::double precision * 1000; $$;
revoke all on function public.love_clock() from public;
grant execute on function public.love_clock() to anon, authenticated;

create or replace function public.love_calendar() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  moment timestamptz := statement_timestamp();
  settings jsonb;
  moods jsonb;
begin
  select data into settings from public.love_content where key = 'settings';
  select data into moods from public.love_content where key = 'moods';
  return jsonb_build_object(
    'now', extract(epoch from moment) * 1000,
    'start', extract(epoch from timestamptz '2026-12-21 09:00:00-05') * 1000,
    'anniversary', settings->>'anniversary',
    'settings', settings,
    'moods', moods,
    'days', (select jsonb_agg(
      case when l.release_at <= moment then jsonb_build_object(
        'id', l.id, 'release', extract(epoch from l.release_at) * 1000, 'unlocked', true,
        'title', l.title, 'symbol', l.symbol, 'body', l.body, 'gesture', l.gesture,
        'photo', l.photo_path, 'audio', l.audio_path, 'song', l.song
      ) else jsonb_build_object('id', l.id, 'release', extract(epoch from l.release_at) * 1000, 'unlocked', false) end
      order by l.id) from public.love_letters l)
  );
end;
$$;
revoke all on function public.love_calendar() from public;
grant execute on function public.love_calendar() to anon, authenticated;

create or replace function public.love_randomize_hours() returns void
language plpgsql set search_path = '' as $$
declare
  letter record;
  midnight timestamptz;
  earliest integer;
  minute integer;
  moment timestamptz := statement_timestamp();
begin
  if not public.is_love_admin() then raise exception 'Solo administradores.' using errcode = '42501'; end if;
  for letter in select id from public.love_letters where id <> 1 and release_at > moment loop
    midnight := (date '2026-12-21' + (letter.id - 1))::timestamp at time zone 'America/Guayaquil';
    earliest := greatest(480, floor(extract(epoch from (moment - midnight)) / 60)::integer + 1);
    if earliest <= 1320 then
      minute := earliest + floor(random() * (1321 - earliest))::integer;
      update public.love_letters set release_at = midnight + make_interval(mins => minute) where id = letter.id;
    end if;
  end loop;
end;
$$;
revoke all on function public.love_randomize_hours() from public;
grant execute on function public.love_randomize_hours() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('love-media', 'love-media', false, 31457280, array['image/jpeg','image/png','image/webp','audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','audio/aac','audio/ogg','audio/wav','audio/x-wav','audio/webm'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "love media reads" on storage.objects;
create policy "love media reads" on storage.objects for select to anon, authenticated using (
  bucket_id = 'love-media' and ((select public.is_love_admin()) or exists (
    select 1 from public.love_letters l where l.release_at <= now() and (l.photo_path = name or l.audio_path = name)
  ))
);
drop policy if exists "love admin uploads" on storage.objects;
create policy "love admin uploads" on storage.objects for insert to authenticated with check (bucket_id = 'love-media' and (select public.is_love_admin()));
drop policy if exists "love admin updates files" on storage.objects;
create policy "love admin updates files" on storage.objects for update to authenticated using (bucket_id = 'love-media' and (select public.is_love_admin())) with check (bucket_id = 'love-media' and (select public.is_love_admin()));
drop policy if exists "love admin removes files" on storage.objects;
create policy "love admin removes files" on storage.objects for delete to authenticated using (bucket_id = 'love-media' and (select public.is_love_admin()));
commit;
`;
await writeFile(new URL('../supabase/setup.sql', import.meta.url),sql);
console.log('supabase/setup.sql preparado con las 15 cartas y los mensajes iniciales.');
