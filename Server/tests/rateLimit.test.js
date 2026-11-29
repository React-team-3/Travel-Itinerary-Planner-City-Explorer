import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { createLimiter, emailKey, normalizeEmail } from "../src/middleware/rateLimit.js";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { quietLogger } from "./helpers.js";

function build(limiter) {
  const app = express();
  app.locals.logger = quietLogger;
  app.use(express.json());
  app.post("/login", limiter, (req, res) => res.json({ ok: true }));
  app.use(errorHandler);
  return app;
}

describe("createLimiter()", () => {
  it("blocks after the limit with the envelope, custom code and Retry-After", async () => {
    const app = build(createLimiter({ windowMs: 60_000, limit: 2, code: "TOO_MANY_LOGINS", message: "Slow down" }));
    await request(app).post("/login").send({});
    await request(app).post("/login").send({});
    const res = await request(app).post("/login").send({});
    expect(res.status).toBe(429);
    expect(res.body).toEqual({ success: false, message: "Slow down", code: "TOO_MANY_LOGINS", errors: [] });
    const retry = Number(res.headers["retry-after"]);
    expect(retry).toBeGreaterThan(0);
    expect(retry).toBeLessThanOrEqual(60);
  });

  it("limits per e-mail independently, ignoring case and spaces", async () => {
    const app = build(createLimiter({ windowMs: 60_000, limit: 2, keyGenerator: emailKey }));
    const post = (email) => request(app).post("/login").send({ email });
    expect((await post("a@x.com")).status).toBe(200);
    expect((await post(" A@X.com ")).status).toBe(200);
    expect((await post("a@x.com")).status).toBe(429); // same account, third try
    expect((await post("b@x.com")).status).toBe(200); // another account is unaffected
  });

  it("falls back to the client IP when there is no usable e-mail", async () => {
    const app = build(createLimiter({ windowMs: 60_000, limit: 1, keyGenerator: emailKey }));
    expect((await request(app).post("/login").send({})).status).toBe(200);
    expect((await request(app).post("/login").send({ email: 42 })).status).toBe(429);
  });
});

describe("normalizeEmail()", () => {
  it("lower-cases and trims strings and returns '' for anything else", () => {
    expect(normalizeEmail("  Foo@Bar.COM ")).toBe("foo@bar.com");
    expect(normalizeEmail(undefined)).toBe("");
    expect(normalizeEmail({})).toBe("");
  });
});
