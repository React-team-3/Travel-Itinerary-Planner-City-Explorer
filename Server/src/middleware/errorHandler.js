import { AppError } from "../utils/AppError.js";

/**
 * Single place where every error becomes a response:
 *   { success: false, message, code, errors: [{ field, message }] }
 *
 * Only AppError messages (and the few framework errors mapped below) reach the
 * client. Everything else is logged and answered with a generic 500, so stack
 * traces, SQL text and connection details never leak.
 */

function zodIssuesToErrors(issues) {
  return issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
}

function isPrismaKnownError(err) {
  return (
    err &&
    err.name === "PrismaClientKnownRequestError" &&
    typeof err.code === "string"
  );
}

function normalize(err) {
  if (err instanceof AppError) return err;

  // Schema validation that escaped the validate() middleware.
  if (err && err.name === "ZodError" && Array.isArray(err.issues)) {
    return AppError.validation(zodIssuesToErrors(err.issues));
  }

  // body-parser (express.json) failures.
  if (err && err.type === "entity.parse.failed") {
    return AppError.badRequest("Request body is not valid JSON", [], "INVALID_JSON");
  }
  if (err && err.type === "entity.too.large") {
    return new AppError(413, "PAYLOAD_TOO_LARGE", "Request body is too large");
  }

  // Prisma errors the API can meaningfully translate.
  if (isPrismaKnownError(err)) {
    if (err.code === "P2002") {
      const target = Array.isArray(err.meta?.target) ? err.meta.target : [];
      return AppError.conflict(
        "A record with these values already exists",
        "CONFLICT",
        target.map((field) => ({ field: String(field), message: "must be unique" }))
      );
    }
    if (err.code === "P2025") return AppError.notFound();
    if (err.code === "P2003") {
      return AppError.conflict("The record is referenced by, or refers to, another record", "REFERENCE_CONFLICT");
    }
  }
  return null;
}

// Express identifies error handlers by their four parameters.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const known = normalize(err);
  if (known) {
    return res.status(known.status).json({
      success: false,
      message: known.message,
      code: known.code,
      errors: known.errors,
    });
  }

  const logger = req.app?.locals?.logger ?? console;
  logger.error(`Unhandled error on ${req.method} ${req.originalUrl}:`, err);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
    code: "INTERNAL_ERROR",
    errors: [],
  });
}
