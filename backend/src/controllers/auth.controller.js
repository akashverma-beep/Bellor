const { ApiError } = require("../utils/ApiError");
const { signToken } = require("../utils/jwt");
const { User,Hospital } = require("../models");

const ALLOWED_ROLES = new Set([
  "AMBULANCE_STAFF",
  "RELATIVE",
  "HOSPITAL_ADMIN",
  "DOCTOR",
  "SUPER_ADMIN"
]);

const PUBLIC_ALLOWED_ROLES = new Set(["RELATIVE"]);

async function register(req, res, next) {
  try {
    let { name, phone, email, password, role } = req.body;

    if (!name || !phone || !password || !role) {
      throw new ApiError(400, "name, phone, password, role are required");
    }

    role = String(role).trim().toUpperCase();

    if (!ALLOWED_ROLES.has(role)) {
      throw new ApiError(400, "Invalid role");
    }

    // Public endpoint can only register RELATIVE
    if (!PUBLIC_ALLOWED_ROLES.has(role)) {
      throw new ApiError(403, `${role} registration is not allowed publicly`);
    }

    const exists = await User.findOne({ where: { phone } });
    if (exists) throw new ApiError(409, "Phone already registered");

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
    const { phone, identifier, password } = req.body;

    const ident = (identifier || phone || "").toString().trim();
    if (!ident || !password) {
      throw new ApiError(400, "identifier (email/phone) and password are required");
    }

    const isEmail = ident.includes("@");

    const user = await User.findOne({
      where: isEmail ? { email: ident } : { phone: ident }
    });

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
  const u = await User.findByPk(req.user.id, {
    attributes: ["id", "name", "phone", "email", "role", "hospital_id"],
    include: [{ model: Hospital, as: "hospital", attributes: ["id", "name"], required: false }],
  });

  res.json({
    success: true,
    user: {
      id: u.id,
      name: u.name,
      phone: u.phone,
      email: u.email,
      role: u.role,
      hospitalId: u.hospital_id || null,
      hospitalName: u.hospital?.name || null,
      hospital_id: u.hospital_id || null, // keep old key too for your existing code
    },
  });
}

module.exports = { register, login, me };
