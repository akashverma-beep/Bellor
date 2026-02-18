const express = require("express");
const router = express.Router();

const { auth, requireRole } = require("../middlewares/auth");
const {
  incoming,
  arrived,
  admitted,
  discharged,
  dashboard,
  dischargePatient,
  nearbyHospitalsDB,
  placesNearbyController,
  placesSearchController,
  createDoctor,
  createHospitalStaff,
  saveAdmission,
  listHospitalDoctors,
  updateHospitalDoctor,
  listAdmissionDoctors,
  assignDoctorToAdmission,
} = require("../controllers/hospital.controller");

// dashboard incoming trips
router.get("/incoming", auth, incoming);
router.get("/arrived", auth, requireRole("HOSPITAL_ADMIN"), arrived);
router.get("/admitted", auth, requireRole("HOSPITAL_ADMIN"), admitted);
router.get("/discharged", auth, requireRole("HOSPITAL_ADMIN"), discharged);
router.patch("/patients/:patientId/discharge", auth, requireRole("HOSPITAL_ADMIN"), dischargePatient);

// DB only (optional)
router.get("/nearby/db", auth, nearbyHospitalsDB);

// switchable providers (google/osm/auto)
router.get("/places/nearby", auth, placesNearbyController);
router.get("/places/search", auth, placesSearchController);

router.get("/nearby", auth, placesNearbyController);
router.get("/search", auth, placesSearchController);
router.post("/doctors", auth, requireRole("HOSPITAL_ADMIN"), createDoctor);
router.get("/doctors", auth, requireRole("HOSPITAL_ADMIN"), listHospitalDoctors);
router.patch("/doctors/:doctorId", auth, requireRole("HOSPITAL_ADMIN"), updateHospitalDoctor);
router.post("/staff", auth, requireRole("HOSPITAL_ADMIN"), createHospitalStaff);
router.post("/admissions/:tripId", auth, requireRole("HOSPITAL_ADMIN"), saveAdmission);
router.get("/admissions/:tripId/doctors", auth, requireRole("HOSPITAL_ADMIN"), listAdmissionDoctors);
router.post("/admissions/:tripId/assign-doctor", auth, requireRole("HOSPITAL_ADMIN"), assignDoctorToAdmission);
router.get("/dashboard", auth, requireRole("HOSPITAL_ADMIN"), dashboard);



module.exports = router;
