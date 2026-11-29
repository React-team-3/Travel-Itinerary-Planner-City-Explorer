import { describe, it, expect } from "vitest";
import {
  parseFloatingDateTime,
  formatFloatingDateTime,
  parseCalendarDate,
  formatCalendarDate,
  isValidTimeZone,
  todayInTimeZone,
  assertUtcProcess,
} from "../src/utils/time.js";

// These tests run under several process timezones (npm run test:tz). Every
// expectation about parsing/formatting must therefore hold in ALL of them.

describe("floating date-times", () => {
  it("keeps the wall-clock time exactly as typed", () => {
    const d = parseFloatingDateTime("2026-07-04T09:30");
    expect(formatFloatingDateTime(d)).toBe("2026-07-04T09:30:00.000Z");
    expect([d.getUTCHours(), d.getUTCMinutes()]).toEqual([9, 30]);
  });

  it("accepts seconds, milliseconds and an optional Z", () => {
    expect(formatFloatingDateTime(parseFloatingDateTime("2026-07-04T09:30:15"))).toBe("2026-07-04T09:30:15.000Z");
    expect(formatFloatingDateTime(parseFloatingDateTime("2026-07-04T09:30:15.5Z"))).toBe("2026-07-04T09:30:15.500Z");
    expect(formatFloatingDateTime(parseFloatingDateTime("2026-07-04T09:30:15.123"))).toBe("2026-07-04T09:30:15.123Z");
  });

  it("does not move times that fall inside a DST gap of the process timezone", () => {
    // 02:30 on 2026-03-08 does not exist in America/Los_Angeles; local-time
    // parsing would shift it to 03:30. 00:30 on 2026-03-29 hits Europe's gap
    // region; 2026-04-24 00:30 is Egypt's. All must stay untouched.
    for (const s of ["2026-03-08T02:30", "2026-03-29T01:30", "2026-04-24T00:30", "2026-10-25T01:30"]) {
      const d = parseFloatingDateTime(s);
      expect(formatFloatingDateTime(d)).toBe(`${s}:00.000Z`);
    }
  });

  it("round-trips every minute of a day without drift", () => {
    for (let h = 0; h < 24; h++) {
      for (const m of [0, 15, 30, 59]) {
        const s = `2026-11-29T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
        expect(formatFloatingDateTime(parseFloatingDateTime(s)).slice(0, 16)).toBe(s);
      }
    }
  });

  it("rejects any explicit UTC offset", () => {
    for (const s of ["2026-07-04T09:30+02:00", "2026-07-04T09:30:00-05:00", "2026-07-04T09:30:00+0200"]) {
      expect(parseFloatingDateTime(s)).toBeNull();
    }
  });

  it("rejects impossible or malformed values", () => {
    for (const s of [
      "2026-02-30T10:00", // no such day
      "2026-13-01T10:00",
      "2026-07-04T24:00",
      "2026-07-04T10:60",
      "2026-07-04T10:00:60",
      "2026-07-04 10:00", // space instead of T
      "2026-07-04", // date only
      "10:00",
      "",
      "not a date",
    ]) {
      expect(parseFloatingDateTime(s)).toBeNull();
    }
    expect(parseFloatingDateTime(undefined)).toBeNull();
    expect(parseFloatingDateTime(1234)).toBeNull();
  });

  it("does not turn years 0-99 into 1900-1999", () => {
    expect(parseFloatingDateTime("0050-01-01T00:00").getUTCFullYear()).toBe(50);
  });

  it("accepts Feb 29 only in leap years", () => {
    expect(parseFloatingDateTime("2028-02-29T10:00")).not.toBeNull();
    expect(parseFloatingDateTime("2026-02-29T10:00")).toBeNull();
  });

  it("formatFloatingDateTime rejects non-dates", () => {
    expect(formatFloatingDateTime(new Date("nope"))).toBeNull();
    expect(formatFloatingDateTime("2026-01-01")).toBeNull();
  });
});

describe("calendar dates", () => {
  it("parses to 00:00Z and formats back to the same day", () => {
    const d = parseCalendarDate("2026-11-29");
    expect(d.toISOString()).toBe("2026-11-29T00:00:00.000Z");
    expect(formatCalendarDate(d)).toBe("2026-11-29");
  });

  it("keeps the day for first/last days of month and year", () => {
    for (const s of ["2026-01-01", "2026-12-31", "2028-02-29", "2026-03-01"]) {
      expect(formatCalendarDate(parseCalendarDate(s))).toBe(s);
    }
  });

  it("rejects non-date strings and impossible days", () => {
    for (const s of ["2026-02-30", "2026-11-29T00:00:00Z", "29/11/2026", "2026-1-1", ""]) {
      expect(parseCalendarDate(s)).toBeNull();
    }
    expect(formatCalendarDate(null)).toBeNull();
  });
});

describe("time zones", () => {
  it("validates IANA names", () => {
    expect(isValidTimeZone("Africa/Cairo")).toBe(true);
    expect(isValidTimeZone("America/Los_Angeles")).toBe(true);
    expect(isValidTimeZone("UTC")).toBe(true);
    for (const bad of ["(UTC+2) Cairo", "Mars/Olympus", "", "   ", null, undefined, 5]) {
      expect(isValidTimeZone(bad)).toBe(false);
    }
  });

  it("computes today's calendar day in the user's zone", () => {
    const now = new Date("2026-11-29T22:30:00Z");
    expect(todayInTimeZone("UTC", now)).toBe("2026-11-29");
    expect(todayInTimeZone("Africa/Cairo", now)).toBe("2026-11-30"); // UTC+2
    expect(todayInTimeZone("America/Los_Angeles", now)).toBe("2026-11-29"); // UTC-8
    expect(todayInTimeZone("Pacific/Kiritimati", now)).toBe("2026-11-30"); // UTC+14
    expect(todayInTimeZone("Pacific/Pago_Pago", new Date("2026-11-29T05:00:00Z"))).toBe("2026-11-28"); // UTC-11
  });

  it("falls back to UTC for a missing or invalid zone", () => {
    const now = new Date("2026-11-29T23:30:00Z");
    expect(todayInTimeZone(null, now)).toBe("2026-11-29");
    expect(todayInTimeZone("(UTC+2) Cairo", now)).toBe("2026-11-29");
  });
});

describe("assertUtcProcess()", () => {
  it("passes only when the process runs in UTC", () => {
    const tz = process.env.TZ;
    if (tz === undefined) return; // outside the TZ matrix: nothing to assert
    if (tz === "UTC") expect(() => assertUtcProcess()).not.toThrow();
    else expect(() => assertUtcProcess()).toThrow(/TZ=UTC/);
  });
});
