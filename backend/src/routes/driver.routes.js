const express = require("express");
const router = express.Router();

<<<<<<< HEAD
const { Driver } = require("../models");

/**
 * GET /api/drivers
 * Returns ONLY Available drivers
 */
router.get("/", async (req, res) => {
  try {
    const drivers = await Driver.findAll({
      where: {
        status: "Available",
        is_active: true,
      },
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({
      success: true,
      data: drivers,
    });
  } catch (error) {
    console.error("GET drivers error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch available drivers",
    });
  }
});
=======
const {
  getAvailableDrivers,
} = require("../controllers/driver.controller");

// ONLY Available drivers
router.get("/", getAvailableDrivers);
>>>>>>> 91040a13d88adf81a9e826abd2514df01da15d48

module.exports = router;
