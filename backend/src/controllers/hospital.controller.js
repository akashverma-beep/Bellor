const { ApiError } = require("../utils/ApiError");
const { EmergencyTrip, Ambulance, Patient, GPSLog } = require("../models");

async function incoming(req, res, next) {
  try {
    if (!req.user.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const trips = await EmergencyTrip.findAll({
      where: { hospital_id: req.user.hospital_id },
      include: [
        { model: Ambulance, as: "ambulance", attributes: ["vehicle_number"] },
        { model: Patient, as: "patient", attributes: ["name"] },
        { model: GPSLog, as: "gps_logs", separate: true, limit: 1, order: [["createdAt", "DESC"]] },
      ],
      order: [["createdAt", "DESC"]],
      limit: 100,
    });

    const items = trips.map((t) => {
      const last = t.gps_logs?.[0] || null;
      return {
        id: t.id,
        severity: t.emergency_level === "RED" ? "CRITICAL" : "NORMAL",
        status: t.status,
        name: t.patient?.name || "Unknown",
        vehicle: t.ambulance?.vehicle_number || "N/A",
        lastGps: last ? { lat: Number(last.latitude), lng: Number(last.longitude), updatedAt: last.createdAt } : null,
      };
    });

    res.json({ success: true, items });
  } catch (e) {
    next(e);
  }
}

module.exports = { incoming };