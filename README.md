# Cerquita de ti ♡

Una página para ella y un administrador privado para ti, adaptados al celular.

- **Ella:** portada sencilla, carta principal, cuenta regresiva sin hora exacta, cartitas aleatorias, fotos, canciones y audios.
- **Tú, en `/admin/`:** cartas, horarios, archivos, textos de la página y mensajes de «Ábreme cuando…», con vista previa y botón de guardar a mano. Puedes grabar audios con el micrófono directamente desde la cartita y se guardan con ella.
- **Calendario:** del 21 de diciembre de 2026 al 4 de enero de 2027. La primera carta abre el lunes 21 a las **09:00 de Ecuador** y las demás tienen horas sorpresa hasta las 22:00, pero puedes cambiar la hora de cualquier día (00:00 a 23:59) desde el administrador.
- **GitHub Pages + Supabase:** publicación estática, inicio de sesión con cuenta de administrador, base de datos con políticas de acceso y archivos privados. Los cambios desde el celular no requieren volver a publicar.

## Publicar

La configuración para [ebertr1/Prueba](https://github.com/ebertr1/Prueba) está en **[DEPLOYMENT.md](DEPLOYMENT.md)**. Incluye la creación del proyecto de Supabase, el acceso de administrador y las dos variables que usa el flujo de GitHub Actions.

```bash
npm ci
npm test
npm run check
npm run build:pages
npm run preview:pages
```

`build:pages` necesita la URL y la clave pública de Supabase. Genera `out/` sin incluir las API de Node, el proxy ni los archivos privados. La exportación se prepara en una carpeta temporal; no elimina ni mueve código del proyecto.

## Probar en tu computadora sin servicios externos

Requiere Node.js 22.18 o superior.

```bash
npm install
npm run dev
```

Sin variables de Supabase, abre http://localhost:3000 para la página de ella y http://localhost:3000/admin/ para administrar. Desde localhost en desarrollo se permite el acceso local. Para una sesión privada configura `LOVE_ADMIN_PASSWORD` en `.env.local`; también se admite la anterior `LOVE_EDITOR_KEY`. El modo local guarda los cambios en `private-media/calendar.json` y los archivos en `private-media/`, o en `LOVE_DATA_DIR` si la defines. Conserva esta carpeta en el servidor y en tus copias de seguridad.

Para ejecutar este modo en producción:

```bash
npm run build
npm start
```

`LOVE_USER` y `LOVE_PASSWORD` permiten proteger la página local de lectura con autenticación HTTP básica. La sesión del administrador es independiente, usa una cookie HttpOnly y caduca a los siete días. En el modo de GitHub Pages, Supabase Auth gestiona el acceso del administrador.

## Comprobaciones de la base de datos

```bash
node scripts/test-database.mjs
```

Necesita los binarios de PostgreSQL y prueba las políticas en una base temporal que se elimina al terminar. Comprueba la separación entre lector y administrador, las cartas futuras y los archivos privados.

## Archivos principales

| Archivo | Qué controla |
| --- | --- |
| `app/page.tsx` | Página de ella, sin enlaces al administrador |
| `app/admin/page.tsx` | Panel y acceso del administrador |
| `lib/site-client.ts` | Conexión a Supabase o al servidor local |
| `lib/site-settings.ts` | Textos iniciales de la página |
| `lib/love-calendar.ts` | Cartas iniciales para servidor y semilla de Supabase |
| `lib/mood-letters.ts` | Mensajes iniciales de «Ábreme cuando…» |
| `lib/calendar-store.ts` | Persistencia en el modo local |
| `supabase/setup.sql` | Tablas, políticas, funciones, archivos y contenido inicial |
| `.github/workflows/pages.yml` | Compilación y publicación en GitHub Pages |
| `scripts/build-pages.mjs` | Exportación estática sin APIs del servidor |

La página pública recibe solo el número y la apertura de cartas futuras para calcular la cuenta regresiva; no sus textos ni archivos. El día y el tiempo restante son visibles, así que ocultar la hora en pantalla no impide deducirla a partir del contador. Las fotografías y grabaciones personales se añaden desde el administrador y no vienen incluidas en el proyecto.

Los recordatorios del calendario marcan el día. Los avisos de navegador necesitan permiso y la página abierta; no se implementa Web Push con la página cerrada. Consulta la guía para los límites de acceso y la configuración completa.
