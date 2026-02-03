const express = require("express");
const router = express.Router();

const healthRoutes = require("./health.routes");
const authRoutes = require("./auth.routes");
const adminRoutes = require("./admin.routes");
const hospitalRoutes = require("./hospital.routes");
const ambulanceRoutes = require("./ambulance.routes");
const driverRoutes = require("./driver.routes");
const doctorRoutes = require("./doctor.routes");

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/admin", adminRoutes);
router.use("/hospital", hospitalRoutes);
router.use("/ambulances", ambulanceRoutes);
router.use("/drivers", driverRoutes);
router.use("/doctor", doctorRoutes);


module.exports = router;
