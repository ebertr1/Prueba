import { test } from "node:test";
import assert from "node:assert/strict";
import { editorAccess } from "../lib/editor-auth.ts";

test("la edición y las vistas previas requieren la clave en producción", () => {
  const previousKey = process.env.LOVE_EDITOR_KEY;
  const previousMode = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    process.env.LOVE_EDITOR_KEY = "clave-de-prueba";
    const authorized = { "x-love-editor": "1", "x-love-editor-key": "clave-de-prueba" };
    const request = headers => new Request("http://localhost:3000/api/editar", { headers });
    assert.equal(editorAccess(request({})).status, 401);
    assert.equal(editorAccess(request({ "x-love-editor": "1" })).status, 401);
    assert.equal(editorAccess(request(authorized)), null);
    assert.equal(editorAccess(request({ ...authorized, origin: "https://otro-sitio.example" })).status, 403);
    assert.equal(editorAccess(request({ ...authorized, origin: "null" })).status, 403);
    assert.equal(editorAccess(request({ ...authorized, host: "mi-sitio.example", origin: "https://mi-sitio.example" })), null);
    delete process.env.LOVE_EDITOR_KEY;
    assert.equal(editorAccess(request({ "x-love-editor": "1" })).status, 503);
    process.env.NODE_ENV = "development";
    assert.equal(editorAccess(request({ "x-love-editor": "1" })), null);
    assert.equal(editorAccess(request({ "x-love-editor": "1", "x-forwarded-for": "203.0.113.1" })).status, 503);
  } finally {
    if (previousKey === undefined) delete process.env.LOVE_EDITOR_KEY;
    else process.env.LOVE_EDITOR_KEY = previousKey;
    if (previousMode === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousMode;
  }
});
