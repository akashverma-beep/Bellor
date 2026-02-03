const express = require("express");
const router = express.Router();
const { auth } = require("../middlewares/auth");
const { getAvailableDrivers } = require("../controllers/driver.controller");

router.get("/", auth, getAvailableDrivers);

module.exports = router;
