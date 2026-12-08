import { intelligenceRoutes } from "../modules/intelligence.js";
import { globalJourneyRoutes } from "../modules/global-journey.js";
import { workspaceRoutes } from "../modules/workspace.js";
import { authRoutes } from "../modules/auth.js";
import { tripRoutes } from "../modules/trips.js";
import { exploreRoutes } from "../modules/explore.js";
import { Router } from "express";
import { sendSuccess } from "../utils/response.js";
import { AppError } from "../utils/AppError.js";

/**
 * Router mounted at /api/v1. Feature modules (auth, users, trips, ...) are
 * mounted here as they are implemented, each as `router.use("/x", xRoutes(ctx))`.
 *
 * ctx = { env, prisma, logger, storage, emailProvider }
 */
export function createApiRouter(ctx) {
  const router = Router();

  // Liveness: the process is up. Does not touch the database.
  router.get("/health", (req, res) => {
    sendSuccess(res, { status: "ok", uptimeSeconds: Math.round(process.uptime()) });
  });

  // Readiness: the database answers.
  router.get("/health/db", async (req, res) => {
    try {
      await ctx.prisma.$queryRaw`SELECT 1`;
    } catch (err) {
      ctx.logger.error("Database health check failed:", err);
      throw AppError.unavailable("Database unavailable", "DB_UNAVAILABLE");
    }
    sendSuccess(res, { status: "ok" });
  });

  router.use(authRoutes(ctx));
  router.use(tripRoutes(ctx));
  router.use(exploreRoutes(ctx));
  router.use("/global", globalJourneyRoutes(ctx));
  router.use("/workspace", workspaceRoutes(ctx));
  router.use("/intelligence", intelligenceRoutes(ctx));
  return router;
}
