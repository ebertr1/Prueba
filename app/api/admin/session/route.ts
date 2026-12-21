import { adminCookieName, adminPassword, createAdminSession, passwordMatches, sameOrigin, sessionSeconds } from "../../../../lib/admin-session";
import { editorAccess } from "../../../../lib/editor-auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store, private" };
const failed = new Map<string, { count: number; until: number }>();
function cookie(request: Request, value: string, age: number) {
  const secure = new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto")?.split(",")[0].trim() === "https";
  return `${adminCookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? "; Secure" : ""}`;
}
export async function GET(request: Request) {
  return Response.json({ authenticated: editorAccess(request) === null, configured: Boolean(adminPassword()) }, { headers });
}
export async function POST(request: Request) {
  if (!sameOrigin(request) || request.headers.get("x-love-editor") !== "1") return Response.json({ error: "Abre el panel desde este mismo sitio." }, { status: 403, headers });
  const password = adminPassword();
  if (!password) return Response.json({ error: "Configura LOVE_ADMIN_PASSWORD en el servidor." }, { status: 503, headers });
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const entry = failed.get(address);
  if (entry && entry.until > Date.now() && entry.count >= 8) return Response.json({ error: "Demasiados intentos. Prueba de nuevo en unos minutos." }, { status: 429, headers: { ...headers, "Retry-After": "900" } });
  try {
    if (Number(request.headers.get("content-length")) > 2048) return new Response(null, { status: 413, headers });
    const body = await request.json();
    if (typeof body.password !== "string" || body.password.length > 1024 || !passwordMatches(body.password, password)) {
      if (failed.size > 1000) failed.clear();
      failed.set(address, { count: entry && entry.until > Date.now() ? entry.count + 1 : 1, until: Date.now() + 900_000 });
      return Response.json({ error: "La contraseña no es correcta." }, { status: 401, headers });
    }
    failed.delete(address);
    return Response.json({ authenticated: true }, { headers: { ...headers, "Set-Cookie": cookie(request, createAdminSession(password), sessionSeconds) } });
  } catch { return Response.json({ error: "No se pudo iniciar sesión." }, { status: 400, headers }); }
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request) || request.headers.get("x-love-editor") !== "1") return new Response(null, { status: 403, headers });
  return Response.json({ authenticated: false }, { headers: { ...headers, "Set-Cookie": cookie(request, "", 0) } });
}
