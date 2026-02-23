// backend/src/routes/maps.routes.js
const router = require("express").Router();
const { routeController } = require("../controllers/maps.controller");
const { auth } = require("../middlewares/auth"); // if you protect it

router.get("/route", auth, routeController);

module.exports = router;
