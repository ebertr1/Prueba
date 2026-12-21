-- Primero crea tu usuario en Supabase > Authentication > Users > Add user.
-- Reemplaza el correo de abajo por el de esa cuenta. No escribas la contraseña aquí.
insert into public.love_admins (user_id)
select id from auth.users where lower(email) = lower('TU_CORREO_AQUI')
on conflict (user_id) do nothing;

-- Debe mostrar tu correo. Si no aparece, revisa que el usuario exista.
select u.email from auth.users u join public.love_admins a on a.user_id = u.id;
