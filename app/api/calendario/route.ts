import { calendarAt } from "../../../lib/love-calendar";
import { mergeLetters, readStore, siteSettings } from "../../../lib/calendar-store";
import { moodLetters } from "../../../lib/mood-letters";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = await readStore();
  const settings = siteSettings(store);
  return Response.json({ ...calendarAt(Date.now(), mergeLetters(store)), anniversary: settings.anniversary, settings, moods: store.moods ?? moodLetters }, {headers: {"Cache-Control":"no-store, private, max-age=0"}});
}
