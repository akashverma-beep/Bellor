const express = require("express");
const router = express.Router();
const { asyncHandler } = require("../utils/asyncHandler");
const { getPool } = require("../config/db");

router.get(
  "/",
  asyncHandler(async (req, res) => {
    // Optional DB ping
    const pool = getPool();
    const db = await pool.query("SELECT 1 as ok");

    res.json({
      success: true,
      service: "bellor-backend",
      status: "UP",
      db: db.rows[0].ok === 1 ? "UP" : "DOWN",
      time: new Date().toISOString(),
    });
  })
);

module.exports = router;
