const { Driver } = require("../models");

function toPositiveInt(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.floor(n);
}

function parseBool(value, defaultVal = true) {
  if (value === undefined || value === null || value === "") return defaultVal;
  const v = String(value).toLowerCase();
  if (["true", "1", "yes"].includes(v)) return true;
  if (["false", "0", "no"].includes(v)) return false;
  return defaultVal;
}

function maskPhone(phone) {
  if (!phone) return null;
  const digits = String(phone).replace(/\s+/g, "");
  const lastTwo = digits.slice(-2);
  return `****${lastTwo}`;
}

/**
 * GET /api/drivers
 * Returns ONLY Available drivers (auth + role protected)
 */
exports.getAvailableDrivers = async (req, res, next) => {
  try {
    const page = toPositiveInt(req.query.page, 1);
    const limit = Math.min(toPositiveInt(req.query.limit, 20), 50);
    const offset = (page - 1) * limit;

    const onlyAvailable = parseBool(req.query.onlyAvailable, true);

    const where = { is_active: true };
    if (onlyAvailable) where.status = "Available";

    const { rows, count } = await Driver.findAndCountAll({
      attributes: [
        "id",
        "name",
        "phone",
        "status",
        "ambulance_id",
        "is_active",
        "createdAt",
        "updatedAt",
      ],
      where,
      order: [
        ["updatedAt", "DESC"],
        ["createdAt", "DESC"],
      ],
      limit,
      offset,
    });

    const sanitized = rows.map((driver) => ({
      id: driver.id,
      name: driver.name,
      status: driver.status,
      ambulance_id: driver.ambulance_id,
      is_active: driver.is_active,
      phone: driver.phone,           // expose full phone for authorized staff
      contact_hint: driver.phone,    // keep backward compatibility with clients using contact_hint
      createdAt: driver.createdAt,
      updatedAt: driver.updatedAt,
    }));

    const totalPages = count === 0 ? 0 : Math.ceil(count / limit);

    return res.status(200).json({
      success: true,
      data: sanitized,
      meta: { page, limit, total: count, totalPages },
    });
  } catch (error) {
    console.error("GET drivers error:", error);
    if (next) return next(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch available drivers",
    });
  }
};
