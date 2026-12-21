"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminSnapshot, Calendar, CalendarDay, Letter } from "./calendar-types";
import { defaultSiteSettings } from "./site-settings";
import { moodLetters } from "./mood-letters";
import { releaseForTime, validateMoods, validateSettings } from "./admin-validation";
import { reminderCalendar } from "./letter-reminders";
import { sitePath } from "./site-path";

const remoteUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const remoteKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const usesSupabase = Boolean(remoteUrl && remoteKey);
let clientPromise: Promise<SupabaseClient> | undefined;
const mediaCache = new Map<string, { url: string; expires: number }>();
const headers = { "X-Love-Editor": "1" };

async function supabase() {
  if (!remoteUrl || !remoteKey) throw new Error("Configura la URL y la clave pública de Supabase.");
  clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) => createClient(remoteUrl, remoteKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  }));
  return clientPromise;
}
async function local<T>(route: string, init?: RequestInit): Promise<T> {
  const response = await fetch(sitePath(route), { ...init, cache: "no-store", headers: { ...headers, ...init?.headers } });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? "No se pudo completar la acción.");
  return result;
}
async function mediaUrl(name: string | null): Promise<string | null> {
  if (!name) return null;
  const cached = mediaCache.get(name);
  if (cached && cached.expires > Date.now()) return cached.url;
  const { data, error } = await (await supabase()).storage.from("love-media").createSignedUrl(name, 3600);
  if (error) return null;
  mediaCache.set(name, { url: data.signedUrl, expires: Date.now() + 50 * 60_000 });
  return data.signedUrl;
}

export async function getCalendar(signal?: AbortSignal): Promise<Calendar> {
  if (!usesSupabase) return local<Calendar>("/api/calendario", { signal });
  let request = (await supabase()).rpc("love_calendar");
  if (signal) request = request.abortSignal(signal);
  const { data, error } = await request;
  if (error) throw new Error("No se pudo cargar el calendario. Revisa la configuración de Supabase.");
  const calendar = data as Calendar;
  calendar.days = await Promise.all(calendar.days.map(async (day: CalendarDay) => day.unlocked
    ? { ...day, photo: await mediaUrl(day.photo ?? null), audio: await mediaUrl(day.audio ?? null) }
    : day));
  return calendar;
}

export async function getAdminAuth(): Promise<{ authenticated: boolean; configured: boolean }> {
  if (!usesSupabase) return local("/api/admin/session");
  const client = await supabase();
  const { data } = await client.auth.getSession();
  if (!data.session) return { authenticated: false, configured: true };
  const { data: allowed, error } = await client.rpc("is_love_admin");
  if (error || !allowed) { await client.auth.signOut(); return { authenticated: false, configured: true }; }
  return { authenticated: true, configured: true };
}

export async function adminSignIn(email: string, password: string) {
  if (!usesSupabase) return local("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
  const client = await supabase();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error("Revisa tu correo y contraseña.");
  const { data: allowed, error: roleError } = await client.rpc("is_love_admin");
  if (roleError || !allowed) { await client.auth.signOut(); throw new Error("Esta cuenta no tiene acceso de administrador."); }
}
export async function adminSignOut() {
  if (!usesSupabase) await local("/api/admin/session", { method: "DELETE" });
  else { const { error } = await (await supabase()).auth.signOut(); if (error) throw new Error("No se pudo cerrar sesión. Inténtalo de nuevo."); }
  mediaCache.clear();
}

type DatabaseLetter = { id: number; release_at: string; title: string; symbol: string; body: string; gesture: string; photo_path: string | null; audio_path: string | null; song: Letter["song"] };

export async function getAdminSnapshot(): Promise<AdminSnapshot> {
  if (!usesSupabase) return local("/api/editar");
  const client = await supabase();
  const [letters, content, clock] = await Promise.all([
    client.from("love_letters").select("*").order("id"),
    client.from("love_content").select("key,data"),
    client.rpc("love_clock"),
  ]);
  if (letters.error || content.error || clock.error) throw new Error("No se pudo abrir el panel. Comprueba que ejecutaste la configuración de Supabase.");
  const values = Object.fromEntries((content.data ?? []).map(row => [row.key, row.data]));
  return { now: Number(clock.data), settings: { ...defaultSiteSettings, ...values.settings }, moods: values.moods ?? moodLetters,
    letters: await Promise.all((letters.data as DatabaseLetter[]).map(async row => ({
      id: row.id, release: Date.parse(row.release_at), title: row.title, symbol: row.symbol, body: row.body,
      gesture: row.gesture, song: row.song, photo: await mediaUrl(row.photo_path), audio: await mediaUrl(row.audio_path),
    }))),
  };
}

export async function saveAdmin(form: FormData): Promise<AdminSnapshot> {
  if (!usesSupabase) return local("/api/editar", { method: "POST", body: form });
  const client = await supabase();
  const action = form.get("action");
  if (action === "settings" || action === "moods") {
    const input = JSON.parse(String(form.get("value")));
    const data = action === "settings" ? validateSettings(input) : validateMoods(input);
    const { error } = await client.from("love_content").upsert({ key: action, data });
    if (error) throw new Error("No se pudieron guardar los cambios. Comprueba tu sesión de administrador.");
  } else if (action === "randomize") {
    const { error } = await client.rpc("love_randomize_hours");
    if (error) throw new Error("No se pudieron sortear los horarios.");
  } else {
    const id = Number(form.get("id"));
    const title = String(form.get("title") ?? "").trim();
    const body = String(form.get("body") ?? "").trim();
    const gesture = String(form.get("gesture") ?? "").trim();
    const songTitle = String(form.get("songTitle") ?? "").trim();
    const songUrl = String(form.get("songUrl") ?? "").trim();
    if (!Number.isInteger(id) || id < 1 || id > 15 || !title || title.length > 120 || !body || body.length > 12000 || gesture.length > 500) throw new Error("Revisa el título y el texto de la carta.");
    if (Boolean(songTitle) !== Boolean(songUrl) || songTitle.length > 200 || songUrl.length > 2000) throw new Error("Completa el nombre y el enlace de la canción.");
    if (songUrl) { try { const url = new URL(songUrl); if (url.protocol !== "https:" || url.username || url.password) throw new Error(); } catch { throw new Error("Usa un enlace HTTPS válido para la canción."); } }
    const { data: current, error: readError } = await client.from("love_letters").select("release_at").eq("id", id).single();
    const { data: clock, error: clockError } = await client.rpc("love_clock");
    if (readError || clockError) throw new Error("No se pudo leer la carta. Vuelve a iniciar sesión.");
    const update: Record<string, unknown> = { title, body, gesture, song: songUrl ? { title: songTitle, url: songUrl } : null };
    update.release_at = new Date(releaseForTime(id, String(form.get("releaseTime")), Date.parse(current.release_at), Number(clock))).toISOString();
    const uploaded: string[] = [];
    try {
      for (const kind of ["photo", "audio"] as const) {
        const file = form.get(kind);
        if (file instanceof File && file.size) {
          const types: Record<string, string> = kind === "photo" ? { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } : { "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-wav": "wav", "audio/webm": "webm" };
          const extension = types[file.type];
          if (!extension || file.size > (kind === "photo" ? 10 : 30) * 1024 * 1024) throw new Error(kind === "photo" ? "Usa una foto JPG, PNG o WebP de hasta 10 MB." : "Usa un audio de hasta 30 MB en un formato compatible.");
          const name = `${id}/${kind}/${crypto.randomUUID()}.${extension}`;
          const { error } = await client.storage.from("love-media").upload(name, file, { contentType: file.type, upsert: false });
          if (error) throw new Error("No se pudo subir el archivo. Revisa tu conexión y vuelve a intentar.");
          uploaded.push(name);
          update[`${kind}_path`] = name;
        } else if (form.get(`remove-${kind}`) === "true") update[`${kind}_path`] = null;
      }
      const { error } = await client.from("love_letters").update(update).eq("id", id).select("id").single();
      if (error) throw new Error("No se pudo guardar la carta. Conserva el lunes a las 09:00 y cambia solo horarios pendientes hasta las 22:00.");
    } catch (error) {
      if (uploaded.length) await client.storage.from("love-media").remove(uploaded);
      throw error;
    }
  }
  return getAdminSnapshot();
}

export async function previewMedia(url: string, signal: AbortSignal): Promise<Blob> {
  const response = await fetch(usesSupabase ? url : `${url}?preview=1`, { signal, cache: "no-store", headers: usesSupabase ? undefined : headers });
  if (!response.ok) throw new Error("No se pudo cargar el archivo.");
  return response.blob();
}

export async function downloadReminders() {
  const calendar = await getCalendar();
  const content = reminderCalendar(calendar.days, calendar.now, window.location.origin + sitePath("/"));
  const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url; link.download = "nuestras-cartitas.ics";
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
