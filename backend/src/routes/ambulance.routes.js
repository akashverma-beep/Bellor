const express = require("express");
const router = express.Router();

const {
  getAvailableAmbulances,
} = require("../controllers/ambulance.controller");

router.get("/", getAvailableAmbulances);

module.exports = router;
