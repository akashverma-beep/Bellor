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

// Lower score is better.
function scoreHospitalCandidate({ distanceKm, rating, userRatingCount, name }) {
  const d = toNumber(distanceKm, 999);
  const r = toNumber(rating, 0);
  const c = toNumber(userRatingCount, 0);
  const n = normalizeText(name);

  let quality = 0;
  if (r > 0) quality += r * 1.8;
  if (c > 0) quality += Math.min(Math.log10(c + 1), 3) * 1.4;

  if (hasAnyToken(n, STRONG_TERTIARY_TOKENS)) quality += 2.2;
  if (hasAnyToken(n, BRAND_TERTIARY_TOKENS)) quality += 1.8;
  if (n.includes("hospital")) quality += 0.2;

  if (hasAnyToken(n, LOW_CAPABILITY_TOKENS)) quality -= 1.6;
  if (hasAnyToken(n, SPECIALTY_ONLY_TOKENS)) quality -= 2.4;

  const distancePenalty = Math.log1p(Math.max(0, d)) * 3.1;
  return distancePenalty - quality;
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
