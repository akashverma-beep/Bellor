const jwt = require("jsonwebtoken");
const { ApiError } = require("../utils/ApiError");
const { env } = require("../config/env");
const { User, Hospital } = require("../models");

const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || "auth_token";

function readCookie(req, name) {
  const raw = req.headers?.cookie || "";
  const parts = raw.split(";").map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    const [k, ...rest] = part.split("=");
    if (k === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, bearerToken] = header.split(" ");

    const cookieToken = readCookie(req, AUTH_COOKIE_NAME);
    const token = scheme === "Bearer" && bearerToken ? bearerToken : cookieToken;

    if (!token) throw new ApiError(401, "Missing Authorization token");

    let decoded;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch (e) {
      throw new ApiError(401, "Unauthorized");
    }

    const dbUser = await User.findByPk(decoded.id, {
      include: [{ model: Hospital, as: "hospital", attributes: ["id", "name"] }],
    });

    if (!dbUser || dbUser.is_active === false) {
      throw new ApiError(401, "Unauthorized");
    }

    req.user = {
      id: dbUser.id,
      name: dbUser.name,
      phone: dbUser.phone,
      role: dbUser.role,
      hospital_id: dbUser.hospital_id || null,
      hospitalName: dbUser.hospital ? dbUser.hospital.name : null,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

function requireRole(...roles) {
  const allowed = new Set(roles.map((r) => String(r).toUpperCase()));
  return (req, res, next) => {
    if (!req.user) return next(new ApiError(401, "Unauthorized"));
    if (!allowed.has(String(req.user.role).toUpperCase())) {
      return next(new ApiError(403, "Forbidden"));
    }
    return next();
  };
}

module.exports = { auth, requireRole };
