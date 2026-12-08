import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { createLimiter } from "./middleware/rateLimit.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { createApiRouter } from "./routes/index.js";

/**
 * Builds the Express app without listening, so tests can drive it with
 * supertest. Everything environment-specific comes in through the arguments.
 *
 * @param {object} deps
 * @param {object} deps.env       validated env (config/env.js)
 * @param {object} deps.prisma    PrismaClient (or a stub in tests)
 * @param {object} [deps.logger]  console-like logger
 * @param {object} [deps.storage] StorageProvider
 * @param {object} [deps.emailProvider] EmailProvider
 * @param {boolean} [deps.rateLimit=true] enable the global per-IP limiter
 */
export function createApp({ env, prisma, logger = console, storage, emailProvider, rateLimit = true, workspaceProviders }) {
  const app = express();
  const ctx = { env, prisma, logger, storage, emailProvider, workspaceProviders: env.NODE_ENV === "test" ? workspaceProviders : undefined };
  app.locals.logger = logger;

  app.disable("x-powered-by");
  if (env.TRUST_PROXY_HOPS > 0) app.set("trust proxy", env.TRUST_PROXY_HOPS);

  // Uploaded images are shown by the frontend on another origin.
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

  // Only the configured browser origins get CORS headers. Requests with no
  // Origin header (curl, server-to-server, health checks) are not browsers and
  // are unaffected.
  const allowedOrigins = new Set(env.CORS_ORIGINS);
  app.use(
    cors({
      origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)),
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      maxAge: 600,
    })
  );

  if (rateLimit) {
    app.use("/api", createLimiter({ windowMs: 15 * 60 * 1000, limit: env.GLOBAL_RATE_LIMIT_MAX }));
  }

  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  // ---- Existing endpoints, kept exactly as they were -----------------------
  app.get("/", (req, res) => {
    res.send("TripCraft Backend is running!");
  });

  app.get("/api/health/db", async (req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({ success: true, message: "Database connected successfully" });
    } catch (error) {
      logger.error("Database connection failed:", error);
      res.status(500).json({ success: false, message: "Database connection failed" });
    }
  });

  // ---- Development-only local uploads --------------------------------------
  if (storage?.driver === "local") {
    app.use(
      storage.publicBasePath,
      express.static(storage.root, { index: false, dotfiles: "deny", fallthrough: true })
    );
  }

  app.use("/api/v1", createApiRouter(ctx));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
