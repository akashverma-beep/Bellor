const express = require("express");
const router = express.Router();

const {
  getAvailableDrivers,
} = require("../controllers/driver.controller");

// ONLY Available drivers
router.get("/", getAvailableDrivers);

module.exports = router;
