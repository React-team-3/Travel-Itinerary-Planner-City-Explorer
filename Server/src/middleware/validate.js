import { AppError } from "../utils/AppError.js";

/**
 * validate({ body, query, params }) with zod schemas.
 *
 * On success:
 *   - req.body is replaced by the parsed body (unknown keys stripped by zod's
 *     default object behaviour, coercions applied);
 *   - parsed query/params are exposed as req.validated.query / .params,
 *     because Express 5 makes req.query a read-only getter.
 * On failure the request is rejected with a 400 VALIDATION_ERROR listing every
 * problem as { field, message }.
 */
export function validate({ body, query, params } = {}) {
  const parts = [
    ["body", body],
    ["query", query],
    ["params", params],
  ].filter(([, schema]) => schema);

  return (req, res, next) => {
    const errors = [];
    const validated = {};

    for (const [location, schema] of parts) {
      const result = schema.safeParse(req[location] ?? {});
      if (result.success) {
        validated[location] = result.data;
      } else {
        for (const issue of result.error.issues) {
          const path = issue.path.join(".");
          errors.push({
            field: location === "body" ? path || "body" : path ? `${location}.${path}` : location,
            message: issue.message,
          });
        }
      }
    }

    if (errors.length) return next(AppError.validation(errors));

    if (validated.body !== undefined) req.body = validated.body;
    req.validated = validated;
    return next();
  };
}
