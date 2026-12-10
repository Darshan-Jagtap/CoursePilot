class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function parsePositiveIntId(rawId, label = "ID") {
  const str = String(rawId ?? "").trim();
  if (!/^\d+$/.test(str)) {
    throw new ApiError(400, `Invalid ${label}: must be a positive integer`);
  }
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw new ApiError(400, `Invalid ${label}: must be a positive integer`);
  }
  return num;
}

function parseBody(schema, body) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const issues = parsed.error.issues || parsed.error.errors || [];
    const formatted = issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
    }));
    throw new ApiError(400, formatted[0]?.message || "Validation failed", formatted);
  }
  return parsed.data;
}

module.exports = {
  ApiError,
  parsePositiveIntId,
  parseBody,
};
