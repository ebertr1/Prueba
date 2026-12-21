import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomInt, randomUUID } from "node:crypto";
import { editorAccess } from "../../../lib/editor-auth";
import { firstDate, dayMs, letters } from "../../../lib/love-calendar";
import { adminSnapshot, mediaDirectory, mergeLetters, readLetters, updateStore } from "../../../lib/calendar-store";
import { releaseForTime, validateMoods, validateSettings } from "../../../lib/admin-validation";
import type { StoredLetter } from "../../../lib/calendar-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store, private" };
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers });
const photoTypes: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const audioTypes: Record<string, string> = { "audio/mpeg": ".mp3", "audio/mp3": ".mp3", "audio/mp4": ".m4a", "audio/x-m4a": ".m4a", "audio/aac": ".aac", "audio/ogg": ".ogg", "audio/wav": ".wav", "audio/x-wav": ".wav", "audio/webm": ".webm" };

export async function GET(request: Request) {
  const denied = editorAccess(request);
  if (denied) return denied;
  try {
    return reply(await adminSnapshot());
  } catch {
    return reply({ error: "No se pudieron leer las cartitas guardadas." }, 500);
  }
}

export async function POST(request: Request) {
  const denied = editorAccess(request);
  if (denied) return denied;
  if (Number(request.headers.get("content-length")) > 42 * 1024 * 1024) {
    return reply({ error: "Los archivos son demasiado grandes: foto hasta 10 MB y audio hasta 30 MB." }, 413);
  }
  const created: string[] = [];
  let saved = false;
  try {
    const form = await request.formData();
    if (form.get("action") === "settings" || form.get("action") === "moods") {
      const action = String(form.get("action"));
      try {
        const value = JSON.parse(String(form.get("value") ?? "null"));
        if (action === "settings") { const settings = validateSettings(value); await updateStore(store => ({ ...store, settings })); }
        else { const moods = validateMoods(value); await updateStore(store => ({ ...store, moods })); }
      } catch (error) { return reply({ error: error instanceof Error ? error.message : "Revisa el contenido." }, 400); }
      return reply(await adminSnapshot());
    }
    if (form.get("action") === "randomize") {
      const now = Date.now();
      await updateStore(store => {
        const next = { ...store };
        for (const letter of mergeLetters(store)) {
          if (letter.id === 1 || letter.release <= now) continue;
          const midnight = firstDate + (letter.id - 1) * dayMs;
          // No vuelve a bloquear una carta abierta ni adelanta una carta al pasado.
          const earliest = Math.max(480, Math.floor((now - midnight) / 60_000) + 1);
          if (earliest > 1320) continue;
          next[letter.id] = { ...next[letter.id], release: midnight + randomInt(earliest, 1321) * 60_000 };
        }
        return next;
      });
      return reply(await adminSnapshot());
    }
    const id = Number(form.get("id"));
    if (!Number.isInteger(id) || !letters.some(letter => letter.id === id)) return reply({ error: "Esa cartita no existe." }, 400);
    const title = String(form.get("title") ?? "").trim();
    const body = String(form.get("body") ?? "").trim();
    const gesture = String(form.get("gesture") ?? "").trim();
    const songTitle = String(form.get("songTitle") ?? "").trim();
    const songUrl = String(form.get("songUrl") ?? "").trim();
    if (!title || !body || title.length > 120 || body.length > 12000 || gesture.length > 500 || songTitle.length > 200 || songUrl.length > 2000) {
      return reply({ error: "Escribe un título (hasta 120 caracteres) y una carta (hasta 12.000). El detalle admite 500 caracteres." }, 400);
    }
    if (Boolean(songTitle) !== Boolean(songUrl)) return reply({ error: "Completa el título y el enlace de la canción, o deja ambos vacíos." }, 400);
    if (songUrl) {
      try {
        const url = new URL(songUrl);
        if (url.protocol !== "https:" || url.username || url.password) throw new Error("invalid");
      } catch {
        return reply({ error: "Usa un enlace HTTPS válido para la canción." }, 400);
      }
    }
    const update: StoredLetter = { title, body, gesture, song: songUrl ? { title: songTitle, url: songUrl } : null };
    const current = (await readLetters()).find(letter => letter.id === id)!;
    if (form.has("releaseTime")) {
      try { update.release = releaseForTime(id, String(form.get("releaseTime")), current.release, Date.now()); }
      catch (error) { return reply({ error: (error as Error).message }, 400); }
    }
    const uploads: { kind: "photo" | "audio"; file: File; extension: string }[] = [];
    for (const kind of ["photo", "audio"] as const) {
      const file = form.get(kind);
      if (file instanceof File && file.size > 0) {
        const extension = (kind === "photo" ? photoTypes : audioTypes)[file.type];
        if (!extension) return reply({ error: kind === "photo" ? "Usa una foto JPG, PNG o WebP." : "Usa audio MP3, M4A, AAC, OGG, WAV o WebM." }, 400);
        if (file.size > (kind === "photo" ? 10 : 30) * 1024 * 1024) return reply({ error: kind === "photo" ? "La foto debe pesar como máximo 10 MB." : "El audio debe pesar como máximo 30 MB." }, 413);
        uploads.push({ kind, file, extension });
      } else if (form.get(`remove-${kind}`) === "true") {
        update[kind] = null;
      }
    }
    await mkdir(mediaDirectory, { recursive: true });
    for (const { kind, file, extension } of uploads) {
      const name = `dia${id}-${kind}-${randomUUID()}${extension}`;
      const target = path.join(mediaDirectory, name);
      created.push(target);
      await writeFile(target, Buffer.from(await file.arrayBuffer()), { mode: 0o600 });
      update[kind] = name;
    }
    await updateStore(store => ({ ...store, [id]: { ...store[id], ...update } }));
    saved = true;
    return reply(await adminSnapshot());
  } catch {
    return reply({ error: "No se pudieron guardar los cambios. Inténtalo de nuevo." }, 500);
  } finally {
    if (!saved) await Promise.all(created.map(file => unlink(file).catch(() => {})));
  }
}
