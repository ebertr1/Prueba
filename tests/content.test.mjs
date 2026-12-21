import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { moodLetters, pickDifferent, shuffle } from "../lib/mood-letters.ts";

const directory = await mkdtemp(path.join(tmpdir(), "cerquita-content-"));
process.env.LOVE_DATA_DIR = directory;
const { readLetters, readStore, updateStore, mergeLetters } = await import("../lib/calendar-store.ts");
after(() => rm(directory, { recursive: true, force: true }));

test("Ábreme cuando cambia el mensaje completo sin repetir el anterior", () => {
  assert.equal(moodLetters.length, 8);
  for (const mood of moodLetters) {
    assert.ok(mood.letters.length >= 3);
    let previous;
    for (let index = 0; index < 25; index++) {
      const next = pickDifferent(mood.letters, previous);
      assert.notEqual(next, previous);
      assert.ok(next.title.length > 0 && next.body.length > 100);
      previous = next;
    }
  }
  assert.deepEqual(shuffle(moodLetters).map(mood => mood.id).sort(), moodLetters.map(mood => mood.id).sort());
});

test("el contenido se guarda y las actualizaciones simultáneas no pierden cartas", async () => {
  assert.deepEqual(await readStore(), {});
  await Promise.all([
    updateStore(store => ({ ...store, 1: { title: "Mi carta editada", photo: "foto.jpg", audio: "voz.mp3" } })),
    updateStore(store => ({ ...store, 2: { body: "Otra carta personal", song: { title: "Para ti", url: "https://example.com/song" } } })),
  ]);
  const saved = await readLetters();
  assert.equal(saved[0].title, "Mi carta editada");
  assert.equal(saved[0].photo, "/api/media/1/photo");
  assert.equal(saved[0].audio, "/api/media/1/audio");
  assert.equal(saved[1].body, "Otra carta personal");
  assert.equal(saved[1].song.title, "Para ti");
  await updateStore(store => ({ ...store, 1: { ...store[1], photo: null, audio: null } }));
  const removed = await readLetters();
  assert.equal(removed[0].photo, null);
  assert.equal(removed[0].audio, null);
  assert.equal(removed[0].title, "Mi carta editada");
});


test("la primera carta conserva el lunes a las 09:00 aunque exista una hora guardada anterior", () => {
  const calendar = mergeLetters({
    1: { title: "Mi primera carta", release: Date.parse("2026-12-21T20:00:00-05:00") },
    2: { release: Date.parse("2026-12-22T18:30:00-05:00") },
  });
  assert.equal(calendar[0].release, Date.parse("2026-12-21T09:00:00-05:00"));
  assert.equal(calendar[0].title, "Mi primera carta");
  assert.equal(calendar[1].release, Date.parse("2026-12-22T18:30:00-05:00"));
});
