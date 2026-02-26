const express = require("express");
const router = express.Router();

const { register, login, me, logout } = require("../controllers/auth.controller");
const { asyncHandler } = require("../utils/asyncHandler");
const { auth } = require("../middlewares/auth");

// Public self-registration is disabled; only admins can create users internally.
router.post("/register", (req, res) =>
  res.status(403).json({ success: false, message: "Registration is disabled. Please contact admin." })
);
router.post("/login", asyncHandler(login));
router.get("/me", auth, asyncHandler(me));
router.post("/logout", auth, asyncHandler(logout));

module.exports = router;
