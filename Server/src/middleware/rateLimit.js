import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { AppError } from "../utils/AppError.js";

/**
 * Rate-limiter factory that answers with the standard error envelope and a
 * Retry-After header.
 *
 * The counters live in this process's memory: fine for one server instance
 * (local demo, a single host), but they reset on restart and are not shared
 * between instances. Move to a shared store before running several instances.
 */
export function createLimiter({
  windowMs,
  limit,
  message = "Too many requests, please try again later",
  code = "RATE_LIMITED",
  keyGenerator = (req) => ipKeyGenerator(req.ip),
}) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator,
    handler: (req, res, next, options) => {
      const resetTime = req.rateLimit?.resetTime;
      const seconds = resetTime
        ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000))
        : Math.ceil(options.windowMs / 1000);
      res.set("Retry-After", String(seconds));
      next(AppError.tooManyRequests(message, code));
    },
  });
}

/** Normalised e-mail from the JSON body, for per-account limits. */
export function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

/**
 * Key generator limiting per e-mail address; requests without a usable e-mail
 * fall back to the client IP so they cannot dodge the limit.
 */
export function emailKey(req) {
  const email = normalizeEmail(req.body?.email);
  return email ? `email:${email}` : ipKeyGenerator(req.ip);
}
