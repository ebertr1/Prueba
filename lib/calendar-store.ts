import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { letters } from "./love-calendar.ts";
import { privateMedia } from "./private-media.ts";
import type { Letter, Song } from "./calendar-types.ts";
import { defaultSiteSettings } from "./site-settings.ts";
import type { SiteSettings } from "./site-settings.ts";
import { moodLetters } from "./mood-letters.ts";
import type { Mood } from "./mood-letters.ts";

export const mediaDirectory = process.env.LOVE_DATA_DIR
  ? path.resolve(/* turbopackIgnore: true */ process.env.LOVE_DATA_DIR)
  : path.join(process.cwd(), "private-media");
const storePath = path.join(mediaDirectory, "calendar.json");

export type StoredLetter = {
  title?: string;
  body?: string;
  gesture?: string;
  release?: number;
  song?: Song | null;
  photo?: string | null;
  audio?: string | null;
};
export type Store = Partial<Record<number, StoredLetter>> & { settings?: SiteSettings; moods?: Mood[] };

export async function readStore(): Promise<Store> {
  try {
    return JSON.parse(await readFile(storePath, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

let writeQueue: Promise<unknown> = Promise.resolve();

// Serializa las actualizaciones y sustituye el JSON completo de forma atómica.
export function updateStore(change: (current: Store) => Store): Promise<void> {
  const operation = writeQueue.then(async () => {
    const next = change(await readStore());
    await mkdir(mediaDirectory, { recursive: true });
    const temporary = path.join(mediaDirectory, `.calendar-${randomUUID()}.tmp`);
    await writeFile(temporary, JSON.stringify(next, null, 2), { mode: 0o600 });
    await rename(temporary, storePath);
  });
  writeQueue = operation.catch(() => {});
  return operation;
}

export function mediaName(id: number, kind: "photo" | "audio", store: Store): string | null {
  const stored = store[id];
  if (stored && Object.hasOwn(stored, kind)) return stored[kind] ?? null;
  return privateMedia[id]?.[kind] ?? null;
}

export function mergeLetters(store: Store): Letter[] {
  return letters.map(letter => {
    const saved = store[letter.id] ?? {};
    return {
      ...letter,
      title: saved.title ?? letter.title,
      body: saved.body ?? letter.body,
      gesture: saved.gesture ?? letter.gesture,
      release: letter.id === 1 ? letter.release : saved.release ?? letter.release,
      song: saved.song === undefined ? letter.song : saved.song,
      photo: mediaName(letter.id, "photo", store) ? `/api/media/${letter.id}/photo` : null,
      audio: mediaName(letter.id, "audio", store) ? `/api/media/${letter.id}/audio` : null,
    };
  });
}

export async function readLetters(): Promise<Letter[]> {
  return mergeLetters(await readStore());
}

export function siteSettings(store: Store): SiteSettings {
  return { ...defaultSiteSettings, ...store.settings };
}

export async function adminSnapshot() {
  const store = await readStore();
  return { now: Date.now(), letters: mergeLetters(store), settings: siteSettings(store), moods: store.moods ?? moodLetters };
}
