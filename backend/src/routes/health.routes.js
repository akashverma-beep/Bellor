const express = require("express");
const router = express.Router();

const { asyncHandler } = require("../utils/asyncHandler");
const sequelize = require("../config/db");

router.get(
  "/",
  asyncHandler(async (req, res) => {
    await sequelize.authenticate();

    res.json({
      success: true,
      service: "bellor-backend",
      status: "UP",
      db: "UP",
      time: new Date().toISOString()
    });
  })
);

module.exports = router;
