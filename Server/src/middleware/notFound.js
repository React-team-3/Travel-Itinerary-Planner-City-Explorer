import { AppError } from "../utils/AppError.js";

export function notFound(req, res, next) {
  next(AppError.notFound(`Route not found: ${req.method} ${req.path}`, "ROUTE_NOT_FOUND"));
}
