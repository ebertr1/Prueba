import { test } from "node:test";
import assert from "node:assert/strict";
import { createAdminSession, hasAdminSession, sessionSeconds } from "../lib/admin-session.ts";
import { releaseForTime, validateMoods, validateSettings } from "../lib/admin-validation.ts";
import { defaultSiteSettings } from "../lib/site-settings.ts";
import { moodLetters } from "../lib/mood-letters.ts";
import { firstDate, dayMs, start } from "../lib/calendar-schedule.ts";
import { reminderCalendar } from "../lib/letter-reminders.ts";

test("la sesión de administrador caduca y deja de ser válida al cambiar la contraseña", () => {
  const previous = process.env.LOVE_ADMIN_PASSWORD;
  const now = Date.parse("2026-12-20T10:00:00Z");
  try {
    process.env.LOVE_ADMIN_PASSWORD = "clave-de-prueba";
    const token = createAdminSession("clave-de-prueba", now);
    const request = new Request("http://localhost/admin/", { headers: { cookie: `cerquita_admin=${token}` } });
    assert.equal(hasAdminSession(request, now), true);
    assert.equal(hasAdminSession(request, now + sessionSeconds * 1000), false);
    assert.equal(hasAdminSession(new Request("http://localhost/admin/"), now), false);
    process.env.LOVE_ADMIN_PASSWORD = "otra-clave";
    assert.equal(hasAdminSession(request, now), false);
  } finally { if (previous === undefined) delete process.env.LOVE_ADMIN_PASSWORD; else process.env.LOVE_ADMIN_PASSWORD = previous; }
});

test("el administrador cambia horas pendientes sin alterar el primer lunes ni volver a bloquear cartas", () => {
  const now = firstDate - dayMs;
  assert.equal(releaseForTime(1, "09:00", start, now), start);
  assert.throws(() => releaseForTime(1, "10:00", start, now), /09:00/);
  assert.equal(releaseForTime(2, "22:00", firstDate + dayMs + 600 * 60_000, now), firstDate + dayMs + 1320 * 60_000);
  for (const invalid of ["22:01", "23:00", "9:00", "hola"]) assert.throws(() => releaseForTime(2, invalid, firstDate + dayMs, now));
  assert.throws(() => releaseForTime(2, "21:00", firstDate + dayMs + 600 * 60_000, firstDate + 3 * dayMs));
});

test("los textos de la página y los mensajes se validan antes de guardarlos", () => {
  assert.deepEqual(validateSettings(defaultSiteSettings), defaultSiteSettings);
  assert.throws(() => validateSettings({ ...defaultSiteSettings, authorName: "" }));
  assert.throws(() => validateSettings({ ...defaultSiteSettings, anniversary: "2026-02-30" }));
  assert.equal(validateMoods(moodLetters).length, 8);
  assert.throws(() => validateMoods(moodLetters.map((mood, index) => index === 0 ? { ...mood, letters: [mood.letters[0]] } : mood)));
});

test("los enlaces de recordatorios respetan la subcarpeta de GitHub Pages", () => {
  const content = reminderCalendar([{ id: 1, release: start }], start - 1, "https://ebertr1.github.io/Prueba/").replace(/\r\n /g, "");
  assert.ok(content.includes("URL:https://ebertr1.github.io/Prueba/?carta=1#cartas"));
  assert.ok(content.includes("DTSTART;VALUE=DATE:20261221"));
});
