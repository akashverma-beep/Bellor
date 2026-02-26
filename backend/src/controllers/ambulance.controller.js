const { Ambulance } = require("../models");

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

/**
 * GET /api/ambulances
 * Returns ONLY Available ambulances (auth + role protected)
 */
exports.getAvailableAmbulances = async (req, res, next) => {
  try {
    const page = toPositiveInt(req.query.page, 1);
    const limit = Math.min(toPositiveInt(req.query.limit, 20), 50);
    const offset = (page - 1) * limit;

    const onlyAvailable = parseBool(req.query.onlyAvailable, true);

    const where = { is_active: true };
    if (onlyAvailable) where.status = "Available";

    const { rows, count } = await Ambulance.findAndCountAll({
      attributes: [
        "id",
        "vehicle_number",
        "type",
        "status",
        "icon_name",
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

    const totalPages = count === 0 ? 0 : Math.ceil(count / limit);

    return res.status(200).json({
      success: true,
      data: rows,
      meta: { page, limit, total: count, totalPages },
    });
  } catch (error) {
    console.error("GET ambulances error:", error);
    if (next) return next(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch available ambulances",
    });
  }
};
