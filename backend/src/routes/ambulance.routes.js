const express = require("express");
const router = express.Router();
const { auth } = require("../middlewares/auth");
const { getAvailableAmbulances } = require("../controllers/ambulance.controller");

router.get("/", auth, getAvailableAmbulances);

module.exports = router;
