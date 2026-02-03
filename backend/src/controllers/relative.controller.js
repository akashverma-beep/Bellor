const { Patient, EmergencyTrip, GPSLog } = require("../models");

async function relativeDashboard(req, res, next) {
  try {
    const relativePhone = req.user?.phone;
    if (!relativePhone) {
      return res.status(400).json({ success: false, message: "User phone missing" });
    }

    // 1) Latest patient by relative phone (matches your Patient model)
    const patient = await Patient.findOne({
      where: { relative_phone: relativePhone }, // ✅ exists in Patient.js
      order: [["createdAt", "DESC"]],
    });

    if (!patient) {
      return res.json({
        success: true,
        data: { patient: null, trip: null, hospital: null, ambulance: null, driver: null, gps: null },
      });
    }

    // 2) Latest trip for that patient (include hospital/ambulance/driver via associations)
    const trip = await EmergencyTrip.findOne({
      where: { patient_id: patient.id },
      order: [["createdAt", "DESC"]],
      include: [
        { association: "hospital" },
        { association: "ambulance" },
        { association: "driver" },
      ],
    });

    // 3) Latest gps for that trip
    const gps = trip
      ? await GPSLog.findOne({
          where: { trip_id: trip.id },
          order: [["createdAt", "DESC"]],
        })
      : null;

    return res.json({
      success: true,
      data: {
        patient,
        trip,
        hospital: trip?.hospital ?? null,
        ambulance: trip?.ambulance ?? null,
        driver: trip?.driver ?? null,
        gps,
      },
    });
  } catch (e) {
    next(e);
  }
}

module.exports = { relativeDashboard };
