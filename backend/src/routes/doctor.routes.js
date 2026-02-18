const router = require("express").Router();
const upload = require("../middlewares/upload");
const { auth, requireRole } = require("../middlewares/auth");

const {
  listPatients,
  getPatientDetails,
  createVitals,
  saveMedicines,
  updateMedicineStatus,
  createReport,
} = require("../controllers/doctor.controller");

router.use(auth);
// Allow doctors and hospital admins to access doctor dashboard endpoints
router.use(requireRole("DOCTOR", "HOSPITAL_ADMIN"));

router.get("/patients", listPatients);
router.get("/patients/:patientId/details", getPatientDetails);

router.post("/patients/:patientId/vitals", createVitals);
router.post("/patients/:patientId/medicine", saveMedicines);
router.patch("/patients/:patientId/medicine/:medicineId", updateMedicineStatus);

router.post(
  "/patients/:patientId/reports",
  upload.single("reportFile"),
  createReport
);

module.exports = router;
