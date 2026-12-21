-- Cerquita de ti: ejecutar una vez en el SQL Editor de Supabase.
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
(1, '2026-12-21T14:00:00.000Z', 'Aunque hoy me vaya', '♡', 'Amorcito de mi vida, si estás leyendo esto, seguramente ya estoy de viaje. Me cuesta pensar en los días en los que no podré abrazarte como quisiera, pero no quiero que esta distancia te haga sentir solita. Desde hoy, cada día tendrás aquí un pedacito de mí. Guárdame un abracito para cuando regrese. Te amo muchísimo.', 'Hoy quiero que te regales una sonrisa por los dos.'),
(2, '2026-12-22T15:37:00.000Z', 'Un beso de buenos días', '☀', 'Buenos días, mi mujercita linda. Ojalá pudiera despertarte con un besito y preguntarte cómo amaneciste. Espero que hoy te vaya bonito, que nadie te haga dar rabia y que tengas un ratito para descansar. Aunque no esté ahí, estoy pensando en ti.', 'Cuando despiertes, imagina que te doy un beso en la frente.'),
(3, '2026-12-23T23:23:00.000Z', 'Lo bonito de coincidir', '✧', 'Desde que llegaste a mi vida, tengo otra razón para sonreír. Me encanta ir descubriendo tus ocurrencias, tus gestos y esas cositas que te hacen ser tú. Gracias por permitirme conocerte y compartir contigo tantos ratitos. Quiero seguir construyendo recuerdos a tu lado.', 'Recuerda una de esas risas nuestras que no puedes olvidar.'),
(4, '2026-12-25T01:51:00.000Z', 'Nochebuena contigo', '✦', 'Mi amor, esta Nochebuena quisiera tenerte cerquita y darte un abrazo enorme. Le pido a Dios que te cuide, que te regale una noche bonita y que te acompañe siempre. Aun desde lejos, mi corazón tiene un lugar guardadito para ti.', 'Cuando veas las luces de Navidad, piensa que te mando un beso.'),
(5, '2026-12-25T19:44:00.000Z', 'Mi regalo favorito', '✺', 'Feliz Navidad, amor de mi vida. No necesito encontrar un regalo perfecto para sentirme afortunado; me hace feliz tenerte en mi vida. Te deseo mucha paz, alegría y cariño. Ojalá pudiera abrazarte esta mañana. Te mando todo mi amor, hasta donde estés.', 'Haz algo que te haga feliz hoy; me encantará que me lo cuentes.'),
(6, '2026-12-26T21:58:00.000Z', 'Para tus días difíciles', '♡', 'Cariñito mío, si hoy las cosas no salen como esperabas, recuerda que no tienes que poder con todo. Respira, descansa cuando lo necesites y sé cariñosa contigo. Me encantaría estar a tu lado para escucharte sin prisas. Aquí tienes un abrazo de oso perezoso, solo para ti.', 'Date un descanso de cinco minutos, sin culparte por nada.'),
(7, '2026-12-27T14:32:00.000Z', 'Un domingo de mimos', '☁', 'Mi amor, hoy me dieron ganas de esos abrazos largos en los que no hace falta decir nada. De estar cerquita de ti, conversar de cualquier cosa y reírnos hasta que se nos olvide la hora. Ya tendremos más momentos así. Por ahora te mando muchos besotes.', 'Ponte cómoda y escucha esa canción que te hace pensar en nosotros.'),
(8, '2026-12-29T00:36:00.000Z', 'Ya ha pasado una semana', '✧', 'Una semanita desde que me fui, mi vida. No sabes las ganas que tengo de verte. Gracias por estar presente incluso cuando estamos lejos. Cada día que pasa es uno menos para volver a encontrarnos. Sigue cuidándote mucho, que yo quiero verte contentita.', 'Cuéntame una cosita bonita que te haya pasado esta semana.'),
(9, '2026-12-29T20:43:00.000Z', 'Las pequeñas cosas', '❋', 'Me gusta pensar en lo sencillo: un mensaje tuyo, una conversación, una sonrisa inesperada. No todo tiene que ser perfecto o enorme para ser especial. A veces lo más bonito de mis días es saber que estás en ellos. Gracias por ser tú, mujercita linda.', 'Hoy guarda una pequeña alegría para contarme después.'),
(10, '2026-12-31T02:37:00.000Z', 'Antes de cerrar el año', '✦', 'Mi amor, ya casi termina este año y me alegra haberte encontrado en él. Quiero agradecerte por los momentos, por las conversaciones y por darme la oportunidad de crecer a tu lado. Espero que lo que viene nos encuentre queriéndonos con paciencia, sinceridad y mucho cariño.', 'Piensa en algo que quisieras que hagamos juntitos el próximo año.'),
(11, '2026-12-31T18:19:00.000Z', 'Mi último abrazo del año', '✴', 'Amorcito, si pudiera elegir cómo recibir el año, me encantaría hacerlo con un abrazo tuyo. Que este 2027 te traiga cosas lindas, tranquilidad y sueños cumplidos. Gracias por ser parte de mi 2026. Te mando un beso enorme, de esos que duran un ratito más.', 'A medianoche acuérdate de que te estoy deseando lo mejor.'),
(12, '2027-01-01T23:05:00.000Z', 'Un año nuevo para nosotros', '☀', '¡Feliz año, mi vida! Que Dios te bendiga y te cuide muchísimo. Deseo que este nuevo año esté lleno de oportunidades, aprendizajes, risas y momentos juntitos. No te prometo que todos los días sean perfectos, pero sí quiero poner de mi parte para que nuestro cariño siga creciendo.', 'Elige un deseo bonito para ti en este nuevo año.'),
(13, '2027-01-02T16:03:00.000Z', 'Cada vez falta menos', '♡', 'Me emociona pensar que pronto podré volver a verte, mi amor. Imagino ese momento de encontrarnos y darte un abrazo de los que he estado guardando. Espero que estos mensajitos te hayan hecho sentirme un poquito más cerca.', 'Reserva un abrazo extra largo para cuando nos veamos.'),
(14, '2027-01-04T01:38:00.000Z', 'Te guardo un abrazo', '❣', 'Mañana termina nuestro pequeño calendario, pero no mis ganas de mandarte mensajes bonitos. Quiero seguir diciéndote cuánto te amo de mil maneras diferentes, incluso en los días normales. Te extraño muchísimo, mi amor. Ya casi podemos convertir todos estos besitos de lejos en besitos de verdad.', 'Cuando me extrañes, vuelve a abrir cualquiera de estas cartas.'),
(15, '2027-01-04T21:06:00.000Z', 'Hasta volver a abrazarte', '♥', 'Mi vida, llegamos al 4 de enero. Gracias por abrir cada pedacito de mí que te dejé aquí. Quería que, mientras estuviéramos lejos, tuvieras algo para recordarte lo especial que eres para mí. La distancia no cambia mis ganas de verte, cuidarte y seguir compartiendo la vida contigo. Te amo mucho, muchísimo. Este calendario termina, pero nuestro cariño continúa.', 'El siguiente abrazo ya no necesita una pantalla.')
on conflict (id) do nothing;
insert into public.love_content (key, data) values
('settings', '{"siteTitle":"Cerquita de ti","recipientName":"mi amor","authorName":"Eber","headingFirst":"Lejos un ratito.","headingSecond":"Cerquita siempre.","description":"Una cartita cada día, para que nunca te falten mis besitos ni mis ganas de estar contigo.","footerText":"mi lugar bonito eres tú.","anniversary":"2026-11-13"}'::jsonb),
('moods', '[{"id":"despertar","icon":"☀","title":"Cuando despiertes","letters":[{"title":"Tu primer besito del día","body":"Buenos días, mi mujercita linda. Antes de que empiecen las carreras y las cosas pendientes, quería regalarte este ratito: imagíname acercándome despacito para darte un beso en la frente. Ojalá hoy encuentres algo que te haga reír de verdad. Cuando puedas, cuéntame cómo amaneciste; me encanta saber de ti.","gesture":"Toma agüita y empieza el día con calma, amor."},{"title":"Me desperté pensando en ti","body":"Mi amor, qué ganas de poder preguntarte cómo dormiste mientras te abrazo un poquito más. Hoy te mando un buenos días lleno de cariño y una petición: no te olvides de ti por estar pendiente de todo lo demás. Mereces desayunar tranquila, respirar y sentirte querida. Yo ya te estoy pensando."},{"title":"Un rayito de cariño","body":"Si el sol ya entró por tu ventana, imagina que lleva un mensajito mío: te amo y tengo muchas ganas de verte. Si amaneció nublado, te mando el doble de abrazos. Que Dios te acompañe en lo que hagas hoy, mi vida. Aquí hay alguien a quien le alegras los días con solo existir."},{"title":"Cinco minutitos contigo","body":"Ojalá esta mañana pudiera pedirte cinco minutitos más, acomodarme a tu lado y olvidarme del reloj. Mientras llega ese momento, te dejo estas palabras para acompañarte al despertar. No sé cómo será tu día, pero sí sé que quiero escucharte cuando tengas algo que contar. Un besote, amorcito."}]},{"id":"mal-dia","icon":"☁","title":"Cuando tengas un mal día","letters":[{"title":"Ven, aquí puedes descansar","body":"Mi vida, no hace falta que me digas que todo está bien si hoy no lo está. Puedes contarme que estás cansada, enojada o que simplemente no sabes qué te pasa. No tengo una solución para cada cosa, pero sí tengo ganas de escucharte sin apurarte. Te abrazo mucho, incluso desde aquí.","gesture":"Suelta los hombros y respira despacito un momento."},{"title":"Hoy no tienes que poder con todo","body":"Amorcito, un día complicado no borra todo lo que eres. Si algo salió mal, no tienes que castigarte repitiéndolo mil veces en tu cabeza. Descansa un poquito y vuelve cuando tengas fuerzas. Me gustaría estar ahí para hacerte compañía en silencio, si eso es lo que necesitas. Te quiero también en los días desordenados."},{"title":"Un lugarcito para ti","body":"Quisiera hacerte un espacio a mi lado, taparte con una cobijita y preguntarte si quieres hablar o solo un abrazo. Aunque hoy nos toque por mensaje, esa pregunta sigue siendo tuya. No hace falta que te animes de inmediato para merecer cariño. Me importas así, con todo lo que hoy estés sintiendo."},{"title":"De a poquito, mi amor","body":"No resolvamos la semana entera esta noche. Vamos de a poquito: algo de comer, un vaso de agua, un descanso y después vemos. Sé que a veces pesa mucho lo que no se ve. Si te sirve, escríbeme lo que traigas atravesado; quiero conocerte también en esos momentos. Te mando un abrazo larguísimo."}]},{"id":"dormir","icon":"☾","title":"Cuando no puedas dormir","letters":[{"title":"Te guardo el lado de mi abrazo","body":"Si pudiera estar ahí, te abrazaría suavecito para que te acomodes y encuentres una posición cómoda. No tendríamos que conversar de nada importante. Tal vez solo contarnos una tontería bajito y dejarnos ganar por el sueño. Por esta noche, imagina mi mano en la tuya. Descansa, mi mujercita linda."},{"title":"Mañana seguimos","body":"Mi amor, sé que a estas horas los pensamientos a veces hacen mucho ruido. Lo que quedó pendiente puede esperar un ratito. Deja esta cartita como si fuera un beso de buenas noches y ponte cómoda. Deseo que tu cuerpo encuentre descanso y que mañana amanezcas un poco más tranquila. Te amo mucho."},{"title":"Un besito de buenas noches","body":"Te mando un beso en la frente, otro en la mejilla y uno de esos abrazos que parecen decir: ya puedes soltar el día. Gracias por haber llegado hasta aquí, incluso si fue una jornada larga. No te exijas dormir de inmediato. Solo descansa a tu ritmo, amorcito; esta cartita se queda acompañándote."},{"title":"Debajo del mismo cielo","body":"Me gusta pensar que, aunque hoy durmamos lejos, compartimos el mismo cielo. Si miras un ratito por la ventana, acuérdate de que tengo ganas de volver a darte las buenas noches en persona. Hasta entonces, aquí va mi abrazo de hoy. Que Dios te cuide y te regale un descanso bonito, mi vida."}]},{"id":"extranar","icon":"♡","title":"Cuando me extrañes","letters":[{"title":"Yo también tengo ganas de verte","body":"Mi vida, a mí también me hace falta tenerte cerca. Me hacen falta las conversaciones sin mirar el teléfono, tus gestos y ese ratito en el que por fin nos abrazamos. No voy a fingir que la distancia siempre es fácil. Por eso quise dejarte este pedacito de cariño: para acompañarte un poquito hasta que podamos vernos."},{"title":"Guárdame este abrazo","body":"Imagina que toco tu puerta, me miras y ya sabes que vengo por un abrazo largo. Ese que empieza con una sonrisa y termina con un «te extrañé muchísimo». Tengo muchas ganas de ese momento. Mientras llega, guarda esta cartita como uno de los besitos que te debo, amorcito."},{"title":"Un ratito cerquita","body":"Ojalá hubiera un botón para aparecer a tu lado cinco minutos. Lo usaría para abrazarte, preguntarte cómo vas y mirarte mientras me cuentas cualquier cosa. Esta página es mi intento de hacerte compañía desde donde estoy. Si te dan ganas, mándame un mensajito; me encantará leerte."},{"title":"La próxima vez que te vea","body":"Ya estoy imaginando la próxima vez que podamos estar juntitos. No tiene que ser un plan enorme: me basta con caminar contigo o sentarnos a conversar. Te extraño por esas cosas pequeñas, por cómo se siente compartir el día a tu lado. Te mando un beso enorme hasta que llegue el de verdad."}]},{"id":"sonreir","icon":"✧","title":"Cuando necesites sonreír","letters":[{"title":"Un abrazo de oso perezoso","body":"Aviso importante, mi amor: te ha llegado un abrazo de oso perezoso. Es grandote, un poquito torpe y tarda muchísimo en soltarte. Incluye un beso en la nariz y una sonrisa boba de mi parte. Si te sacó aunque sea una sonrisita, ya hizo su trabajo. Te quiero, preciosa."},{"title":"Se busca una sonrisa tuya","body":"Hoy tengo una misión muy seria: imaginarte sonriendo frente al teléfono. Para intentarlo, te mando un beso exageradamente ruidoso y un abrazo que seguramente te despeinaría. No prometo que este mensajito sea muy elegante, pero viene con todo mi cariño y con muchas ganas de verte contentita."},{"title":"Mi parte favorita","body":"Hay un momento que me encanta: cuando algo te da risa y ya no puedes disimularlo. Ojalá pudiera guardarlo en un frasquito para los días grises. Como todavía no sé hacer eso, te dejo esta confesión: me gusta muchísimo verte feliz. Y sí, seguramente estoy sonriendo mientras escribo esto."}]},{"id":"dudar","icon":"❋","title":"Cuando dudes de ti","letters":[{"title":"No te hables tan duro","body":"Mi amor, si hoy te estás comparando con todo el mundo, ven un ratito aquí. No tienes que llevar el ritmo de nadie más. Estás aprendiendo, cambiando y haciendo lo que puedes con lo que tienes. Me gustaría que te miraras con la paciencia con la que mirarías a alguien que quieres. Mereces ese mismo cariño."},{"title":"Quiero recordarte algo","body":"Que algo te cueste no significa que no puedas aprenderlo. Y si hoy necesitas ayuda, tampoco tienes que avergonzarte. No quiero que sientas que debes ser perfecta para que yo te quiera. Me gusta conocerte de verdad, con tus dudas y tus intentos. Vamos paso a paso, mi vida."},{"title":"A tu propio ritmo","body":"Hay días en los que los avances parecen chiquititos. Aun así cuentan, amorcito. Descansar, volver a intentarlo o pedir que te expliquen algo también son formas de seguir. No conozco todas las respuestas, pero sí quiero acompañarte mientras encuentras las tuyas. Te mando un beso y un poquito de ánimo."}]},{"id":"alegria","icon":"✦","title":"Cuando te pase algo bonito","letters":[{"title":"¡Cuéntamelo todo!","body":"Mi vida, si abriste esta carta porque te pasó algo bonito, ya me dieron ganas de saber qué fue. Cuéntamelo con todos los detalles, incluso los que parezcan pequeños. Quiero celebrar contigo, decirte que me alegra y hacerte mil preguntas. Qué lindo que hoy tengas algo que te saque una sonrisa."},{"title":"Un besito para celebrar","body":"Si estuviera ahí, te daría uno de esos abrazos en los que casi te levanto del piso. Me encanta poder alegrarme contigo. Guarda este momento, amorcito; tal vez después nos guste recordarlo juntos. Hoy brindo por esa buena noticia con un beso enorme desde aquí."},{"title":"Las alegrías también se comparten","body":"No tienes que esperar a que sea un logro gigante para contármelo. Si algo te hizo feliz, a mí me interesa. Una conversación bonita, una tarea que terminaste o algo rico que comiste: quiero conocer esas partes de tus días. Me hace ilusión que podamos celebrar lo cotidiano, mi amor."}]},{"id":"carino","icon":"❣","title":"Cuando quieras un poquito de amor","letters":[{"title":"Porque sí, porque te quiero","body":"Esta cartita no tiene una fecha especial ni una razón enorme. Solo me dieron ganas de decirte que te amo. Que me gusta compartir contigo y que quiero seguir descubriendo cosas de ti. Ojalá al leer esto sientas un poquito del cariño con el que lo dejé aquí, mi mujercita linda."},{"title":"Un sitio en mis días","body":"Me gusta cuando apareces en medio de un día normal con un mensaje, una foto o algo que quieres contarme. Esas cosas hacen que la distancia se sienta un poquito más pequeña. Gracias por darme espacio en tus días, amorcito. Te mando un abrazo para que lo uses cuando te haga falta."},{"title":"Aquí va otro te amo","body":"Tal vez ya te lo dije hoy, pero quiero decírtelo otra vez: te amo, mi vida. Me hace ilusión seguir construyendo algo bonito contigo, con paciencia y con conversaciones sinceras. Por ahora te regalo este ratito de ternura y un beso de esos que quisiera darte en persona."}]}]'::jsonb)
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
