const { Op } = require("sequelize");
const { Medicine } = require("../models");

exports.list = async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    const limit = Math.min(parseInt(req.query.limit || "20", 10), 50);
    const offset = Math.max(parseInt(req.query.offset || "0", 10), 0);

    const where = { is_active: true };

    if (q) {
      where[Op.or] = [
        { brand_name: { [Op.iLike]: `%${q}%` } },
        { generic_name: { [Op.iLike]: `%${q}%` } },
        { composition: { [Op.iLike]: `%${q}%` } },
      ];
    }

    const result = await Medicine.findAndCountAll({
      where,
      limit,
      offset,
      order: [["brand_name", "ASC"]],
      attributes: [
        "id",
        "brand_name",
        "generic_name",
        "composition",
        "form",
        "strength",
        "route",
        "manufacturer",
        "mrp",
      ],
    });

    const rows = result.rows || result.items || [];
    const count = result.count ?? 0;

    return res.json({ success: true, items: rows, total: count, limit, offset });
  } catch (err) {
    console.error("MEDICINES LIST ERROR:", err);
    return res.status(500).json({ success: false, message: "Failed to fetch medicines" });
  }
};

exports.getOne = async (req, res) => {
  try {
    const med = await Medicine.findByPk(req.params.id);
    if (!med) return res.status(404).json({ success: false, message: "Medicine not found" });
    return res.json({ success: true, item: med });
  } catch (err) {
    console.error("MEDICINE GETONE ERROR:", err);
    return res.status(500).json({ success: false, message: "Failed to fetch medicine" });
  }
};
