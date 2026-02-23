const express = require("express");
const router = express.Router();

const { asyncHandler } = require("../utils/asyncHandler");
const { auth, requireRole } = require("../middlewares/auth");
const {
  createUser,
  listUsers,
  dashboard,
  hospitalSummary,
  listHospitalDoctors,
  listHospitalPatients,
  updateHospital,
  deactivateHospital,
  updateDoctor,
  deactivateDoctor,
  updatePatient,
  deactivatePatient,
} = require("../controllers/admin.controller");

router.use(auth);
router.use(requireRole("SUPER_ADMIN"));

router.post("/users", asyncHandler(createUser));
router.get("/users", asyncHandler(listUsers));
router.get("/dashboard", asyncHandler(dashboard));
router.get("/hospitals/:id/summary", asyncHandler(hospitalSummary));
router.get("/hospitals/:id/doctors", asyncHandler(listHospitalDoctors));
router.get("/hospitals/:id/patients", asyncHandler(listHospitalPatients));

router.patch("/hospitals/:id", asyncHandler(updateHospital));
router.patch("/hospitals/:id/deactivate", asyncHandler(deactivateHospital));
router.patch("/doctors/:doctorId", asyncHandler(updateDoctor));
router.patch("/doctors/:doctorId/deactivate", asyncHandler(deactivateDoctor));
router.patch("/patients/:patientId", asyncHandler(updatePatient));
router.patch("/patients/:patientId/deactivate", asyncHandler(deactivatePatient));

module.exports = router;
