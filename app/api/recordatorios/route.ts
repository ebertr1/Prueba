import { readLetters } from "../../../lib/calendar-store";
import { reminderCalendar } from "../../../lib/letter-reminders";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const address = new URL(request.url);
  const host = request.headers.get("host");
  if (host) address.host = host;
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  if (protocol === "https" || protocol === "http") address.protocol = `${protocol}:`;
  const content = reminderCalendar(await readLetters(), Date.now(), address.origin);
  return new Response(content, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="nuestras-cartitas.ics"',
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
