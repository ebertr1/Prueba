export type Song = { title: string; url: string };

export type Letter = {
  id: number;
  release: number;
  title: string;
  symbol: string;
  body: string;
  gesture: string;
  photo: string | null;
  audio: string | null;
  song: Song | null;
};

export type CalendarDay = Pick<Letter, "id" | "release"> &
  Partial<Omit<Letter, "id" | "release">> & { unlocked: boolean };

export type Calendar = {
  now: number;
  start: number;
  anniversary: string;
  days: CalendarDay[];
  settings?: SiteSettings;
  moods?: Mood[];
};
import type { SiteSettings } from "./site-settings.ts";
import type { Mood } from "./mood-letters.ts";


export type AdminSnapshot = { now: number; letters: Letter[]; settings: SiteSettings; moods: Mood[] };
