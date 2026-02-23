const { ApiError } = require("../utils/ApiError");
const { nearbyHospitalsGoogle, searchHospitalsGoogle } = require("../providers/places.google");
const { nearbyHospitalsOSM, searchHospitalsOSM } = require("../providers/places.osm");

const GOOGLE_FALLBACK_STATUSES = new Set([
  "REQUEST_DENIED",
  "PERMISSION_DENIED",
  "OVER_DAILY_LIMIT",
  "OVER_QUERY_LIMIT",
]);

function providerMode() {
  const mode = String(process.env.PLACES_PROVIDER || "auto").trim().toLowerCase();
  return ["google", "osm", "auto"].includes(mode) ? mode : "auto";
}

function googleStatusFromError(err) {
  return String(err?.details?.status || "").toUpperCase();
}

function shouldFallbackFromGoogle(err, mode) {
  if (mode === "auto") return true;
  if (mode !== "google") return false;
  return GOOGLE_FALLBACK_STATUSES.has(googleStatusFromError(err));
}

function compactError(err) {
  return {
    message: err?.message || "Unknown error",
    details: err?.details || null,
  };
}

async function nearbyHospitals({ lat, lng, radiusM = 15000 }) {
  const mode = providerMode();

  if (mode === "osm") {
    return nearbyHospitalsOSM({ lat, lng, radiusM });
  }

  try {
    return await nearbyHospitalsGoogle({ lat, lng, radiusM });
  } catch (googleErr) {
    if (!shouldFallbackFromGoogle(googleErr, mode)) throw googleErr;

    try {
      return await nearbyHospitalsOSM({ lat, lng, radiusM });
    } catch (osmErr) {
      if (mode === "google") throw googleErr;
      throw new ApiError(502, "Places lookup failed on Google and OSM", {
        primary: compactError(googleErr),
        fallback: compactError(osmErr),
      });
    }
  }
}

async function searchHospitals({ q, lat, lng, radiusM = 25000 }) {
  const mode = providerMode();

  if (mode === "osm") {
    return searchHospitalsOSM({ q, lat, lng, radiusM });
  }

  try {
    return await searchHospitalsGoogle({ q, lat, lng, radiusM });
  } catch (googleErr) {
    if (!shouldFallbackFromGoogle(googleErr, mode)) throw googleErr;

    try {
      return await searchHospitalsOSM({ q, lat, lng, radiusM });
    } catch (osmErr) {
      if (mode === "google") throw googleErr;
      throw new ApiError(502, "Places search failed on Google and OSM", {
        primary: compactError(googleErr),
        fallback: compactError(osmErr),
      });
    }
  }
}

module.exports = { nearbyHospitals, searchHospitals };
