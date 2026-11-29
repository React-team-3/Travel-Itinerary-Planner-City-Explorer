/**
 * Success envelope: { success: true, data, meta? }
 * Errors use { success: false, message, code, errors: [{ field, message }] }
 * (see middleware/errorHandler.js).
 *
 * DELETE endpoints answer 200 with data: null, so the frontend always gets a
 * JSON body in the same shape.
 */
export function sendSuccess(res, data = null, { status = 200, meta } = {}) {
  const body = { success: true, data };
  if (meta !== undefined) body.meta = meta;
  return res.status(status).json(body);
}

export function sendCreated(res, data, meta) {
  return sendSuccess(res, data, { status: 201, meta });
}

/** Pagination metadata for list endpoints. */
export function buildPagination({ page, limit, total }) {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}
