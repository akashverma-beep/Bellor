const { ApiError } = require("../utils/ApiError");
const {
  EmergencyTrip,
  Ambulance,
  Patient,
  GPSLog,
  Driver,
  Hospital,
  User, // ✅ added
} = require("../models");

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
      where: { hospital_id: req.user.hospital_id },
      include: [
        { model: Ambulance, as: "ambulance", attributes: ["vehicle_number", "type"] },
        { model: Driver, as: "driver", attributes: ["name", "phone"] },
        { model: Patient, as: "patient", attributes: ["name"] },

        // ✅ 4) staff join add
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
        ? {
            lat: Number(last.latitude),
            lng: Number(last.longitude),
            updatedAt: last.createdAt,
          }
        : null;

      const severity = t.emergency_level === "RED" ? "CRITICAL" : "NORMAL";

      // ✅ status mapping for Dashboard KPI
      const status = t.status === "ON_THE_WAY" ? "ON_WAY" : t.status;

      let distanceKm = null;
      let etaSec = null;

      if (
        hospital?.latitude != null &&
        hospital?.longitude != null &&
        lastGps?.lat != null &&
        lastGps?.lng != null
      ) {
        distanceKm = haversineKm(
          lastGps.lat,
          lastGps.lng,
          Number(hospital.latitude),
          Number(hospital.longitude)
        );

        // Rough ETA: 35 km/h average
        const avgSpeedKmh = 35;
        etaSec = Math.round((distanceKm / avgSpeedKmh) * 3600);
      }

      return {
        id: t.id,
        severity,
        status,

        // ✅ Dashboard search & cards
        patientName: t.patient?.name || "Unknown Patient",
        vehicleNumber: t.ambulance?.vehicle_number || "N/A",
        ambulanceType: t.ambulance?.type || null,

        driverName: t.driver?.name || null,
        driverPhone: t.driver?.phone || null,

        // ✅ 5) Response me staff fields bhejo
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

async function assignDoctor(req, res, next) {
  try {
    const { patientId, doctorId } = req.body || {};

    if (!patientId || !doctorId) {
      throw new ApiError(400, "patientId and doctorId are required");
    }

    const doctor = await User.findByPk(doctorId);
    if (!doctor || String(doctor.role).toUpperCase() !== "DOCTOR") {
      throw new ApiError(404, "Doctor not found");
    }

    if (doctor.hospital_id !== req.user.hospital_id) {
      throw new ApiError(403, "Doctor is not in your hospital");
    }

    const patient = await Patient.findByPk(patientId);
    if (!patient) throw new ApiError(404, "Patient not found");

    if (patient.hospital_id && patient.hospital_id !== req.user.hospital_id) {
      throw new ApiError(403, "Patient is not in your hospital");
    }

    await patient.update({ doctor_id: doctorId });

    res.json({ success: true, patientId, doctorId });
  } catch (e) {
    next(e);
  }
}

module.exports = { incoming, assignDoctor };
