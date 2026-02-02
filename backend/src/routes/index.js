const express = require("express");
const router = express.Router();

const healthRoutes = require("./health.routes");
const authRoutes = require("./auth.routes");
const adminRoutes = require("./admin.routes");
<<<<<<< HEAD
=======
const hospitalRoutes = require("./hospital.routes");
>>>>>>> 91040a13d88adf81a9e826abd2514df01da15d48
const ambulanceRoutes = require("./ambulance.routes");
const driverRoutes = require("./driver.routes");

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/admin", adminRoutes);
<<<<<<< HEAD
router.use("/ambulances", ambulanceRoutes);
router.use("/drivers", driverRoutes);
=======
router.use("/hospital", hospitalRoutes);
router.use("/ambulances", ambulanceRoutes);
router.use("/drivers", driverRoutes);

>>>>>>> 91040a13d88adf81a9e826abd2514df01da15d48

module.exports = router;
