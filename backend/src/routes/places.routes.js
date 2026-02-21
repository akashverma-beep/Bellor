const express = require("express");
const router = express.Router();
const { auth } = require("../middlewares/auth");
const { placesNearbyController, placesSearchController } = require("../controllers/hospital.controller");

// Flutter expects:
router.get("/nearby", auth, placesNearbyController);
router.get("/search", auth, placesSearchController);

module.exports = router;