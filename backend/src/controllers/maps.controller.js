// backend/src/controllers/maps.controller.js
const { ApiError } = require("../utils/ApiError");
const { getRoute } = require("../services/maps.service");

async function routeController(req, res, next) {
  try {
    const origin = String(req.query.origin || "").trim();         // "lat,lng"
    const destination = String(req.query.destination || "").trim(); // "lat,lng"
    const mode = String(req.query.mode || "driving").trim();

    if (!origin || !destination) throw new ApiError(400, "origin and destination required");

    const data = await getRoute({ origin, destination, mode });
    return res.json({ success: true, ...data });
  } catch (e) {
    next(e);
  }
}

module.exports = { routeController };