# Publicar en ebertr1/Prueba

La página de ella se publica en **GitHub Pages**. Supabase guarda las cartas, identifica al administrador y conserva las fotos y audios en un bucket privado. El navegador nunca recibe una carta futura desde la API pública y Supabase decide la apertura con su reloj. Las horas exactas se muestran en el administrador; ella ve el día y cuánto falta.

URLs después de publicar:

- Ella: https://ebertr1.github.io/Prueba/
- Administrador: https://ebertr1.github.io/Prueba/admin/

La página de ella no contiene un enlace al administrador. Conocer `/admin/` no da permisos para editar ni ver cartas futuras: se necesita una cuenta autorizada de Supabase.

## 1. Crear el proyecto de Supabase

En https://supabase.com/dashboard crea un proyecto para esta web. No hace falta un servidor Node ni contratar alojamiento para ejecutar esta aplicación. Revisa el plan que elijas antes de aceptar costes.

En **SQL Editor**, crea una consulta y ejecuta todo el archivo [supabase/setup.sql](supabase/setup.sql). Crea las tablas, políticas de acceso, funciones, el bucket privado `love-media`, las 15 cartas y los mensajes iniciales. Puedes volver a ejecutarlo sin reemplazar el contenido ya editado; si ya tenías Supabase configurado, vuelve a ejecutarlo para habilitar el cambio de hora de cualquier día. Los textos iniciales son plantillas incluidas en el código; personaliza las cartas desde el administrador para que su contenido personal no se publique en el repositorio.

## 2. Crear tu acceso de administrador

1. En **Authentication → Users → Add user**, crea tu usuario con tu correo y la contraseña que elijas. Marca la cuenta como confirmada si aparece esa opción.
2. Abre [supabase/make-admin.sql](supabase/make-admin.sql), reemplaza `TU_CORREO_AQUI` por el correo de esa cuenta y ejecútalo en SQL Editor. Debe aparecer tu correo en el resultado.
3. En **Authentication → URL Configuration**, usa `https://ebertr1.github.io/Prueba/` como Site URL y añade `https://ebertr1.github.io/Prueba/admin/` entre las redirecciones permitidas.
4. Desactiva el registro público de usuarios si no lo necesitas. No hay formulario de registro en esta web.

No pongas tu contraseña en GitHub ni en archivos de código. Para acceder desde otro celular, abre `/Prueba/admin/` e inicia sesión con esa misma cuenta. El botón **Salir** cierra la sesión en ese dispositivo.

## 3. Conectar GitHub con Supabase

En Supabase, copia la **Project URL** y una **publishable key** (o la antigua clave `anon`). Son valores públicos; los permisos los controlan las políticas de la base de datos y Storage.

En https://github.com/ebertr1/Prueba, abre **Settings → Secrets and variables → Actions → Variables** y añade estas dos variables del repositorio:

| Nombre | Valor |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://TU_PROYECTO.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | La clave pública `sb_publishable_…` o `anon` |

No uses `service_role` ni `sb_secret_…`: omiten los controles de acceso y no deben aparecer en una web estática. El script de compilación rechaza esas claves.

## 4. Publicar en GitHub Pages

Sube el código a la rama `main` o `master`, incluyendo `.github/workflows/pages.yml`, `supabase/`, `scripts/`, `app/`, `lib/`, `public/`, los archivos de configuración y `package-lock.json`. No subas `node_modules/`, `.next/`, `out/`, `.env.local` ni `private-media/`.

En **Settings → Pages → Build and deployment**, selecciona **GitHub Actions**. El flujo **Publicar Cerquita de ti** instala las dependencias, verifica tipos y pruebas, crea `out/` y publica la web. También puedes ejecutarlo desde **Actions → Publicar Cerquita de ti → Run workflow**.

La subcarpeta `/Prueba` se toma automáticamente de la configuración de Pages. Las rutas de imágenes, JavaScript, el administrador, el service worker y los recordatorios respetan esa subcarpeta. Para un dominio propio, GitHub indicará una ruta base vacía.

## 5. Administrar desde tu celular

Abre https://ebertr1.github.io/Prueba/admin/ e inicia sesión. Puedes:

- Elegir una de las 15 cartas, editarla y cambiar sus fotos, canción y audio. El audio se puede grabar con el micrófono desde la misma página o subir como archivo.
- Elegir la hora de cualquier carta (de 00:00 a 23:59 de Ecuador), incluso la del lunes 21 o la de una carta ya disponible, o sortear las horas de las pendientes.
- Cambiar tu firma, cómo la llamas a ella, el título, las frases de la portada y el aniversario.
- Editar los mensajes de «Ábreme cuando…» y añadir variantes, conservando entre 2 y 12 por situación.
- Ver una vista previa antes de guardar. En celular hay pestañas para editar y previsualizar, y el botón de guardar permanece al alcance.

Los cambios se guardan en Supabase sin modificar GitHub ni volver a desplegar. La página de ella los consulta automáticamente; si está abierta, aparecen en la siguiente actualización. Las fotos y los audios futuros están en un bucket privado y solo pueden previsualizarlos los administradores. Las URLs de archivos que sí se pueden ver caducan después de una hora.

## Recordatorios

Los eventos descargados marcan todo el día y tienen un aviso genérico por la mañana; no revelan la hora exacta. El aviso del navegador se muestra al desbloquear una carta mientras la página sigue abierta, si el dispositivo lo permite. No hay un servicio de Web Push para avisar desde esta web cuando esté cerrada. Para ese caso se usan los recordatorios importados al calendario.

## Comprobar antes de publicar

Para una exportación local, crea `.env.local` con la URL y la clave pública anteriores y añade:

```dotenv
NEXT_PUBLIC_BASE_PATH=/Prueba
```

Luego:

```bash
npm ci
npm test
npm run check
npm run build:pages
npm run preview:pages
```

La vista previa estará en http://localhost:4173/Prueba/ y el panel en http://localhost:4173/Prueba/admin/. La compilación no se publica sola. Si faltan las variables de Supabase, `build:pages` se detiene con una explicación para evitar desplegar una web sin conexión.

Para probar las políticas de acceso en una base PostgreSQL temporal, con PostgreSQL instalado:

```bash
node scripts/test-database.mjs
```

Esta prueba crea y elimina su propia base. No se conecta al proyecto real.

## Modo de servidor local

El proyecto conserva su modo independiente: si no hay variables públicas de Supabase, `npm run dev` y `npm start` usan los endpoints de Next y `private-media/`. Para administrar desde un celular en ese modo configura `LOVE_ADMIN_PASSWORD` (se admite la anterior `LOVE_EDITOR_KEY`) y usa la IP o el dominio de ese servidor. GitHub Pages siempre usa Supabase y no utiliza esas contraseñas del servidor local.

GitHub Pages publica la interfaz estática. Las cartas disponibles pueden leerse por quien visite el enlace de ella; las cartas futuras permanecen protegidas en Supabase. No subas contenido personal al repositorio si quieres mantenerlo fuera de GitHub: súbelo desde el administrador. Si necesitas que la lectura sea exclusiva de ella mediante contraseña, se necesita además una cuenta de lectora y sus políticas de acceso.
