import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const adminCookieName = "cerquita_admin";
export const sessionSeconds = 7 * 24 * 60 * 60;
export const adminPassword = () => process.env.LOVE_ADMIN_PASSWORD || process.env.LOVE_EDITOR_KEY;
export function passwordMatches(value: string, expected: string) {
  const digest = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(value), digest(expected));
}
export function createAdminSession(password: string, now = Date.now()) {
  const payload = `${Math.floor(now / 1000) + sessionSeconds}.${randomBytes(18).toString("hex")}`;
  return payload + "." + createHmac("sha256", password).update(payload).digest("base64url");
}
export function hasAdminSession(request: Request, now = Date.now()) {
  const password = adminPassword();
  const value = request.headers.get("cookie")?.match(/(?:^|;\s*)cerquita_admin=([^;]*)/)?.[1];
  if (!password || !value || !/^\d{10}\.[a-f0-9]{36}\.[A-Za-z0-9_-]{43}$/.test(value)) return false;
  const [expires, nonce, signature] = value.split(".");
  if (Number(expires) <= Math.floor(now / 1000)) return false;
  const expected = createHmac("sha256", password).update(`${expires}.${nonce}`).digest();
  const supplied = Buffer.from(signature, "base64url");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).host === (request.headers.get("host") ?? new URL(request.url).host); }
  catch { return false; }
}
