const express = require("express");
const router = express.Router();

const healthRoutes = require("./health.routes");
const authRoutes = require("./auth.routes");
const adminRoutes = require("./admin.routes");
const hospitalRoutes = require("./hospital.routes");
const ambulanceRoutes = require("./ambulance.routes");
const driverRoutes = require("./driver.routes");
const relativeRoutes = require("./relative.routes");
const doctorRoutes = require("./doctor.routes");
const tripRoutes = require("./trip.routes");
const trackRoutes = require("./track.routes");
const medicineRoutes = require("./medicine.routes");
const placesRoutes = require("./places.routes");
const mapRoutes = require("./maps.routes");

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/admin", adminRoutes);
router.use("/hospital", hospitalRoutes);
router.use("/ambulances", ambulanceRoutes);
router.use("/drivers", driverRoutes);
router.use("/relative", relativeRoutes);
router.use("/doctor", doctorRoutes);
router.use("/medicine", medicineRoutes);
router.use("/trips", tripRoutes);
router.use("/trip", tripRoutes);
router.use("/track", trackRoutes);
router.use("/places", placesRoutes);
router.use("/maps", mapRoutes);

module.exports = router;
