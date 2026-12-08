import { describe, it, expect } from "vitest";
import request from "supertest";
import { makeApp, testEnv } from "./helpers.js";

describe("existing endpoints are unchanged", () => {
  it("GET / returns the plain-text banner", async () => {
    const res = await request(makeApp()).get("/");
    expect(res.status).toBe(200);
    expect(res.text).toBe("TripCraft Backend is running!");
  });

  it("GET /api/health/db keeps its original success body", async () => {
    const res = await request(makeApp()).get("/api/health/db");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, message: "Database connected successfully" });
  });

  it("GET /api/health/db keeps its original failure body and hides the cause", async () => {
    const prisma = { $queryRaw: async () => { throw new Error("password authentication failed for user x"); } };
    const res = await request(makeApp({ prisma })).get("/api/health/db");
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, message: "Database connection failed" });
  });
});

describe("/api/v1 envelope", () => {
  it("GET /api/v1/health answers { success, data }", async () => {
    const res = await request(makeApp()).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
  });

  it("GET /api/v1/health/db returns the envelope when the database answers", async () => {
    const res = await request(makeApp()).get("/api/v1/health/db");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { status: "ok" } });
  });

  it("GET /api/v1/health/db returns 503 DB_UNAVAILABLE without leaking the cause", async () => {
    const prisma = { $queryRaw: async () => { throw new Error("connect ECONNREFUSED 10.0.0.5:5432"); } };
    const res = await request(makeApp({ prisma })).get("/api/v1/health/db");
    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      success: false,
      message: "Database unavailable",
      code: "DB_UNAVAILABLE",
      errors: [],
    });
    expect(JSON.stringify(res.body)).not.toContain("ECONNREFUSED");
  });

  it("unknown routes get a 404 ROUTE_NOT_FOUND envelope", async () => {
    const res = await request(makeApp()).get("/api/v1/nope");
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, code: "ROUTE_NOT_FOUND", errors: [] });
  });

  it("malformed JSON gets a 400 INVALID_JSON envelope", async () => {
    const res = await request(makeApp())
      .post("/api/v1/anything")
      .set("Content-Type", "application/json")
      .send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, code: "INVALID_JSON" });
  });

  it("a body over 100kb gets a 413 PAYLOAD_TOO_LARGE envelope", async () => {
    const res = await request(makeApp())
      .post("/api/v1/anything")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ blob: "x".repeat(120 * 1024) }));
    expect(res.status).toBe(413);
    expect(res.body).toMatchObject({ success: false, code: "PAYLOAD_TOO_LARGE" });
  });
});

describe("security headers and CORS", () => {
  it("sets helmet headers and hides x-powered-by", async () => {
    const res = await request(makeApp()).get("/api/v1/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("allows a configured origin with credentials", async () => {
    const res = await request(makeApp()).get("/api/v1/health").set("Origin", "http://localhost:5173");
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
  });

  it("gives no CORS headers to an origin that is not configured", async () => {
    const res = await request(makeApp()).get("/api/v1/health").set("Origin", "https://evil.example");
    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("honours CORS_ORIGINS from the environment", async () => {
    const env = testEnv({ CORS_ORIGINS: "http://localhost:3000, https://tripcraft.example" });
    const res = await request(makeApp({ env })).get("/api/v1/health").set("Origin", "https://tripcraft.example");
    expect(res.headers["access-control-allow-origin"]).toBe("https://tripcraft.example");
  });

  it("answers a preflight for a configured origin", async () => {
    const res = await request(makeApp())
      .options("/api/v1/trips")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "content-type,authorization");
    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-headers"]).toMatch(/authorization/i);
  });
});

describe("global rate limit", () => {
  it("returns 429 RATE_LIMITED with Retry-After once the limit is exceeded", async () => {
    const env = testEnv({ GLOBAL_RATE_LIMIT_MAX: "3" });
    const app = makeApp({ env, rateLimit: true });
    for (let i = 0; i < 3; i++) {
      expect((await request(app).get("/api/v1/health")).status).toBe(200);
    }
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(429);
    expect(res.body).toMatchObject({ success: false, code: "RATE_LIMITED" });
    expect(Number(res.headers["retry-after"])).toBeGreaterThan(0);
  });
});
