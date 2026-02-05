const express = require("express");
const router = express.Router();

const { asyncHandler } = require("../utils/asyncHandler");
const { auth, requireRole } = require("../middlewares/auth");
const { createUser, listUsers, dashboard } = require("../controllers/admin.controller");

router.use(auth);
router.use(requireRole("SUPER_ADMIN"));

router.post("/users", asyncHandler(createUser));
router.get("/users", asyncHandler(listUsers));
router.get("/dashboard", asyncHandler(dashboard));

module.exports = router;
