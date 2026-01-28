const express = require("express");
const router = express.Router();

const { Ambulance } = require("../models");

/**
 * GET /api/ambulances?status=FREE
 * Used by nurse search bar
 */
router.get("/", async (req, res) => {
  try {
    const { status } = req.query;

    const whereClause = {};
    if (status) {
      whereClause.status = status;
    }

    const ambulances = await Ambulance.findAll({
      where: whereClause,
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
      message: "Failed to fetch ambulances",
    });
  }
});

module.exports = router;
