const axios = require("axios");
const { ApiError } = require("../utils/ApiError");

const GOOGLE_PLACES_API_KEY = String(process.env.GOOGLE_PLACES_API_KEY || "").trim();
const LANG = String(process.env.GOOGLE_PLACES_LANG || "en").trim();
const REGION = String(process.env.GOOGLE_PLACES_REGION || "IN").trim();
const ACCEPTED_STATUSES = new Set(["OK", "ZERO_RESULTS"]);

function ensureKey() {
  if (!GOOGLE_PLACES_API_KEY) {
    throw new ApiError(500, "GOOGLE_PLACES_API_KEY missing in .env");
  }
}

function parseGoogleStatus(body) {
  return String(body?.status || body?.error?.status || "UNKNOWN_ERROR").toUpperCase();
}

function parseGoogleMessage(body) {
  return body?.error_message || body?.error?.message || null;
}

function throwGoogleApiError(endpoint, body) {
  const status = parseGoogleStatus(body);
  const errorMessage = parseGoogleMessage(body);
  const message = `Google Places error: ${status}${errorMessage ? ` - ${errorMessage}` : ""}`;

  throw new ApiError(502, message, {
    provider: "google",
    endpoint,
    status,
    errorMessage,
  });
}

function throwGoogleHttpError(endpoint, err) {
  const httpStatus = Number(err?.response?.status || 502);

  if (err?.response?.data) {
    throwGoogleApiError(endpoint, err.response.data);
  }

  throw new ApiError(502, `Google Places HTTP error (${httpStatus})`, {
    provider: "google",
    endpoint,
    status: "HTTP_ERROR",
    httpStatus,
    errorMessage: err?.message || null,
  });
}

function normalizePlace(p) {
  const loc = p.geometry?.location || {};
  return {
    source: "GOOGLE",
    placeId: p.place_id,
    name: p.name,
    address: p.vicinity || p.formatted_address || null,
    lat: loc.lat ?? null,
    lng: loc.lng ?? null,
    phone: p.formatted_phone_number || p.international_phone_number || null,
    openNow: p.opening_hours?.open_now ?? null,
    businessStatus: p.business_status || null,
    rating: p.rating ?? null,
    userRatingCount: p.user_ratings_total ?? null,
    types: p.types || [],
  };
}

// Nearby hospitals (Google Places Nearby Search)
async function nearbyHospitalsGoogle({ lat, lng, radiusM = 15000 }) {
  ensureKey();

  try {
    const url = "https://maps.googleapis.com/maps/api/place/nearbysearch/json";
    const res = await axios.get(url, {
      params: {
        key: GOOGLE_PLACES_API_KEY,
        location: `${lat},${lng}`,
        radius: radiusM,
        type: "hospital",
        language: LANG,
        region: REGION,
      },
      timeout: 15000,
    });

    const status = parseGoogleStatus(res.data);
    if (!ACCEPTED_STATUSES.has(status)) {
      throwGoogleApiError("nearbysearch", res.data);
    }

    const list = (res.data?.results || []).map(normalizePlace);

    // Sort: nearest first (client/server will compute distance also)
    return list;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throwGoogleHttpError("nearbysearch", err);
  }
}

// Search hospitals by text near location (Text Search)
async function searchHospitalsGoogle({ q, lat, lng, radiusM = 25000 }) {
  ensureKey();

  try {
    const url = "https://maps.googleapis.com/maps/api/place/textsearch/json";
    const res = await axios.get(url, {
      params: {
        key: GOOGLE_PLACES_API_KEY,
        query: q,
        location: `${lat},${lng}`,
        radius: radiusM,
        type: "hospital",
        language: LANG,
        region: REGION,
      },
      timeout: 15000,
    });

    const status = parseGoogleStatus(res.data);
    if (!ACCEPTED_STATUSES.has(status)) {
      throwGoogleApiError("textsearch", res.data);
    }

    return (res.data?.results || []).map(normalizePlace);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throwGoogleHttpError("textsearch", err);
  }
}

module.exports = { nearbyHospitalsGoogle, searchHospitalsGoogle };
