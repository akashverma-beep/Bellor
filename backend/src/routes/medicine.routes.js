const router = require("express").Router();
const { auth, requireRole } = require("../middlewares/auth");
const medicineController = require("../controllers/medicine.controller");

router.use(auth);
router.use(requireRole("DOCTOR"));
router.get("/", medicineController.list);
router.get("/:id", medicineController.getOne);

module.exports = router;
