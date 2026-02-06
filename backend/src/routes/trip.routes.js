const express = require("express");
const router = express.Router();
const { auth } = require("../middlewares/auth");
const { createTrip, pushGps, updateTripStatus, completeTrip } = require("../controllers/trip.controller");

// Create trip (RED auto hospital / GREEN selected hospital)
router.post("/", auth, createTrip);

// GPS update (REST option) – optional if you use socket-only
router.post("/:id/gps", auth, pushGps);

// ✅ Trip status update (Patient Onboard → On Way → Reached Hospital → Patient Admitted)
router.patch("/:id/status", auth, updateTripStatus);

router.post("/:id/complete", auth, completeTrip);


module.exports = router;
