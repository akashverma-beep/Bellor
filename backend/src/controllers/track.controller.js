const { GPSLog, EmergencyTrip, Patient, Hospital } = require("../models");
const { verifyTrackToken } = require("../utils/trackToken");

async function getTripLive(req, res, next) {
  try {
    const { id: token } = req.params;

    let decoded;
    try {
      decoded = verifyTrackToken(token);
    } catch (err) {
      return res.status(401).json({ success: false, message: "Tracking link is invalid or expired" });
    }

    const tripId = decoded.tid;

    const trip = await EmergencyTrip.findByPk(tripId, {
      attributes: ["id", "status", "emergency_level", "hospital_id", "patient_id"],
      include: [
        { model: Patient, as: "patient", attributes: ["name", "relative_phone"] },
        { model: Hospital, as: "hospital", attributes: ["name", "phone", "address"] },
      ],
    });
    if (!trip) return res.status(404).json({ success: false, message: "Trip not found" });

    const logs = await GPSLog.findAll({
      where: { trip_id: tripId },
      order: [["createdAt", "DESC"]],
      limit: 20,
    });
    const latest = logs.map((l) => ({ lat: l.latitude, lng: l.longitude, ts: l.createdAt }));

    res.json({
      success: true,
      trip: {
        id: trip.id,
        status: trip.status,
        emergency: trip.emergency_level,
        hospital: trip.hospital ? { name: trip.hospital.name, phone: trip.hospital.phone, address: trip.hospital.address } : null,
        patient: trip.patient ? { name: trip.patient.name, relative_phone: trip.patient.relative_phone } : null,
      },
      latest,
      expiresAt: decoded.exp ? decoded.exp * 1000 : null,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getTripLive };
