import { adminPassword, hasAdminSession, passwordMatches, sameOrigin } from "./admin-session.ts";
const loopback = (host: string) => ["localhost", "127.0.0.1", "::1", "[::1]", "::ffff:127.0.0.1"].includes(host);

export function editorAccess(request: Request): Response | null {
  const headers = { "Cache-Control": "no-store, private" };
  if (!sameOrigin(request)) {
    return Response.json({ error: "Abre el editor desde esta misma página." }, { status: 403, headers });
  }
  if (request.headers.get("x-love-editor") !== "1") {
    return Response.json({ error: "Accede desde el editor de cartitas." }, { status: 401, headers });
  }
  const key = adminPassword();
  if (key) {
    const supplied = request.headers.get("x-love-editor-key") ?? "";
    if (hasAdminSession(request) || passwordMatches(supplied, key)) return null;
    return Response.json({ error: "Inicia sesión en el panel de administrador." }, { status: 401, headers });
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (process.env.NODE_ENV !== "production" && loopback(new URL(request.url).hostname)
    && (!forwarded || forwarded.split(",").every(value => loopback(value.trim())))) return null;
  return Response.json({ error: "Configura LOVE_ADMIN_PASSWORD para habilitar el acceso de administrador." }, { status: 503, headers });
}
