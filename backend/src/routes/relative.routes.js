const express = require("express");
const router = express.Router();

const { auth } = require("../middlewares/auth");
const { relativeDashboard } = require("../controllers/relative.controller");

router.get("/dashboard", auth, relativeDashboard);

module.exports = router;
