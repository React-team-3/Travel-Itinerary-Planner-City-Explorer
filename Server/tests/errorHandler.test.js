import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { z } from "zod";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { AppError } from "../src/utils/AppError.js";
import { quietLogger } from "./helpers.js";

function appThrowing(err) {
  const app = express();
  app.locals.logger = quietLogger;
  app.get("/boom", () => {
    throw err;
  });
  app.get("/async-boom", async () => {
    throw err;
  });
  app.use(errorHandler);
  return app;
}

function prismaError(code, meta) {
  const e = new Error(`Invalid \`prisma.user.create()\` invocation ... secret SQL text`);
  e.name = "PrismaClientKnownRequestError";
  e.code = code;
  e.meta = meta;
  return e;
}

describe("errorHandler", () => {
  it("serialises an AppError with its status, code and field errors", async () => {
    const err = AppError.validation([{ field: "email", message: "Invalid email" }]);
    const res = await request(appThrowing(err)).get("/boom");
    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      success: false,
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      errors: [{ field: "email", message: "Invalid email" }],
    });
  });

  it("catches rejected promises from async handlers (Express 5)", async () => {
    const res = await request(appThrowing(AppError.notFound("Trip not found", "TRIP_NOT_FOUND"))).get("/async-boom");
    expect(res.status).toBe(404);
    expect(res.body.code).toBe("TRIP_NOT_FOUND");
  });

  it("maps a stray ZodError to a 400 validation error", async () => {
    const parsed = z.object({ n: z.number() }).safeParse({ n: "x" });
    const res = await request(appThrowing(parsed.error)).get("/boom");
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
    expect(res.body.errors[0].field).toBe("n");
  });

  it("maps Prisma P2002 to 409 CONFLICT with the unique field", async () => {
    const res = await request(appThrowing(prismaError("P2002", { target: ["email"] }))).get("/boom");
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("CONFLICT");
    expect(res.body.errors).toEqual([{ field: "email", message: "must be unique" }]);
    expect(JSON.stringify(res.body)).not.toContain("secret SQL");
  });

  it("maps Prisma P2002 without target metadata to 409 with no field list", async () => {
    const res = await request(appThrowing(prismaError("P2002", undefined))).get("/boom");
    expect(res.status).toBe(409);
    expect(res.body.errors).toEqual([]);
  });

  it("maps Prisma P2025 to 404 and P2003 to 409", async () => {
    expect((await request(appThrowing(prismaError("P2025"))).get("/boom")).status).toBe(404);
    const res = await request(appThrowing(prismaError("P2003"))).get("/boom");
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("REFERENCE_CONFLICT");
  });

  it("answers any other Prisma error with a generic 500", async () => {
    const res = await request(appThrowing(prismaError("P2022"))).get("/boom");
    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Internal server error");
    expect(JSON.stringify(res.body)).not.toContain("secret SQL");
  });

  it("answers an unexpected error with a generic 500 and logs the real one", async () => {
    const logged = [];
    const app = express();
    app.locals.logger = { error: (...args) => logged.push(args) };
    app.get("/boom", () => {
      throw new Error("db password is hunter2");
    });
    app.use(errorHandler);
    const res = await request(app).get("/boom");
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, message: "Internal server error", code: "INTERNAL_ERROR", errors: [] });
    expect(JSON.stringify(res.body)).not.toContain("hunter2");
    expect(logged).toHaveLength(1);
  });
});
