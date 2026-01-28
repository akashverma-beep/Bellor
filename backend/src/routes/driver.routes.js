const express = require("express");
const router = express.Router();

const { Driver } = require("../models");

/**
 * GET /api/drivers?status=FREE
 * Used by nurse search bar
 */
router.get("/", async (req, res) => {
  try {
    const { status } = req.query;

    const whereClause = {};
    if (status) {
      whereClause.status = status;
    }

    const drivers = await Driver.findAll({
      where: whereClause,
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
      message: "Failed to fetch drivers",
    });
  }
});

module.exports = router;
