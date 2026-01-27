const { ApiError } = require("../utils/ApiError");
const { signToken } = require("../utils/jwt");
const { User } = require("../models");

async function register(req, res, next) {
  try {
    const { name, phone, email, password, role } = req.body;

    if (!name || !phone || !password || !role) {
      throw new ApiError(400, "name, phone, password, role are required");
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
