const jwt = require("jsonwebtoken");
const { ApiError } = require("../validators/common.validator");

function getJwtSecret() {
  return process.env.JWT_SECRET || "dev_fallback_secret_change_in_production";
}

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new ApiError(401, "Authentication required. Please log in."));
  }

  const token = authHeader.slice(7).trim();
  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.user = payload;
    return next();
  } catch (err) {
    return next(new ApiError(401, "Invalid or expired session token. Please log in again."));
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required."));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. Required role: ${allowedRoles.join(" or ")}.`
        )
      );
    }
    return next();
  };
}

module.exports = {
  authenticate,
  authorize,
  getJwtSecret,
};
