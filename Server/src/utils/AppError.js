/**
 * Operational error that is safe to show to the client.
 * Anything that is NOT an AppError is treated as an unexpected failure and
 * answered with a generic 500 (see middleware/errorHandler.js).
 */
export class AppError extends Error {
  /**
   * @param {number} status HTTP status code
   * @param {string} code stable machine-readable code (SCREAMING_SNAKE_CASE)
   * @param {string} message human-readable message safe to expose
   * @param {{field: string, message: string}[]} [errors] per-field details
   */
  constructor(status, code, message, errors = []) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }

  static badRequest(message = "Bad request", errors = [], code = "BAD_REQUEST") {
    return new AppError(400, code, message, errors);
  }

  static validation(errors = [], message = "Validation failed") {
    return new AppError(400, "VALIDATION_ERROR", message, errors);
  }

  static unauthorized(message = "Authentication required", code = "UNAUTHORIZED") {
    return new AppError(401, code, message);
  }

  static forbidden(message = "You do not have permission to do this", code = "FORBIDDEN") {
    return new AppError(403, code, message);
  }

  static notFound(message = "Resource not found", code = "NOT_FOUND") {
    return new AppError(404, code, message);
  }

  static conflict(message = "Resource already exists", code = "CONFLICT", errors = []) {
    return new AppError(409, code, message, errors);
  }

  static tooManyRequests(message = "Too many requests, please try again later", code = "RATE_LIMITED") {
    return new AppError(429, code, message);
  }

  static unavailable(message = "Service temporarily unavailable", code = "SERVICE_UNAVAILABLE") {
    return new AppError(503, code, message);
  }
}
