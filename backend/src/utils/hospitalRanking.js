const STRONG_TERTIARY_TOKENS = [
  "medical college",
  "super speciality",
  "super specialty",
  "multispecial",
  "multi-special",
  "multi special",
  "trauma",
  "critical care",
  "emergency",
  "district hospital",
  "civil hospital",
];

const BRAND_TERTIARY_TOKENS = [
  "narayana",
  "apollo",
  "fortis",
  "medanta",
  "aiims",
  "max hospital",
  "manipal",
  "care hospital",
];

const LOW_CAPABILITY_TOKENS = [
  "clinic",
  "diagnostic",
  "pathology",
  "nursing home",
  "polyclinic",
];

const SPECIALTY_ONLY_TOKENS = [
  "eye",
  "dental",
  "ent",
  "ivf",
  "fertility",
  "skin",
  "derma",
];

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

function hasAnyToken(text, tokens) {
  return tokens.some((t) => text.includes(t));
}

function scoreHospitalCandidate({
  distanceKm,
  etaSec,
  rating,
  userRatingCount,
  name,
  openNow,
  businessStatus,
  emergencyLevel = "GREEN",
}) {
  const d = toNumber(distanceKm, 999);
  const eta = toNumber(etaSec, Math.round(d * 120)); // fallback rough
  const r = toNumber(rating, 0);
  const c = toNumber(userRatingCount, 0);
  const n = normalizeText(name);
  const level = String(emergencyLevel || "GREEN").toUpperCase();

  // --- QUALITY score (higher is better) ---
  let quality = 0;

  if (r > 0) quality += r * 2.0;

  // confidence: more votes => more trust (log scale)
  if (c > 0) quality += Math.min(Math.log10(c + 1), 4) * 1.6;

  if (hasAnyToken(n, STRONG_TERTIARY_TOKENS)) quality += 2.4;
  if (hasAnyToken(n, BRAND_TERTIARY_TOKENS)) quality += 1.6;
  if (n.includes("hospital")) quality += 0.2;

  if (hasAnyToken(n, LOW_CAPABILITY_TOKENS)) quality -= 1.8;
  if (hasAnyToken(n, SPECIALTY_ONLY_TOKENS)) quality -= 2.6;

  // operational preference
  if (businessStatus && String(businessStatus).toUpperCase() !== "OPERATIONAL") {
    quality -= 2.0;
  }
  if (openNow === false) {
    quality -= 1.4; // closed penalty (still not absolute reject)
  }

  // --- COST/penalty (lower is better) ---
  // RED => ETA dominates
  // GREEN => mixed
  const distancePenalty = Math.log1p(Math.max(0, d)) * (level === "RED" ? 2.2 : 2.8);
  const etaPenalty = Math.log1p(Math.max(30, eta)) * (level === "RED" ? 3.0 : 1.6);

  // Lower score is better
  return (distancePenalty + etaPenalty) - quality;
}

function rankHospitals(items = []) {
  return [...items].sort((a, b) => {
    const sa = toNumber(a.recommendedScore, Number.POSITIVE_INFINITY);
    const sb = toNumber(b.recommendedScore, Number.POSITIVE_INFINITY);
    if (sa !== sb) return sa - sb;

    const da = toNumber(a.distanceKm, Number.POSITIVE_INFINITY);
    const db = toNumber(b.distanceKm, Number.POSITIVE_INFINITY);
    if (da !== db) return da - db;

    return String(a.name || "").localeCompare(String(b.name || ""));
  });
}

module.exports = { scoreHospitalCandidate, rankHospitals };
