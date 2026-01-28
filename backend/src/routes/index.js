const express = require("express");
const router = express.Router();

const healthRoutes = require("./health.routes");
const authRoutes = require("./auth.routes");
const ambulanceRoutes = require("./ambulance.routes");
const driverRoutes = require("./driver.routes");

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/ambulances", require("./ambulance.routes"));
router.use("/drivers", require("./driver.routes"));

module.exports = router;
