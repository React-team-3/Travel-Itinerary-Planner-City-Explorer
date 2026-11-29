import { describe, it, expect } from "vitest";
import { toPublicUser, decimalToNumber } from "../src/utils/serializers.js";

describe("toPublicUser()", () => {
  const row = {
    id: "3b241101-e2bb-4255-8caf-4136c566a962",
    name: "Aya",
    email: "aya@example.com",
    passwordHash: "$2a$12$secret",
    passwordChangedAt: new Date("2026-11-01T10:00:00Z"),
    photoUrl: null,
    interests: ["Food"],
    preferredCurrency: "USD",
    travelStyle: "Adventure",
    dateOfBirth: new Date(Date.UTC(1999, 0, 1)),
    timezone: "Africa/Cairo",
    language: "English",
    receiveInspiration: true,
    createdAt: new Date("2026-11-16T11:28:41.000Z"),
    updatedAt: new Date("2026-11-17T08:00:00.000Z"),
    refreshTokens: [{ tokenHash: "abc" }],
    somethingAddedLater: "private",
  };

  it("never exposes the hash, token relations or fields nobody listed", () => {
    const out = toPublicUser(row);
    expect(out).not.toHaveProperty("passwordHash");
    expect(out).not.toHaveProperty("passwordChangedAt");
    expect(out).not.toHaveProperty("refreshTokens");
    expect(out).not.toHaveProperty("somethingAddedLater");
    expect(JSON.stringify(out)).not.toContain("secret");
  });

  it("returns the date of birth as a calendar day and timestamps as ISO", () => {
    const out = toPublicUser(row);
    expect(out.dateOfBirth).toBe("1999-01-01");
    expect(out.createdAt).toBe("2026-11-16T11:28:41.000Z");
    expect(out.updatedAt).toBe("2026-11-17T08:00:00.000Z");
  });

  it("works with the current schema (no profile fields yet) and with null", () => {
    const out = toPublicUser({ id: "1", name: "A", email: "a@b.co", passwordHash: "x", interests: [] });
    expect(out).toEqual({ id: "1", name: "A", email: "a@b.co", interests: [] });
    expect(toPublicUser(null)).toBeNull();
  });

  it("keeps a null date of birth as null", () => {
    expect(toPublicUser({ id: "1", dateOfBirth: null }).dateOfBirth).toBeNull();
  });
});

describe("decimalToNumber()", () => {
  it("converts Decimal-like objects, strings and numbers", () => {
    expect(decimalToNumber({ toString: () => "1234.50" })).toBe(1234.5);
    expect(decimalToNumber("19.99")).toBe(19.99);
    expect(decimalToNumber(7)).toBe(7);
    expect(decimalToNumber(0)).toBe(0);
  });

  it("returns null for null/undefined/garbage", () => {
    expect(decimalToNumber(null)).toBeNull();
    expect(decimalToNumber(undefined)).toBeNull();
    expect(decimalToNumber("abc")).toBeNull();
    expect(decimalToNumber(NaN)).toBeNull();
  });
});
