// backend/src/services/maps.service.js
const axios = require("axios");
const { ApiError } = require("../utils/ApiError");

const KEY = String(process.env.GOOGLE_MAPS_API_KEY || "").trim();

function ensureKey() {
  if (!KEY) throw new ApiError(500, "GOOGLE_MAPS_API_KEY missing");
}

async function getRoute({ origin, destination, mode = "driving" }) {
  ensureKey();

  const url = "https://maps.googleapis.com/maps/api/directions/json";

  try {
    const res = await axios.get(url, {
      params: {
        key: KEY,
        origin,
        destination,
        mode,
        departure_time: "now", // ✅ traffic aware
        region: process.env.GOOGLE_PLACES_REGION || "IN",
        language: process.env.GOOGLE_PLACES_LANG || "en",
      },
      timeout: 15000,
    });

    const body = res.data;
    const status = String(body?.status || "UNKNOWN_ERROR").toUpperCase();

    if (status !== "OK") {
      throw new ApiError(502, `Google Directions error: ${status}`, {
        status,
        error_message: body?.error_message || null,
      });
    }

    const route = body.routes?.[0];
    const leg = route?.legs?.[0];

    return {
      polyline: route?.overview_polyline?.points || "",
      distanceMeters: leg?.distance?.value || null,
      distanceText: leg?.distance?.text || null,
      durationSec: leg?.duration?.value || null,
      durationText: leg?.duration?.text || null,
      durationInTrafficSec: leg?.duration_in_traffic?.value || null,
      durationInTrafficText: leg?.duration_in_traffic?.text || null,
    };
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(502, "Failed to fetch route", { message: e?.message });
  }
}

module.exports = { getRoute };