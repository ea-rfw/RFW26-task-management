/* The practice runs on Los Angeles time, so that is what "today" means here —
   not the server's clock. Vercel runs in UTC, so without this the app rolls
   over to tomorrow at 5pm local, and a task ticked off on Tuesday evening
   lands in Wednesday's archive.

   Only *calendar dates* are zoned. An instant — created_at, completed_at —
   stays UTC, which is what a timestamp is for. */

export const TIME_ZONE = "America/Los_Angeles";

/* en-CA formats as YYYY-MM-DD, which is the shape everything else expects and
   sorts correctly as plain text. */
const ISO_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The calendar date in Los Angeles at the given instant. */
export const zonedISO = (at: Date = new Date()): string => ISO_FMT.format(at);

/** Day of the week in Los Angeles: 0 is Sunday, matching Date#getDay. */
export function zonedWeekday(at: Date = new Date()): number {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    weekday: "short",
  }).format(at);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(name);
}

/** Calendar arithmetic on a YYYY-MM-DD string, free of any timezone. */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  /* Built in UTC and read back in UTC so the shift is exactly `days`, with no
     daylight-saving hour creeping in and moving the date. */
  const at = new Date(Date.UTC(y, m - 1, d + days));
  return at.toISOString().slice(0, 10);
}

/** The Monday of the week containing `iso`. */
export function mondayOf(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  /* getUTCDay is 0 for Sunday, which belongs to the week that just ended. */
  return addDays(iso, -((dow + 6) % 7));
}

export const dayOfMonth = (iso: string) => Number(iso.slice(8, 10));
export const monthOf = (iso: string) => iso.slice(0, 7);
