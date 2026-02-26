const { env } = require("../config/env");

function isSecure(req) {
  if (req.secure) return true;
  const proto = (req.headers["x-forwarded-proto"] || "").toString().toLowerCase();
  return proto === "https";
}

function enforceHttps(req, res, next) {
  const mustEnforce = env.REQUIRE_HTTPS || env.NODE_ENV === "production";
  if (!mustEnforce) return next();

  if (isSecure(req)) return next();

  return res.status(400).json({
    success: false,
    message: "HTTPS is required for this endpoint.",
  });
}

module.exports = { enforceHttps, isSecure };
