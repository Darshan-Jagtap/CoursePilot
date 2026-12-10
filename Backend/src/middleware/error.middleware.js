function errorMiddleware(err, req, res, next) {
  // Handle known PostgreSQL error codes safely without exposing raw SQL internals
  if (err && err.code) {
    if (err.code === "23505") {
      const detail = String(err.detail || "").toLowerCase();
      const message = detail.includes("email")
        ? "A record with this email already exists"
        : detail.includes("course_code")
        ? "Course code already exists"
        : "Duplicate record conflict";
      return res.status(409).json({ success: false, message });
    }
    if (err.code === "23503") {
      return res.status(409).json({
        success: false,
        message: "Operation violates a course/student relationship constraint",
      });
    }
    if (err.code === "P0002") {
      return res.status(404).json({
        success: false,
        message: err.message || "Referenced resource was not found",
      });
    }
    if (err.code === "P0001") {
      return res.status(409).json({
        success: false,
        message: err.message || "Operation restricted by business policy",
      });
    }
  }

  const status = err.status || 500;
  if (status >= 500) {
    console.error("Server error:", err);
  }

  return res.status(status).json({
    success: false,
    message: status >= 500 ? "Internal server error" : err.message,
    ...(err.details ? { errors: err.details } : {}),
  });
}

module.exports = errorMiddleware;
