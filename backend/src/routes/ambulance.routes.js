const express = require("express");
const router = express.Router();

const {
  getAvailableAmbulances,
} = require("../controllers/ambulance.controller");

// ONLY Available ambulances
router.get("/", getAvailableAmbulances);

module.exports = router;
