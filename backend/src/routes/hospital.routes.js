const router = require("express").Router();
const { incoming, nearbyHospitals } = require("../controllers/hospital.controller");
const { auth, requireRole } = require("../middlewares/auth");

// ✅ All hospital routes require auth
router.use(auth);

// ✅ Only hospital admin & doctor can access
router.use(requireRole("HOSPITAL_ADMIN", "DOCTOR", "AMBULANCE_STAFF", "SUPER_ADMIN"));

// Incoming trips for hospital dashboard
router.get("/incoming", incoming);

// Nearby hospitals (GREEN flow – ambulance app)
router.get("/nearby", nearbyHospitals);

module.exports = router;
