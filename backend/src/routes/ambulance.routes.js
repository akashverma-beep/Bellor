const express = require("express");
const router = express.Router();

const { Ambulance } = require("../models");

/**
 * GET /api/ambulances
 * Returns ONLY Available ambulances
 */
router.get("/", async (req, res) => {
  try {
    const ambulances = await Ambulance.findAll({
      where: {
        status: "Available",
        is_active: true,
      },
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({
      success: true,
      data: ambulances,
    });
  } catch (error) {
    console.error("GET ambulances error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch available ambulances",
    });
  }
});

module.exports = router;
