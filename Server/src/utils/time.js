/**
 * Date/time policy (see the backend plan, section "Date/time policy"):
 *
 *  - Calendar dates (trip start/end, expense date, dateOfBirth) are stored at
 *    00:00Z and exchanged as "YYYY-MM-DD". No timezone is involved.
 *  - Activity times are FLOATING wall-clock times ("09:00 where the traveller
 *    is"). They are stored in TIMESTAMP columns without a zone and are labelled
 *    "Z" only so JSON stays valid. They must never be shifted by the server's
 *    or the browser's timezone. Input is "YYYY-MM-DDTHH:mm[:ss[.sss]]" with an
 *    optional trailing "Z"; any other offset is rejected.
 *  - Instants (createdAt, ...) are normal UTC ISO strings.
 *
 * Every parser here is built on the UTC setters only, so results are the same
 * under any process TZ. The server is additionally pinned to TZ=UTC.
 */

const FLOATING_RE =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?Z?$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function buildUtc(year, month, day, hour = 0, minute = 0, second = 0, ms = 0) {
  // setUTCFullYear avoids Date.UTC's "years 0-99 mean 1900-1999" quirk.
  const d = new Date(0);
  d.setUTCFullYear(year, month - 1, day);
  d.setUTCHours(hour, minute, second, ms);
  // Round-trip check rejects overflow such as 2026-02-30 or hour 24.
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day ||
    d.getUTCHours() !== hour ||
    d.getUTCMinutes() !== minute ||
    d.getUTCSeconds() !== second ||
    d.getUTCMilliseconds() !== ms
  ) {
    return null;
  }
  return d;
}

/** "YYYY-MM-DDTHH:mm[:ss[.sss]][Z]" -> Date (UTC-labelled), or null if invalid. */
export function parseFloatingDateTime(value) {
  if (typeof value !== "string") return null;
  const m = FLOATING_RE.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s, frac] = m;
  const ms = frac ? Number(frac.padEnd(3, "0")) : 0;
  return buildUtc(+y, +mo, +d, +h, +mi, s ? +s : 0, ms);
}

/** Date -> "YYYY-MM-DDTHH:mm:ss.sssZ" (the Z is a label, not an instant). */
export function formatFloatingDateTime(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

/** "YYYY-MM-DD" -> Date at 00:00Z, or null if invalid. */
export function parseCalendarDate(value) {
  if (typeof value !== "string") return null;
  const m = DATE_RE.exec(value.trim());
  if (!m) return null;
  return buildUtc(+m[1], +m[2], +m[3]);
}

/** Date -> "YYYY-MM-DD" (UTC calendar day), or null if invalid. */
export function formatCalendarDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

export function isValidTimeZone(tz) {
  if (typeof tz !== "string" || tz.trim() === "") return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Today's calendar day ("YYYY-MM-DD") in the given IANA timezone.
 * Falls back to UTC when the zone is missing or invalid.
 */
export function todayInTimeZone(tz, now = new Date()) {
  const timeZone = isValidTimeZone(tz) ? tz : "UTC";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/**
 * Refuse to run unless the process timezone is UTC (checked in winter and
 * summer so DST zones that happen to be UTC+0 in one season are caught).
 */
export function assertUtcProcess() {
  const year = new Date().getFullYear();
  const offsets = [new Date(year, 0, 1, 12), new Date(year, 6, 1, 12)].map((d) =>
    d.getTimezoneOffset()
  );
  if (offsets.some((o) => o !== 0)) {
    const err = new Error(
      "The server must run with TZ=UTC (floating activity times and calendar " +
        "dates depend on it). Use `npm run dev` / `npm start`, which set it."
    );
    err.code = "NOT_UTC";
    throw err;
  }
}
