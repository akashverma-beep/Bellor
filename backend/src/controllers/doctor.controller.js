const { ApiError } = require("../utils/ApiError");
const { EmergencyTrip, Patient, GPSLog, Ambulance, Driver } = require("../models");

function minsAgo(ts) {
  if (!ts) return null;
  const delta = Math.max(0, Math.floor((Date.now() - new Date(ts)) / 60000));
  return delta <= 1 ? "1 min ago" : `${delta} min ago`;
}

async function listPatients(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const trips = await EmergencyTrip.findAll({
      where: { hospital_id: req.user.hospital_id, staff_id: req.user.id },
      include: [
        { model: Patient, as: "patient", attributes: ["id", "name", "age", "gender", "symptoms", "diagnosis"] },
        { model: Ambulance, as: "ambulance", attributes: ["vehicle_number", "type"], required: false },
        { model: Driver, as: "driver", attributes: ["name", "phone"], required: false },
        {
          model: GPSLog,
          as: "gps_logs",
          separate: true,
          limit: 1,
          order: [["createdAt", "DESC"]],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: 200,
    });

    const map = new Map();

    for (const t of trips) {
      if (!t.patient) continue;
      const pid = t.patient.id;
      if (!map.has(pid)) {
        const last = t.gps_logs?.[0] || null;
        const lastGps = last
          ? { lat: Number(last.latitude), lng: Number(last.longitude), updatedAt: last.createdAt }
          : null;

        const severity = t.emergency_level === "RED" ? "CRITICAL" : "STABLE";
        const caseType = t.emergency_level === "RED" ? "RED CASE" : "GREEN CASE";

        map.set(pid, {
          id: t.patient.id,
          name: t.patient.name,
          age: t.patient.age || null,
          gender: t.patient.gender || null,
          status: severity,
          caseType,
          ward: t.ward || null,
          bed: t.bed || null,
          bp: t.bp || null,
          spo2: t.spo2 || null,
          note: t.patient.symptoms || t.patient.diagnosis || null,
          lastUpdated: lastGps ? minsAgo(lastGps.updatedAt) : minsAgo(t.updatedAt),
        });
      }
    }

    res.json({ success: true, patients: Array.from(map.values()) });
  } catch (e) {
    next(e);
  }
}

module.exports = { listPatients };
