const express = require("express");
const router = express.Router();

const { auth } = require("../middlewares/auth");
const {
  incoming,
  nearbyHospitalsDB,
  placesNearbyController,
  placesSearchController,
} = require("../controllers/hospital.controller");

// dashboard incoming trips
router.get("/incoming", auth, incoming);

// DB only (optional)
router.get("/nearby/db", auth, nearbyHospitalsDB);

// switchable providers (google/osm/auto)
router.get("/places/nearby", auth, placesNearbyController);
router.get("/places/search", auth, placesSearchController);

router.get("/nearby", auth, placesNearbyController);
router.get("/search", auth, placesSearchController);


module.exports = router;
