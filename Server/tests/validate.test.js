import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { z } from "zod";
import { validate } from "../src/middleware/validate.js";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { sendSuccess, buildPagination } from "../src/utils/response.js";
import { quietLogger } from "./helpers.js";

const bodySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().toLowerCase().pipe(z.email("Invalid email")),
});
const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
const paramsSchema = z.object({ id: z.uuid("id must be a UUID") });

function build() {
  const app = express();
  app.locals.logger = quietLogger;
  app.use(express.json());
  app.post("/items", validate({ body: bodySchema }), (req, res) => sendSuccess(res, req.body, { status: 201 }));
  app.get("/items", validate({ query: querySchema }), (req, res) => {
    const { page, limit } = req.validated.query;
    sendSuccess(res, [], { meta: buildPagination({ page, limit, total: 25 }) });
  });
  app.get("/items/:id", validate({ params: paramsSchema }), (req, res) => sendSuccess(res, { id: req.validated.params.id }));
  app.use(errorHandler);
  return app;
}

describe("validate()", () => {
  it("accepts a valid body, trims/normalises it and strips unknown keys", async () => {
    const res = await request(build()).post("/items").send({ name: "  Aya ", email: " A@Example.COM ", isAdmin: true });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ success: true, data: { name: "Aya", email: "a@example.com" } });
  });

  it("reports every invalid body field as { field, message }", async () => {
    const res = await request(build()).post("/items").send({ name: "A", email: "nope" });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(res.body.errors).toEqual(
      expect.arrayContaining([
        { field: "name", message: "Name must be at least 2 characters" },
        { field: "email", message: "Invalid email" },
      ])
    );
  });

  it("rejects a missing body instead of crashing", async () => {
    const res = await request(build()).post("/items");
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field).sort()).toEqual(["email", "name"]);
  });

  it("coerces and defaults query values via req.validated.query", async () => {
    const res = await request(build()).get("/items?limit=5");
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({ page: 1, limit: 5, total: 25, totalPages: 5 });
  });

  it("prefixes query errors with the location", async () => {
    const res = await request(build()).get("/items?page=0");
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe("query.page");
  });

  it("validates route params", async () => {
    const bad = await request(build()).get("/items/123");
    expect(bad.status).toBe(400);
    expect(bad.body.errors[0]).toEqual({ field: "params.id", message: "id must be a UUID" });
    const id = "3b241101-e2bb-4255-8caf-4136c566a962";
    const ok = await request(build()).get(`/items/${id}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.id).toBe(id);
  });
});

describe("buildPagination()", () => {
  it("handles an empty result and exact multiples", () => {
    expect(buildPagination({ page: 1, limit: 10, total: 0 }).totalPages).toBe(0);
    expect(buildPagination({ page: 1, limit: 10, total: 20 }).totalPages).toBe(2);
    expect(buildPagination({ page: 1, limit: 10, total: 21 }).totalPages).toBe(3);
  });
});
