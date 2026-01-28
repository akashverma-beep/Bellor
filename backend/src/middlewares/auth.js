const { ApiError } = require("../utils/ApiError");
const { verifyToken } = require("../utils/jwt");
const { User } = require("../models");

async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) return next(new ApiError(401, "Missing Authorization token"));

    const decoded = verifyToken(token);

    const user = await User.findByPk(decoded.id);
    if (!user || !user.is_active) return next(new ApiError(401, "Invalid user/token"));

    req.user = {
      id: user.id,
      role: user.role,
      phone: user.phone,
      name: user.name
    };

    next();
  } catch (e) {
    next(new ApiError(401, "Unauthorized"));
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new ApiError(401, "Unauthorized"));
    if (!roles.includes(req.user.role)) return next(new ApiError(403, "Forbidden"));
    next();
  };
}

module.exports = { auth, requireRole };
