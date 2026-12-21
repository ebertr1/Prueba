import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarAt, start, firstDate, dayMs, letters } from "../lib/love-calendar.ts";

test("15 cartas diarias: primer lunes a las 09:00 y las demás como máximo a las 22:00 de Ecuador", () => {
  assert.equal(letters.length, 15);
  assert.equal(new Date(start).toISOString(), "2026-12-21T14:00:00.000Z");
  assert.equal(letters[0].release, start);
  const times = new Set();
  for (const [index, letter] of letters.entries()) {
    const minutes = (letter.release - firstDate - index * dayMs) / 60_000;
    assert.ok(minutes >= 480 && minutes <= 1320);
    times.add(minutes);
    assert.ok(letter.body.length > 0);
    assert.ok(letter.title.length > 0);
  }
  assert.ok(times.size > 10, "Los horarios deben variar entre los días.");
  assert.equal(new Date(letters[14].release - 5 * 3_600_000).toISOString().slice(0, 10), "2027-01-04");
});

test("el servidor libera cada carta exactamente a su hora y nunca envía las futuras", () => {
  for (const [index, letter] of letters.entries()) {
    for (const [now, expected] of [[letter.release - 1, index], [letter.release, index + 1]]) {
      const data = calendarAt(now);
      assert.equal(data.days.filter(day => day.unlocked).length, expected);
      for (const day of data.days) {
        if (!day.unlocked) assert.deepEqual(Object.keys(day).sort(), ["id", "release", "unlocked"]);
        else assert.ok(day.body);
      }
    }
  }
  assert.equal(calendarAt(start + 30 * dayMs).days.filter(day => day.unlocked).length, 15);
});

test("las cartas editadas y sus archivos conservan el bloqueo por hora", () => {
  const edited = letters.map(letter => letter.id === 2 ? {
    ...letter, title: "Una sorpresa personal", body: "Solo después de la hora",
    photo: "/api/media/2/photo", audio: "/api/media/2/audio",
    song: { title: "Nuestra canción", url: "https://example.com/cancion" },
  } : letter);
  assert.deepEqual(calendarAt(edited[1].release - 1, edited).days[1], {
    id: 2, release: edited[1].release, unlocked: false,
  });
  const opened = calendarAt(edited[1].release, edited).days[1];
  assert.equal(opened.body, "Solo después de la hora");
  assert.equal(opened.song.title, "Nuestra canción");
  assert.equal(opened.audio, "/api/media/2/audio");
});
