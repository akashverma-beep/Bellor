const router = require("express").Router();
const { incoming, assignDoctor } = require("../controllers/hospital.controller");
const { auth, requireRole } = require("../middlewares/auth");

router.use(auth);
router.use(requireRole("HOSPITAL_ADMIN", "DOCTOR"));
router.get("/incoming", incoming);
// const { incoming, assignDoctor } = require("../controllers/hospital.controller");

module.exports = router;
