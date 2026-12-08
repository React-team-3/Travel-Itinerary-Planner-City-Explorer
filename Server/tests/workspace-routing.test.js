import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import { makeApp, testEnv } from "./helpers.js";
import { signToken } from "../src/modules/authCrypto.js";

const tripId = "00000000-0000-4000-8000-000000000001";
const userId = "00000000-0000-4000-8000-000000000002";
const sessionId = "00000000-0000-4000-8000-000000000003";

describe("workspace route isolation and authentication", () => {
  it("does not intercept unknown API paths, including UUID paths", async () => {
    const app = makeApp();
    for (const path of ["/api/v1/nope", `/api/v1/${tripId}`]) {
      const res = await request(app).get(path);
      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ success: false, code: "ROUTE_NOT_FOUND", errors: [] });
    }
  });

  it("requires authentication before accessing workspace data", async () => {
    const findFirst = vi.fn();
    const app = makeApp({ prisma: { trip: { findFirst } } });
    for (const res of [
      await request(app).get(`/api/v1/workspace/${tripId}`),
      await request(app).put(`/api/v1/workspace/${tripId}`).send({}),
      await request(app).post(`/api/v1/workspace/${tripId}/assistant`).send({ question: "test" }),
    ]) {
      expect(res.status).toBe(401);
      expect(res.body.code).toBe("UNAUTHORIZED");
    }
    expect(findFirst).not.toHaveBeenCalled();
  });

  it("rejects invalid tokens before database access", async () => {
    const findUnique = vi.fn();
    const env = testEnv({ JWT_SECRET: "workspace-test-secret-not-for-production" });
    const res = await request(makeApp({ env, prisma: { user: { findUnique } } }))
      .get(`/api/v1/workspace/${tripId}`).set("Authorization", "Bearer invalid");
    expect(res.status).toBe(401);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("dispatches authenticated workspace requests with the owner constraint", async () => {
    const env = testEnv({ JWT_SECRET: "workspace-test-secret-not-for-production" });
    const user = { id: userId };
    const findFirst = vi.fn().mockResolvedValue(null);
    const prisma = {
      user: { findUnique: vi.fn().mockResolvedValue(user) },
      refreshToken: { findFirst: vi.fn().mockResolvedValue({ id: sessionId }) },
      trip: { findFirst },
    };
    const res = await request(makeApp({ env, prisma }))
      .get(`/api/v1/workspace/${tripId}`)
      .set("Authorization", `Bearer ${signToken(user, env.JWT_SECRET, sessionId)}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe("NOT_FOUND");
    expect(findFirst).toHaveBeenCalledWith({ where: { id: tripId, userId } });
  });
});
