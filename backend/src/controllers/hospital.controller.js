const { ApiError } = require("../utils/ApiError");
const { EmergencyTrip, Ambulance, Patient, GPSLog, Driver, Hospital, User } = require("../models");
const { Op } = require("sequelize");

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

async function incoming(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const hospital = await Hospital.findByPk(req.user.hospital_id, {
      attributes: ["id", "name", "latitude", "longitude"],
    });

    const trips = await EmergencyTrip.findAll({
      where: {
        hospital_id: req.user.hospital_id,
        // ✅ Show only active statuses on web
        status: { [Op.in]: ["PATIENT_ONBOARD", "ON_WAY", "ON_THE_WAY", "REACHED_HOSPITAL"] },
      },
      include: [
        { model: Ambulance, as: "ambulance", attributes: ["vehicle_number", "type"] },
        { model: Driver, as: "driver", attributes: ["name", "phone"] },
        { model: Patient, as: "patient", attributes: ["name"] },
        { model: User, as: "staff", attributes: ["name", "phone"], required: false },
        {
          model: GPSLog,
          as: "gps_logs",
          separate: true,
          limit: 1,
          order: [["createdAt", "DESC"]],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: 100,
    });

    const items = trips.map((t) => {
      const last = t.gps_logs?.[0] || null;
      const lastGps = last
        ? { lat: Number(last.latitude), lng: Number(last.longitude), updatedAt: last.createdAt }
        : null;

      const severity = t.emergency_level === "RED" ? "CRITICAL" : "NORMAL";

      // ✅ normalize
      const status = t.status === "ON_THE_WAY" ? "ON_WAY" : t.status;

      let distanceKm = null;
      let etaSec = null;

      if (
        hospital?.latitude != null &&
        hospital?.longitude != null &&
        lastGps?.lat != null &&
        lastGps?.lng != null
      ) {
        distanceKm = haversineKm(lastGps.lat, lastGps.lng, Number(hospital.latitude), Number(hospital.longitude));
        const avgSpeedKmh = 35;
        etaSec = Math.round((distanceKm / avgSpeedKmh) * 3600);
      }

      return {
        id: t.id,
        severity,
        status,
        patientName: t.patient?.name || "Unknown Patient",
        vehicleNumber: t.ambulance?.vehicle_number || "N/A",
        ambulanceType: t.ambulance?.type || null,
        driverName: t.driver?.name || null,
        driverPhone: t.driver?.phone || null,
        staffName: t.staff?.name || null,
        staffPhone: t.staff?.phone || null,
        distanceKm,
        etaSec,
        lastGps,
      };
    });

    res.json({ success: true, items });
  } catch (e) {
    next(e);
  }
}

async function nearbyHospitals(req, res, next) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusKm = Number(req.query.radiusKm || 10);
    if (!lat || !lng) throw new ApiError(400, "lat,lng required");

    const hospitals = await Hospital.findAll({
      attributes: ["id", "name", "phone", "latitude", "longitude", "is_registered"],
      limit: 500,
    });

    const items = hospitals
      .filter((h) => h.latitude != null && h.longitude != null)
      .map((h) => ({ ...h.toJSON(), distanceKm: haversineKm(lat, lng, Number(h.latitude), Number(h.longitude)) }))
      .filter((x) => x.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 50);

    res.json({ success: true, items });
  } catch (e) {
    next(e);
  }
}

module.exports = { incoming, nearbyHospitals };
