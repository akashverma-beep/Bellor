const express = require("express");
const router = express.Router();
const { auth, requireRole } = require("../middlewares/auth");
const { createTrip, pushGps, updateTripStatus, completeTrip , getTripById , getSharePayload, } = require("../controllers/trip.controller");

// Create trip (RED auto hospital / GREEN selected hospital)
router.post("/", auth, requireRole("AMBULANCE_STAFF"), createTrip);

// Get trip details
router.get("/:id", auth, getTripById);

// GPS update (REST option) – optional if you use socket-only
router.post("/:id/gps", auth, pushGps);

// ✅ Trip status update (Patient Onboard → On Way → Reached Hospital → Patient Admitted)
router.patch("/:id/status", auth, updateTripStatus);

router.post("/:id/complete", auth, completeTrip);

// ✅ Share payload (tracking link + formatted message)
router.get("/:id/share-payload", auth, getSharePayload);


module.exports = router;
