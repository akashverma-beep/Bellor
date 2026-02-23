const fetch = global.fetch;

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.nchc.org.tw/api/interpreter",
];

const NOMINATIM_ENDPOINT = "https://nominatim.openstreetmap.org/search";

const UA = "Bellor/1.0 (startup; contact: support@bellor.app)";
const ACCEPT_LANG = "en-IN,en;q=0.9,hi;q=0.8";

// ---------- helpers ----------
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchWithTimeout(url, opts = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...opts, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(t);
  }
}

function looksLikeJson(text) {
  const s = String(text || "").trim();
  return s.startsWith("{") || s.startsWith("[");
}

function mapOSM(el) {
  const lat = el.lat || el.center?.lat || null;
  const lng = el.lon || el.center?.lon || null;
  const name = el.tags?.name || "Hospital";
  const address = [
    el.tags?.["addr:street"],
    el.tags?.["addr:city"],
    el.tags?.["addr:state"],
  ]
    .filter(Boolean)
    .join(", ");

  return {
    placeId: `osm:${el.type}:${el.id}`,
    name,
    address,
    lat,
    lng,
    phone: el.tags?.phone || el.tags?.["contact:phone"] || null,
    openNow: null,
    businessStatus: null,
    rating: null,
    userRatingCount: null,
    types: ["hospital"],
    source: "OSM",
  };
}

async function safeJson(res, label = "OSM") {
  const ct = (res.headers.get("content-type") || "").toLowerCase();
  const txt = await res.text();

  // Some providers send JSON with wrong content-type; accept if body looks like JSON.
  const okJson = ct.includes("application/json") || looksLikeJson(txt);

  if (!okJson) {
    const head = txt.slice(0, 220).replace(/\s+/g, " ");
    const err = new Error(`${label} non-JSON response (${res.status}) => ${head}`);
    err.status = res.status;
    err._raw = txt;
    throw err;
  }

  try {
    return JSON.parse(txt);
  } catch (e) {
    const head = txt.slice(0, 220).replace(/\s+/g, " ");
    const err = new Error(`${label} invalid JSON (${res.status}) => ${head}`);
    err.status = res.status;
    err._raw = txt;
    throw err;
  }
}

// ---------- main ----------
async function nearbyHospitalsOSM({ lat, lng, radiusM = 15000, max = 40 }) {
  const query = `
[out:json][timeout:25];
(
  node["amenity"="hospital"](around:${radiusM},${lat},${lng});
  way["amenity"="hospital"](around:${radiusM},${lat},${lng});
  relation["amenity"="hospital"](around:${radiusM},${lat},${lng});
);
out center ${max};
  `.trim();

  let lastErr = null;

  for (let i = 0; i < OVERPASS_ENDPOINTS.length; i++) {
    const url = OVERPASS_ENDPOINTS[i];
    try {
      const res = await fetchWithTimeout(
        url,
        {
          method: "POST",
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            Accept: "application/json",
            "Accept-Language": ACCEPT_LANG,
            "User-Agent": UA,
          },
          body: query,
        },
        15000
      );

      // If Overpass is throttling, try next endpoint
      if (res.status === 429 || res.status === 502 || res.status === 503) {
        lastErr = new Error(`Overpass throttled (${res.status}) at ${url}`);
        await sleep(250 + i * 250);
        continue;
      }

      const data = await safeJson(res, "OSM Overpass");
      const els = (data.elements || []).slice(0, max);
      return els.map(mapOSM);
    } catch (e) {
      lastErr = e;
      // small backoff then next endpoint
      await sleep(250 + i * 250);
      continue;
    }
  }

  // If all endpoints failed, better to return empty array than crash upper layers (startup safe).
  // If you prefer strict mode, replace [] with: throw lastErr
  return [];
}

async function searchHospitalsOSM({ q, lat, lng, max = 40 }) {
  // Nominatim usage policy: MUST set User-Agent and should avoid heavy traffic.
  // We keep bounded viewbox to reduce load.
  const viewbox = `${lng - 0.3},${lat + 0.3},${lng + 0.3},${lat - 0.3}`;

  const url =
    `${NOMINATIM_ENDPOINT}?format=json` +
    `&q=${encodeURIComponent(`${q} hospital`)}` +
    `&limit=${max}` +
    `&addressdetails=1` +
    `&bounded=1` +
    `&viewbox=${encodeURIComponent(viewbox)}`;

  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          "Accept-Language": ACCEPT_LANG,
          "User-Agent": UA,
        },
      },
      12000
    );

    if (res.status === 429 || res.status === 502 || res.status === 503) {
      // throttled; return empty list
      return [];
    }

    const data = await safeJson(res, "OSM Nominatim");

    return (data || []).map((x) => ({
      placeId: `osm:nominatim:${x.place_id}`,
      name: x.display_name?.split(",")?.[0] || "Hospital",
      address: x.display_name || "",
      lat: Number(x.lat),
      lng: Number(x.lon),
      phone: null,
      openNow: null,
      businessStatus: null,
      rating: null,
      userRatingCount: null,
      types: ["hospital"],
      source: "OSM",
    }));
  } catch (e) {
    // startup-safe
    return [];
  }
}

module.exports = { nearbyHospitalsOSM, searchHospitalsOSM };
