const { ApiError } = require("../utils/ApiError");
const { User } = require("../models");

const ADMIN_CREATABLE_ROLES = new Set([
  "HOSPITAL_ADMIN",
  "DOCTOR",
  "AMBULANCE_STAFF"
]);

async function createUser(req, res, next) {
  try {
    let { name, phone, email, password, role } = req.body;

    if (!name || !phone || !password || !role) {
      throw new ApiError(400, "name, phone, password, role are required");
    }

    role = String(role).trim().toUpperCase();
    if (!ADMIN_CREATABLE_ROLES.has(role)) {
      throw new ApiError(400, "Only HOSPITAL_ADMIN / DOCTOR / AMBULANCE_STAFF can be created here");
    }

    const exists = await User.findOne({ where: { phone } });
    if (exists) throw new ApiError(409, "Phone already registered");

    const user = await User.create({
      name,
      phone,
      email: email || null,
      role,
      password_hash: password
    });

    res.status(201).json({
      success: true,
      user: { id: user.id, name: user.name, phone: user.phone, role: user.role }
    });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const users = await User.findAll({
      attributes: ["id", "name", "phone", "email", "role", "is_active", "createdAt"],
      order: [["createdAt", "DESC"]]
    });

    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
}

module.exports = { createUser, listUsers };
