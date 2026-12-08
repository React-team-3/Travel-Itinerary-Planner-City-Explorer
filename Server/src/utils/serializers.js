import { formatCalendarDate } from "./time.js";

// Allow-list, never a deny-list: a field added to the User model later (a
// token, a hash, ...) stays private until someone deliberately lists it here.
const PUBLIC_USER_FIELDS = [
  "id",
  "name",
  "email",
  "photoUrl",
  "interests",
  "preferredCurrency",
  "travelStyle",
  "dateOfBirth",
  "gender",
  "address",
  "city",
  "country",
  "timezone",
  "language",
  "receiveInspiration",
  "createdAt",
  "updatedAt",
];

/** User row -> the object the API is allowed to return. */
export function toPublicUser(user) {
  if (!user) return null;
  const out = {};
  for (const field of PUBLIC_USER_FIELDS) {
    if (field in user) out[field] = user[field];
  }
  if (out.dateOfBirth instanceof Date) {
    out.dateOfBirth = formatCalendarDate(out.dateOfBirth);
  }
  for (const field of ["createdAt", "updatedAt"]) {
    if (out[field] instanceof Date) out[field] = out[field].toISOString();
  }
  return out;
}

/**
 * Prisma Decimal (or string/number/null) -> JS number.
 * Money columns are DECIMAL(10,2): at most 10 significant digits, so a double
 * represents them exactly enough for display and for summing in cents.
 */
export function decimalToNumber(value) {
  if (value === null || value === undefined) return null;
  const n = typeof value === "number" ? value : Number(value.toString());
  return Number.isFinite(n) ? n : null;
}
