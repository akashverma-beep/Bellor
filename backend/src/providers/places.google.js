// src/providers/places.google.js
const axios = require("axios");
const { ApiError } = require("../utils/ApiError");

const GOOGLE_PLACES_API_KEY = String(process.env.GOOGLE_PLACES_API_KEY || "").trim();
const LANG = String(process.env.GOOGLE_PLACES_LANG || "en").trim();
const REGION = String(process.env.GOOGLE_PLACES_REGION || "IN").trim();

// Google Places responses we treat as “not an error”
const ACCEPTED_STATUSES = new Set(["OK", "ZERO_RESULTS"]);

// When using next_page_token, Google often returns INVALID_REQUEST until token becomes active
const TRANSIENT_PAGETOKEN_STATUSES = new Set(["INVALID_REQUEST", "UNKNOWN_ERROR"]);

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

  // If google returned a JSON body with status/error_message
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

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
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

/**
 * Nearby hospitals (Google Places Nearby Search) with pagination (up to 3 pages total)
 * - More accurate pool => better RED/GREEN ranking on your side
 * - Dedupe by place_id
 */
async function nearbyHospitalsGoogle({ lat, lng, radiusM = 15000 }) {
  ensureKey();

  const url = "https://maps.googleapis.com/maps/api/place/nearbysearch/json";

  async function callOnce(params, endpointName, allowTransientInvalidRequest = false) {
    try {
      const res = await axios.get(url, { params, timeout: 15000 });
      const status = parseGoogleStatus(res.data);

      if (ACCEPTED_STATUSES.has(status)) return res.data;

      // For pagetoken calls: INVALID_REQUEST can be transient
      if (allowTransientInvalidRequest && TRANSIENT_PAGETOKEN_STATUSES.has(status)) {
        return { __transient: true, status, raw: res.data };
      }

      throwGoogleApiError(endpointName, res.data);
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throwGoogleHttpError(endpointName, err);
    }
  }

  try {
    const baseParams = {
      key: GOOGLE_PLACES_API_KEY,
      location: `${lat},${lng}`,
      radius: radiusM,
      type: "hospital",
      // keyword helps filter weird items (clinics/labs) while still returning hospitals
      keyword: "hospital",
      language: LANG,
      region: REGION,
    };

    // Page 1
    const page1 = await callOnce(baseParams, "nearbysearch", false);
    let results = [...(page1.results || [])];

    // Page 2 & 3 via next_page_token
    let token = page1.next_page_token || null;
    let pagesFetched = 0;

    while (token && pagesFetched < 2) {
      pagesFetched += 1;

      // Google says token may take a moment to activate
      let attempts = 0;
      let pageData = null;

      while (attempts < 3) {
        attempts += 1;
        await sleep(1800);

        const resp = await callOnce(
          { ...baseParams, pagetoken: token },
          "nearbysearch",
          true
        );

        if (resp && resp.__transient) {
          // still not ready, retry
          continue;
        }

        pageData = resp;
        break;
      }

      if (!pageData) break;

      results = results.concat(pageData.results || []);
      token = pageData.next_page_token || null;
    }

    // Normalize + dedupe
    const seen = new Set();
    const list = results
      .map(normalizePlace)
      .filter((p) => p?.placeId && p.lat != null && p.lng != null)
      .filter((p) => {
        if (seen.has(p.placeId)) return false;
        seen.add(p.placeId);
        return true;
      });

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

    // normalize + dedupe
    const seen = new Set();
    return (res.data?.results || [])
      .map(normalizePlace)
      .filter((p) => p?.placeId && p.lat != null && p.lng != null)
      .filter((p) => {
        if (seen.has(p.placeId)) return false;
        seen.add(p.placeId);
        return true;
      });
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throwGoogleHttpError("textsearch", err);
  }
}

module.exports = { nearbyHospitalsGoogle, searchHospitalsGoogle };