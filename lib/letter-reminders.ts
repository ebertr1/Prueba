import type { CalendarDay } from "./calendar-types.ts";

const timestamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
const escapeText = (text: string) => text.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
const calendarDate = (ms: number) => {
  const parts = new Intl.DateTimeFormat("en", { timeZone: "America/Guayaquil", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(ms);
  return ["year", "month", "day"].map(type => parts.find(part => part.type === type)!.value).join("");
};

// iCalendar limita las líneas a 75 octetos; el plegado respeta los caracteres UTF-8.
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  let result = "";
  let length = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (length + size > 75) { result += "\r\n "; length = 1; }
    result += character;
    length += size;
  }
  return result;
}

export function reminderCalendar(days: Pick<CalendarDay, "id" | "release">[], now: number, origin: string): string {
  const base = new URL(origin.endsWith("/") ? origin : origin + "/");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cerquita de ti//Cartitas//ES", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Cartitas de amor"];
  for (const day of days.filter(day => day.release > now)) {
    const url = new URL(`./?carta=${day.id}#cartas`, base).href;
    lines.push(
      "BEGIN:VEVENT",
      `UID:cerquita-carta-${day.id}@${base.hostname}`,
      `DTSTAMP:${timestamp(now)}`,
      `DTSTART;VALUE=DATE:${calendarDate(day.release)}`,
      `DTEND;VALUE=DATE:${calendarDate(day.release + 86_400_000)}`,
      "SUMMARY:Hoy tienes una cartita ♡",
      `DESCRIPTION:${escapeText(`Hoy te espera una cartita. Entra para ver cuánto falta; el momento de abrirla es una sorpresa.\n${url}`)}`,
      `URL:${url}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      // Un aviso por la mañana sobre un evento de todo el día, sin revelar la apertura.
      "TRIGGER:PT8H",
      "DESCRIPTION:Hoy tienes una cartita. Entra para ver cuánto falta ♡",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
