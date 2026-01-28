const { ApiError } = require("../utils/ApiError");
const { signToken } = require("../utils/jwt");
const { User } = require("../models");

const ALLOWED_ROLES = new Set([
  "AMBULANCE_STAFF",
  "RELATIVE",
  "HOSPITAL_ADMIN",
  "DOCTOR",
  "SUPER_ADMIN"
]);

// ✅ Only this role can be created from public register endpoint
const PUBLIC_ALLOWED_ROLES = new Set(["RELATIVE"]);

async function register(req, res, next) {
  try {
    let { name, phone, email, password, role } = req.body;

    if (!name || !phone || !password || !role) {
      throw new ApiError(400, "name, phone, password, role are required");
    }

    // ✅ Normalize role (fix lowercase/spaces issues)
    role = String(role).trim().toUpperCase();

    // ✅ Validate role
    if (!ALLOWED_ROLES.has(role)) {
      throw new ApiError(400, "Invalid role");
    }

    // ✅ Restrict public registration (SECURITY FIX)
    // Public endpoint can only register RELATIVE (others must be created by SUPER_ADMIN via /api/admin/users)
    if (!PUBLIC_ALLOWED_ROLES.has(role)) {
      throw new ApiError(403, `${role} registration is not allowed publicly`);
    }

    const exists = await User.findOne({ where: { phone } });
    if (exists) throw new ApiError(409, "Phone already registered");

    // ✅ Lock SUPER_ADMIN creation (bootstrap only) — extra safety
    // (Even though public register blocks it, keep this in case rules change later)
    if (role === "SUPER_ADMIN") {
      const superAdminCount = await User.count({ where: { role: "SUPER_ADMIN" } });
      if (superAdminCount > 0) {
        throw new ApiError(403, "SUPER_ADMIN registration is locked. Contact system admin.");
      }
    }

    const user = await User.create({
      name,
      phone,
      email: email || null,
      role,
      password_hash: password
    });

    const token = signToken({ id: user.id, role: user.role });

    res.status(201).json({
      success: true,
      token,
      user: { id: user.id, name: user.name, phone: user.phone, role: user.role }
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) throw new ApiError(400, "phone and password are required");

    const user = await User.findOne({ where: { phone } });
    if (!user) throw new ApiError(401, "Invalid credentials");

    const ok = await user.verifyPassword(password);
    if (!ok) throw new ApiError(401, "Invalid credentials");

    const token = signToken({ id: user.id, role: user.role });

    res.json({
      success: true,
      token,
      user: { id: user.id, name: user.name, phone: user.phone, role: user.role }
    });
  } catch (err) {
    next(err);
  }
}

async function me(req, res) {
  res.json({ success: true, user: req.user });
}

module.exports = { register, login, me };
