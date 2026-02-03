const router = require("express").Router();
const { incoming } = require("../controllers/hospital.controller");
const { auth, requireRole } = require("../middlewares/auth");

router.use(auth);
router.use(requireRole("HOSPITAL_ADMIN", "DOCTOR"));
router.get("/incoming", incoming);

module.exports = router;