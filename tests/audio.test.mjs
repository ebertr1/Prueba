import { test } from "node:test";
import assert from "node:assert/strict";
import { audioMimeType, recordedAudio } from "../lib/audio-formats.ts";

test("las grabaciones del navegador se convierten en archivos de audio compatibles", () => {
  const webm = recordedAudio([new Blob(["voz"], { type: "" })], "audio/webm;codecs=opus", "mi-voz-dia-2");
  assert.equal(webm.name, "mi-voz-dia-2.webm");
  assert.equal(webm.type, "audio/webm");
  assert.ok(webm.size > 0);

  const iphone = recordedAudio([new Blob(["voz"], { type: "" })], "audio/mp4", "mi-voz-dia-2");
  assert.equal(iphone.name, "mi-voz-dia-2.m4a");
  assert.equal(iphone.type, "audio/mp4");

  const firefox = recordedAudio([new Blob(["voz"], { type: "audio/ogg;codecs=opus" })], "", "mi-voz-dia-2");
  assert.equal(firefox.name, "mi-voz-dia-2.ogg");
  assert.equal(firefox.type, "audio/ogg");

  assert.equal(audioMimeType(" audio/webm;codecs=opus "), "audio/webm");
});

test("se rechazan grabaciones vacías o con formatos no admitidos", () => {
  assert.throws(() => recordedAudio([], "audio/webm", "vacio"), /No se recibió audio/);
  assert.throws(() => recordedAudio([new Blob(["voz"], { type: "" })], "audio/desconocido", "raro"), /formato no compatible/);
});
