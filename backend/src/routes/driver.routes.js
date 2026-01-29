const express = require("express");
const router = express.Router();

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

module.exports = router;
