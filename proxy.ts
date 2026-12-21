import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { hasAdminSession } from "./lib/admin-session";
const hash = (s: string) => createHash("sha256").update(s).digest();
export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/editar" || pathname.startsWith("/editar/") || pathname.startsWith("/api/admin/") || pathname === "/api/editar" || pathname.startsWith("/_next/") || pathname === "/favicon.svg" || pathname === "/sw.js" || hasAdminSession(request)) return NextResponse.next();
  const user = process.env.LOVE_USER;
  const password = process.env.LOVE_PASSWORD;
  if (!user && !password) return NextResponse.next(); // Vista local sin clave.
  if (!user || !password) return new NextResponse("Completa LOVE_USER y LOVE_PASSWORD.", {status:503});
  const authorization = request.headers.get("authorization") ?? "";
  const expected = "Basic " + Buffer.from(user + ":" + password).toString("base64");
  if (timingSafeEqual(hash(authorization),hash(expected))) return NextResponse.next();
  return new NextResponse("Este sitio es solo para nosotros.", {
    status:401,
    headers:{"WWW-Authenticate": 'Basic realm="Cerquita de ti", charset="UTF-8"', "Cache-Control":"no-store"}
  });
}
export const config = {
  matcher: ["/:path*"]
};
