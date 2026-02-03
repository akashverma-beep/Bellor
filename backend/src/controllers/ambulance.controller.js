const { Ambulance } = require("../models");

/**
 * GET /api/ambulances
 * Returns ONLY Available ambulances
 */
exports.getAvailableAmbulances = async (req, res) => {
  try {
    const ambulances = await Ambulance.findAll({
      where: {
        status: "Available",
        is_active: true,
      },
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      data: ambulances,
    });
  } catch (error) {
    console.error("GET ambulances error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch available ambulances",
    });
  }
};