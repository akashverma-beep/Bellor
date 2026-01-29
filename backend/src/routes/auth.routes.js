const express = require("express");
const router = express.Router();

const { register, login, me } = require("../controllers/auth.controller");
const { asyncHandler } = require("../utils/asyncHandler");
const { auth } = require("../middlewares/auth");

router.post("/register", asyncHandler(register));
router.post("/login", asyncHandler(login));
router.get("/me", auth, asyncHandler(me));

module.exports = router;
