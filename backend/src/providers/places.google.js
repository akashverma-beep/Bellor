module.exports = { nearbyHospitalsGoogle, searchHospitalsGoogle };
// returns [{ placeId,name,address,lat,lng,rating,userRatingCount,types }]
const { ApiError } = require("../utils/ApiError");

// Node 20+ => global fetch available ✅
const PLACES_BASE = "https://places.googleapis.com/v1";

function getKey() {
  const k = process.env.GOOGLE_PLACES_API_KEY;
  if (!k) throw new ApiError(500, "GOOGLE_PLACES_API_KEY missing in .env");
  return k;
}

function mapPlace(p) {
  return {
    placeId: p.id,
    name: p.displayName?.text || "Hospital",
    address: p.formattedAddress || "",
    lat: p.location?.latitude ?? null,
    lng: p.location?.longitude ?? null,
    rating: p.rating ?? null,
    userRatingCount: p.userRatingCount ?? null,
    types: p.types || [],
  };
}

/**
 * Google Nearby hospitals (Places API New)
 * @returns normalized list
 */
async function nearbyHospitalsGoogle({ lat, lng, radiusM = 15000, max = 40 }) {
  const key = getKey();
  const lang = process.env.GOOGLE_PLACES_LANG || "en";
  const region = process.env.GOOGLE_PLACES_REGION || "IN";

  const res = await fetch(`${PLACES_BASE}/places:searchNearby`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      // FieldMask REQUIRED in Places API New
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.types",
      "Accept-Language": lang,
    },
    body: JSON.stringify({
      includedTypes: ["hospital"],
      maxResultCount: max,
      regionCode: region,
      locationRestriction: {
        circle: {
          center: { latitude: lat, longitude: lng },
          radius: radiusM,
        },
      },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(502, data?.error?.message || "Google Places nearby failed");
  }

  return (data.places || []).map(mapPlace);
}

/**
 * Google Search hospitals by text query (Places API New)
 * @returns normalized list
 */
async function searchHospitalsGoogle({ q, lat, lng, max = 40 }) {
  const key = getKey();
  const lang = process.env.GOOGLE_PLACES_LANG || "en";
  const region = process.env.GOOGLE_PLACES_REGION || "IN";

  const res = await fetch(`${PLACES_BASE}/places:searchText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.types",
      "Accept-Language": lang,
    },
    body: JSON.stringify({
      textQuery: q,
      maxResultCount: max,
      regionCode: region,
      includedType: "hospital",
      // bias results near user
      locationBias: {
        circle: {
          center: { latitude: lat, longitude: lng },
          radius: 30000.0,
        },
      },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(502, data?.error?.message || "Google Places search failed");
  }

  return (data.places || []).map(mapPlace);
}

module.exports = { nearbyHospitalsGoogle, searchHospitalsGoogle };
