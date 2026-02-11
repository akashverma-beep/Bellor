const { GPSLog, EmergencyTrip } = require("../models");

async function getTripLive(req, res, next) {
  try {
    const { id } = req.params;
    const trip = await EmergencyTrip.findByPk(id, { attributes: ["id", "status", "emergency_level"] });
    if (!trip) return res.status(404).json({ success: false, message: "Trip not found" });

    const logs = await GPSLog.findAll({ where: { trip_id: id }, order: [["createdAt", "DESC"]], limit: 20 });
    const latest = logs.map(l => ({ lat: l.latitude, lng: l.longitude, ts: l.createdAt }));

    res.json({ success: true, trip: { id: trip.id, status: trip.status, emergency: trip.emergency_level }, latest });
  } catch (err) {
    next(err);
  }
}

module.exports = { getTripLive };
