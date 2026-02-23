// src/services/places.service.js
const crypto = require("crypto");
const { ApiError } = require("../utils/ApiError");

const { nearbyHospitalsGoogle, searchHospitalsGoogle } = require("../providers/places.google");
const { nearbyHospitalsOSM, searchHospitalsOSM } = require("../providers/places.osm");

const { getCache, setCache } = require("./placesCache.service");

// Google statuses where we can fallback (depends on mode)
const GOOGLE_FALLBACK_STATUSES = new Set([
  "REQUEST_DENIED",
  "PERMISSION_DENIED",
  "OVER_DAILY_LIMIT",
  "OVER_QUERY_LIMIT",
  "INVALID_REQUEST", // can happen sometimes
  "UNKNOWN_ERROR",
]);

function providerMode() {
  const mode = String(process.env.PLACES_PROVIDER || "auto").trim().toLowerCase();
  return ["google", "osm", "auto"].includes(mode) ? mode : "auto";
}

function googleStatusFromError(err) {
  return String(err?.details?.status || "").toUpperCase();
}

function shouldFallbackFromGoogle(err, mode) {
  // auto => always try fallback
  if (mode === "auto") return true;
  // google-only => fallback only if status indicates Google-side issue
  if (mode !== "google") return false;
  return GOOGLE_FALLBACK_STATUSES.has(googleStatusFromError(err));
}

function compactError(err) {
  return {
    message: err?.message || "Unknown error",
    details: err?.details || null,
  };
}

function ttlSec() {
  return Number(process.env.PLACES_CACHE_TTL_SEC || 86400);
}

function cacheRadiusM() {
  return Number(process.env.PLACES_CACHE_RADIUS_M || 15000);
}

function roundCoord(x) {
  // cache key stability (~110m precision)
  return Math.round(Number(x) * 1000) / 1000;
}

function makeKey(provider, lat, lng, radiusM, extra = "") {
  const r = Math.min(Number(radiusM || 15000), cacheRadiusM());
  const raw = `${provider}|${roundCoord(lat)}|${roundCoord(lng)}|${r}|${extra}`;
  return crypto.createHash("sha1").update(raw).digest("hex");
}

async function nearbyHospitals({ lat, lng, radiusM = 15000, emergencyLevel = "GREEN" }) {
  const mode = providerMode();
  const level = String(emergencyLevel || "GREEN").trim().toUpperCase();

  // choose provider
  const provider = mode === "osm" ? "osm" : "google";

  // ✅ cache (important: include level in key because RED/GREEN may request different radius logic later)
  const cacheKey = makeKey(provider, lat, lng, radiusM, `nearby:${level}`);
  const cached = await getCache(provider, cacheKey);
  if (cached) return cached;

  // fetch
  let items;
  if (mode === "osm") {
    items = await nearbyHospitalsOSM({ lat, lng, radiusM });
  } else {
    try {
      items = await nearbyHospitalsGoogle({ lat, lng, radiusM });
    } catch (googleErr) {
      if (!shouldFallbackFromGoogle(googleErr, mode)) throw googleErr;

      try {
        items = await nearbyHospitalsOSM({ lat, lng, radiusM });
      } catch (osmErr) {
        if (mode === "google") throw googleErr;
        throw new ApiError(502, "Places lookup failed on Google and OSM", {
          primary: compactError(googleErr),
          fallback: compactError(osmErr),
        });
      }
    }
  }

  await setCache(provider, cacheKey, items, ttlSec());
  return items;
}

async function searchHospitals({ q, lat, lng, radiusM = 25000 }) {
  const mode = providerMode();

  const provider = mode === "osm" ? "osm" : "google";
  const cacheKey = makeKey(provider, lat, lng, radiusM, `search:${String(q || "").trim()}`);
  const cached = await getCache(provider, cacheKey);
  if (cached) return cached;

  let items;
  if (mode === "osm") {
    items = await searchHospitalsOSM({ q, lat, lng, radiusM });
  } else {
    try {
      items = await searchHospitalsGoogle({ q, lat, lng, radiusM });
    } catch (googleErr) {
      if (!shouldFallbackFromGoogle(googleErr, mode)) throw googleErr;

      try {
        items = await searchHospitalsOSM({ q, lat, lng, radiusM });
      } catch (osmErr) {
        if (mode === "google") throw googleErr;
        throw new ApiError(502, "Places search failed on Google and OSM", {
          primary: compactError(googleErr),
          fallback: compactError(osmErr),
        });
      }
    }
  }

  await setCache(provider, cacheKey, items, ttlSec());
  return items;
}

module.exports = { nearbyHospitals, searchHospitals };