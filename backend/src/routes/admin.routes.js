const express = require("express");
const router = express.Router();

const { asyncHandler } = require("../utils/asyncHandler");
const { auth, requireRole } = require("../middlewares/auth");
const { createUser, listUsers } = require("../controllers/admin.controller");

router.use(auth);
router.use(requireRole("SUPER_ADMIN"));

router.post("/users", asyncHandler(createUser));
router.get("/users", asyncHandler(listUsers));

module.exports = router;
