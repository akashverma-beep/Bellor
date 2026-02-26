const express = require("express");
const router = express.Router();

const {
  getAvailableDrivers,
} = require("../controllers/driver.controller");
const { auth, requireRole } = require("../middlewares/auth");
const { createRateLimiter } = require("../middlewares/rateLimiter");

// Stricter limiter for list endpoints to reduce scraping risk
const listLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 60, // 60 requests / 5 min per IP
});

// ONLY Available drivers
router.get(
  "/",
  auth,
  requireRole("AMBULANCE_STAFF", "HOSPITAL_ADMIN", "SUPER_ADMIN"),
  listLimiter,
  getAvailableDrivers
);

module.exports = router;
