const router = require("express").Router();
const { auth, requireRole } = require("../middlewares/auth");
const { listPatients } = require("../controllers/doctor.controller");

router.use(auth);
router.use(requireRole("DOCTOR"));

// Returns patients for the logged-in doctor's hospital
router.get("/patients", listPatients);

module.exports = router;
