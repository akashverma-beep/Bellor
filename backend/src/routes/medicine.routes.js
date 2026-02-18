const router = require("express").Router();
const { auth, requireRole } = require("../middlewares/auth");
const medicineController = require("../controllers/medicine.controller");

router.use(auth);
// Allow doctors and hospital admins to fetch medicines list
router.use(requireRole("DOCTOR", "HOSPITAL_ADMIN"));
router.get("/", medicineController.list);
router.get("/:id", medicineController.getOne);

module.exports = router;
