import { firstDate, dayMs, start } from "./calendar-schedule.ts";
import { moodLetters } from "./mood-letters.ts";
import type { Mood } from "./mood-letters.ts";
import { defaultSiteSettings } from "./site-settings.ts";
import type { SiteSettings } from "./site-settings.ts";

export function validateSettings(input: unknown): SiteSettings {
  if (!input || typeof input !== "object") throw new Error("Completa los textos de la página.");
  const value = input as Record<string, unknown>;
  const result = { ...defaultSiteSettings };
  for (const field of Object.keys(result) as (keyof SiteSettings)[]) {
    const text = value[field];
    const max = field === "description" ? 500 : field === "footerText" ? 160 : 80;
    if (typeof text !== "string" || !text.trim() || text.trim().length > max) throw new Error(`Revisa el campo ${field}: admite hasta ${max} caracteres.`);
    result[field] = text.trim();
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result.anniversary) || !Number.isFinite(Date.parse(result.anniversary + "T00:00:00Z")) || new Date(result.anniversary + "T00:00:00Z").toISOString().slice(0, 10) !== result.anniversary) throw new Error("Elige una fecha de aniversario válida.");
  return result;
}

export function validateMoods(input: unknown): Mood[] {
  if (!Array.isArray(input) || input.length !== moodLetters.length) throw new Error("Conserva las ocho situaciones de las cartitas.");
  return moodLetters.map(original => {
    const mood = input.find(value => value?.id === original.id);
    if (!mood || typeof mood.title !== "string" || !mood.title.trim() || mood.title.length > 100 || typeof mood.icon !== "string" || !mood.icon.trim() || mood.icon.length > 12 || !Array.isArray(mood.letters) || mood.letters.length < 2 || mood.letters.length > 12) throw new Error("Cada situación necesita un título y entre 2 y 12 mensajes.");
    return { id: original.id, title: mood.title.trim(), icon: mood.icon.trim(), letters: mood.letters.map((letter: Record<string, unknown>) => {
      if (!letter || typeof letter.title !== "string" || !letter.title.trim() || letter.title.length > 120 || typeof letter.body !== "string" || !letter.body.trim() || letter.body.length > 12000 || (letter.gesture !== undefined && (typeof letter.gesture !== "string" || letter.gesture.length > 500))) throw new Error("Cada mensaje necesita un título y un texto, con un detalle opcional de hasta 500 caracteres.");
      return { title: letter.title.trim(), body: letter.body.trim(), gesture: typeof letter.gesture === "string" ? letter.gesture.trim() : "" };
    }) };
  });
}

export function releaseForTime(id: number, time: string, previous: number, now: number): number {
  if (!/^([01]\d|2[0-2]):[0-5]\d$/.test(time) || time > "22:00") throw new Error("Elige una hora entre las 00:00 y las 22:00.");
  const [hours, minutes] = time.split(":").map(Number);
  const release = firstDate + (id - 1) * dayMs + (hours * 60 + minutes) * 60_000;
  if (id === 1 && release !== start) throw new Error("La primera carta conserva el lunes 21 a las 09:00.");
  if (release !== previous && (previous <= now || release <= now)) throw new Error("Solo puedes cambiar horarios de cartas pendientes y hacia un momento futuro.");
  return release;
}
