const express = require("express");
const router = express.Router();
const { getTripLive } = require("../controllers/track.controller");

router.get("/:id", getTripLive);

module.exports = router;
