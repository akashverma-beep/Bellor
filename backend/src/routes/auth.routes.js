const express = require("express");
const router = express.Router();

const { register, login, me, logout } = require("../controllers/auth.controller");
const { asyncHandler } = require("../utils/asyncHandler");
const { auth } = require("../middlewares/auth");

router.post("/register", asyncHandler(register));
router.post("/login", asyncHandler(login));
router.get("/me", auth, asyncHandler(me));
router.post("/logout", auth, asyncHandler(logout));

module.exports = router;
