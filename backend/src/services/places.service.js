const { TokenBucket } = require("../utils/rateLimiterSimple");
const { getCache, setCache } = require("./placesCache.service");
const { nearbyHospitalsGoogle, searchHospitalsGoogle } = require("../providers/places.google");
const { nearbyHospitalsOSM, searchHospitalsOSM } = require("../providers/places.osm");

const GOOGLE_BUCKET = new TokenBucket({
  capacity: Number(process.env.PLACES_GOOGLE_MAX_RPM || 120),
  refillPerSec: Number(process.env.PLACES_GOOGLE_MAX_RPM || 120) / 60,
});

function keyNearby(lat, lng, radiusM) {
  return `nearby:${lat.toFixed(4)}:${lng.toFixed(4)}:${radiusM}`;
}
function keySearch(q, lat, lng) {
  return `search:${q.toLowerCase().trim()}:${lat.toFixed(3)}:${lng.toFixed(3)}`;
}

async function nearbyHospitals({ lat, lng, radiusM }) {
  const ttl = Number(process.env.PLACES_CACHE_TTL_SEC || 86400);
  const providerMode = (process.env.PLACES_PROVIDER || "auto").toLowerCase();
  const cacheKey = keyNearby(lat, lng, radiusM);

  // 1) cache check
  const primary = providerMode === "osm" ? "osm" : "google";
  const cachedPrimary = await getCache(primary, cacheKey);
  if (cachedPrimary) return cachedPrimary;

  // 2) provider selection
  if (providerMode === "osm") {
    const items = await nearbyHospitalsOSM({ lat, lng, radiusM });
    await setCache("osm", cacheKey, items, ttl);
    return items;
  }

  // google or auto: try google first
  try {
    if (!GOOGLE_BUCKET.take(1)) throw new Error("Google RPM limit hit");
    const items = await nearbyHospitalsGoogle({ lat, lng, radiusM });
    await setCache("google", cacheKey, items, ttl);
    return items;
  } catch (e) {
    if (providerMode === "google") throw e; // strict mode

    // auto fallback to OSM
    try {
      const items = await nearbyHospitalsOSM({ lat, lng, radiusM });
      await setCache("osm", cacheKey, items, ttl);
      return items;
    } catch (e2) {
      // ✅ do not crash app
      return [];
    }
  }
}

async function searchHospitals({ q, lat, lng }) {
  const ttl = Number(process.env.PLACES_CACHE_TTL_SEC || 86400);
  const providerMode = (process.env.PLACES_PROVIDER || "auto").toLowerCase();
  const cacheKey = keySearch(q, lat, lng);

  // 1) cache check
  const primary = providerMode === "osm" ? "osm" : "google";
  const cachedPrimary = await getCache(primary, cacheKey);
  if (cachedPrimary) return cachedPrimary;

  if (providerMode === "osm") {
    const items = await searchHospitalsOSM({ q, lat, lng });
    await setCache("osm", cacheKey, items, ttl);
    return items;
  }

  // google or auto
  try {
    if (!GOOGLE_BUCKET.take(1)) throw new Error("Google RPM limit hit");
    const items = await searchHospitalsGoogle({ q, lat, lng });
    await setCache("google", cacheKey, items, ttl);
    return items;
  } catch (e) {
    if (providerMode === "google") throw e;

    // auto fallback to OSM
    try {
      const items = await searchHospitalsOSM({ q, lat, lng });
      await setCache("osm", cacheKey, items, ttl);
      return items;
    } catch (e2) {
      return [];
    }
  }
}

module.exports = { nearbyHospitals, searchHospitals };
