const { Sequelize } = require("../models"); // ✅ correct import

async function getCache(provider, cacheKey) {
  // ✅ cache should never break API
  if (!Sequelize || typeof Sequelize.query !== "function") return null;

  const [rows] = await Sequelize.query(
    `SELECT payload FROM places_cache
     WHERE provider = :provider AND cache_key = :cacheKey AND expires_at > now()
     LIMIT 1`,
    { replacements: { provider, cacheKey } }
  );

  return rows?.[0]?.payload || null;
}

async function setCache(provider, cacheKey, payload, ttlSec) {
  if (!Sequelize || typeof Sequelize.query !== "function") return;

  await Sequelize.query(
    `INSERT INTO places_cache (provider, cache_key, payload, expires_at)
     VALUES (:provider, :cacheKey, :payload::jsonb, now() + (:ttlSec)::interval)
     ON CONFLICT (provider, cache_key)
     DO UPDATE SET payload = EXCLUDED.payload, expires_at = EXCLUDED.expires_at`,
    {
      replacements: {
        provider,
        cacheKey,
        payload: JSON.stringify(payload),
        ttlSec: `${ttlSec} seconds`,
      },
    }
  );
}

module.exports = { getCache, setCache };
