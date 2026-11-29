import { describe, it, expect } from "vitest";
import { loadEnv, EnvError } from "../src/config/env.js";

const base = { DATABASE_URL: "postgresql://u:p@host:5432/db" };

describe("loadEnv()", () => {
  it("applies defaults", () => {
    const env = loadEnv(base);
    expect(env).toMatchObject({
      NODE_ENV: "development",
      PORT: 5000,
      CORS_ORIGINS: ["http://localhost:5173"],
      TRUST_PROXY_HOPS: 0,
      GLOBAL_RATE_LIMIT_MAX: 600,
      EMAIL_DRIVER: "console",
      STORAGE_DRIVER: "local",
      UPLOAD_DIR: ".uploads",
    });
  });

  it("is frozen", () => {
    expect(Object.isFrozen(loadEnv(base))).toBe(true);
  });

  it("requires DATABASE_URL and says so by name", () => {
    expect(() => loadEnv({})).toThrow(EnvError);
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
  });

  it("can skip the database requirement", () => {
    expect(loadEnv({}, { requireDatabase: false }).DATABASE_URL).toBeUndefined();
  });

  it("rejects a non-postgres connection string", () => {
    expect(() => loadEnv({ DATABASE_URL: "mysql://u:p@h/db" })).toThrow(/postgres/);
    expect(() => loadEnv({ DATABASE_URL: "YOUR_NEON_CONNECTION_STRING" })).toThrow(/DATABASE_URL/);
  });

  it("does not echo the connection string (and its password) in the error", () => {
    try {
      loadEnv({ DATABASE_URL: "mysql://admin:topsecret@h/db" });
    } catch (err) {
      expect(err.message).not.toContain("topsecret");
    }
  });

  it("treats empty strings as unset", () => {
    expect(loadEnv({ ...base, PORT: "", CORS_ORIGINS: "" }).PORT).toBe(5000);
  });

  it("parses PORT and rejects out-of-range values", () => {
    expect(loadEnv({ ...base, PORT: "8080" }).PORT).toBe(8080);
    expect(() => loadEnv({ ...base, PORT: "0" })).toThrow(/PORT/);
    expect(() => loadEnv({ ...base, PORT: "70000" })).toThrow(/PORT/);
    expect(() => loadEnv({ ...base, PORT: "abc" })).toThrow(/PORT/);
  });

  it("parses a comma-separated origin list", () => {
    const env = loadEnv({ ...base, CORS_ORIGINS: "http://localhost:3000 , https://tripcraft.example" });
    expect(env.CORS_ORIGINS).toEqual(["http://localhost:3000", "https://tripcraft.example"]);
  });

  it("rejects origins with a path, a trailing slash or no scheme", () => {
    for (const bad of ["http://localhost:5173/", "http://localhost:5173/app", "localhost:5173", "*"]) {
      expect(() => loadEnv({ ...base, CORS_ORIGINS: bad })).toThrow(/CORS_ORIGINS/);
    }
  });

  it("rejects an unknown NODE_ENV and a boolean-ish TRUST_PROXY_HOPS", () => {
    expect(() => loadEnv({ ...base, NODE_ENV: "staging" })).toThrow(/NODE_ENV/);
    expect(() => loadEnv({ ...base, TRUST_PROXY_HOPS: "true" })).toThrow(/TRUST_PROXY_HOPS/);
  });

  it("refuses the development-only drivers in production", () => {
    expect(() => loadEnv({ ...base, NODE_ENV: "production" })).toThrow(/EMAIL_DRIVER[\s\S]*STORAGE_DRIVER/);
  });
});
