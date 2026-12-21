import { test } from "node:test";
import assert from "node:assert/strict";
import { reminderCalendar } from "../lib/letter-reminders.ts";
import { letters, start } from "../lib/love-calendar.ts";

test("los recordatorios marcan los 15 días sin revelar las horas de apertura", () => {
  const content = reminderCalendar(letters, start - 1, "https://nuestro-rincon.example");
  const unfolded = content.replace(/\r\n /g, "");
  assert.equal((content.match(/BEGIN:VEVENT/g) || []).length, 15);
  assert.equal((content.match(/BEGIN:VALARM/g) || []).length, 15);
  assert.equal((content.match(/TRIGGER:PT8H/g) || []).length, 15);
  assert.ok(content.includes("DTSTART;VALUE=DATE:20261221\r\n"));
  assert.ok(content.includes("DTEND;VALUE=DATE:20261222\r\n"));
  assert.ok(!/^DTSTART:\d{8}T/m.test(content));
  assert.ok(unfolded.includes("URL:https://nuestro-rincon.example/?carta=1#cartas"));
  for (const letter of letters) {
    const expected = new Date(letter.release - 5 * 3_600_000).toISOString().slice(0, 10).replace(/-/g, "");
    assert.ok(content.includes(`DTSTART;VALUE=DATE:${expected}\r\n`));
    assert.ok(!unfolded.includes(letter.title));
    assert.ok(!unfolded.includes(letter.body));
  }
});

test("el calendario omite cartas abiertas y cambiar la hora no revela el nuevo horario", () => {
  const changed = letters.map(letter => letter.id === 2 ? { ...letter, release: letter.release + 60_000 } : letter);
  const content = reminderCalendar(changed, start, "https://example.com");
  assert.equal((content.match(/BEGIN:VEVENT/g) || []).length, 14);
  assert.ok(!content.includes("UID:cerquita-carta-1@"));
  assert.ok(content.includes("DTSTART;VALUE=DATE:20261222"));
  assert.equal(content, reminderCalendar(letters, start, "https://example.com"));
  const complete = reminderCalendar(letters, letters[14].release, "https://example.com");
  assert.ok(!complete.includes("BEGIN:VEVENT"));
});

test("el archivo iCalendar conserva UTF-8 y respeta las líneas de 75 octetos", () => {
  const content = reminderCalendar(letters, start - 1, `https://${"a".repeat(63)}.${"b".repeat(50)}.example`);
  assert.ok(content.endsWith("END:VCALENDAR\r\n"));
  assert.ok(content.includes("SUMMARY:Hoy tienes una cartita ♡"));
  assert.ok(content.split("\r\n").every(line => Buffer.byteLength(line, "utf8") <= 75));
  assert.ok(!content.includes("\ufffd"));
});
