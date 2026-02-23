// src/services/placesCache.service.js
const { sequelize } = require("../models"); // ✅ sequelize instance

async function getCache(provider, cacheKey) {
  try {
    if (!sequelize || typeof sequelize.query !== "function") return null;

    const [rows] = await sequelize.query(
      `SELECT payload
       FROM places_cache
       WHERE provider = :provider
         AND cache_key = :cacheKey
         AND expires_at > now()
       LIMIT 1`,
      {
        replacements: { provider, cacheKey },
      }
    );

    return rows?.[0]?.payload || null;
  } catch (e) {
    // ✅ cache should never break API
    return null;
  }
}

async function setCache(provider, cacheKey, payload, ttlSec) {
  try {
    if (!sequelize || typeof sequelize.query !== "function") return;

    const safeTtl = Number.isFinite(Number(ttlSec)) ? Math.max(10, Number(ttlSec)) : 86400;

    await sequelize.query(
      `INSERT INTO places_cache (provider, cache_key, payload, expires_at)
       VALUES (:provider, :cacheKey, :payload::jsonb, now() + make_interval(secs => :ttlSec))
       ON CONFLICT (provider, cache_key)
       DO UPDATE SET payload = EXCLUDED.payload, expires_at = EXCLUDED.expires_at`,
      {
        replacements: {
          provider,
          cacheKey,
          payload: JSON.stringify(payload),
          ttlSec: safeTtl,
        },
      }
    );
  } catch (e) {
    // ✅ ignore cache failures
  }
}

module.exports = { getCache, setCache };