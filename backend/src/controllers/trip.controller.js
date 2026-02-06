const { ApiError } = require("../utils/ApiError");
const { Ambulance, Driver, Patient, Hospital, EmergencyTrip, GPSLog, User } = require("../models");
const { sendSms, sendWhatsapp, voiceCall, placesNearby } = require("../utils/notify");
const { env } = require("../config/env");

// ✅ Allowed status values used by Mobile + Web
const ALLOWED_STATUS = new Set([
  "PATIENT_ONBOARD",
  "ON_WAY",
  "ON_THE_WAY", // legacy
  "REACHED_HOSPITAL",
  "PATIENT_ADMITTED",
]);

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

async function pickNearestHospitalDB(lat, lng) {
  const hospitals = await Hospital.findAll({
    attributes: ["id", "name", "phone", "latitude", "longitude", "is_registered"],
    where: { is_registered: true }, // prefer known hospitals
    limit: 500,
  });

  let best = null;
  for (const h of hospitals) {
    if (h.latitude == null || h.longitude == null) continue;
    const d = haversineKm(lat, lng, Number(h.latitude), Number(h.longitude));
    if (!best || d < best.distanceKm) best = { hospital: h, distanceKm: d };
  }
  return best?.hospital || null;
}

async function createTrip(req, res, next) {
  try {
    const staffId = req.user?.id;
    if (!staffId) throw new ApiError(401, "Unauthorized");

    const {
      emergencyLevel, // "RED" | "GREEN"
      ambulanceId,
      driverId,
      selectedHospitalId, // only GREEN
      patient,
      relativePhone,
      currentLocation, // {lat,lng}
    } = req.body;

    if (!["RED", "GREEN"].includes(emergencyLevel)) throw new ApiError(400, "Invalid emergencyLevel");
    if (!ambulanceId || !driverId) throw new ApiError(400, "ambulanceId and driverId required");
    if (!patient?.name) throw new ApiError(400, "patient.name required");
    if (!relativePhone) throw new ApiError(400, "relativePhone required");
    if (!currentLocation?.lat || !currentLocation?.lng) throw new ApiError(400, "currentLocation required");

    console.log("📥 createTrip payload:", { body: req.body, staffId });

    // ✅ Create Patient (REGISTER time pe patient table me save)
    // Note: Patient model me phone/notes nahi hai, isliye symptoms me store kar rahe.
    const p = await Patient.create({
      name: patient.name,
      relative_phone: relativePhone,
      age: patient.age || null,
      gender: patient.gender || null,
      symptoms: patient.symptoms || patient.notes || null,
    });

    // Hospital choose
    let hospital = null;

    if (emergencyLevel === "GREEN") {
      if (!selectedHospitalId) throw new ApiError(400, "selectedHospitalId required for GREEN");
      hospital = await Hospital.findByPk(selectedHospitalId);
      if (!hospital) throw new ApiError(404, "Selected hospital not found");
    } else {
      // RED => auto nearest
      hospital = await pickNearestHospitalDB(Number(currentLocation.lat), Number(currentLocation.lng));

      // fallback: Google Places + temporary hospital (unknown)
      if (!hospital) {
        const places = await placesNearby(Number(currentLocation.lat), Number(currentLocation.lng), 15000, "hospital");
        const first = places && places.length ? places[0] : null;
        if (first) {
          const loc = first.geometry?.location || {};
          hospital = await Hospital.create({
            name: first.name || "Unknown Hospital",
            phone: first.international_phone_number || null,
            latitude: loc.lat || null,
            longitude: loc.lng || null,
            is_registered: false,
          });
        }
      }

      if (!hospital) throw new ApiError(404, "No hospital found to auto-select (add hospitals lat/lng)");
    }

    // ✅ Create trip with PATIENT_ONBOARD status
    const trip = await EmergencyTrip.create({
      ambulance_id: ambulanceId,
      driver_id: driverId,
      patient_id: p.id,
      hospital_id: hospital.id,
      staff_id: staffId,
      emergency_level: emergencyLevel,
      status: "PATIENT_ONBOARD",
    });

    console.log("✅ Trip created:", { tripId: trip.id, ambulanceId, driverId, hospitalId: hospital.id });

    // Save first GPS
    await GPSLog.create({
      trip_id: trip.id,
      latitude: Number(currentLocation.lat),
      longitude: Number(currentLocation.lng),
    });

    // Update statuses
    await Ambulance.update({ status: "On Duty" }, { where: { id: ambulanceId } });
    await Driver.update({ status: "On Duty" }, { where: { id: driverId } });

    // Relative user auto-create
    const relativeUser =
      (await User.findOne({ where: { phone: relativePhone } })) ||
      (await User.create({ name: "Relative", phone: relativePhone, role: "RELATIVE", password_hash: "123456" }));

    // Notify hospital
    try {
      if (hospital.is_registered) {
        const io = require("../config/socket").getIO();
        io.to(`hospital:${hospital.id}`).emit("trip:new", {
          tripId: trip.id,
          emergencyLevel,
          patient: { id: p.id, name: p.name },
          ambulanceId: ambulanceId,
        });
      } else {
        const msg = `Emergency alert from Bellor. An ambulance is arriving shortly. Emergency: ${emergencyLevel}. Track: ${
          env.TRACK_BASE_URL || ""
        }/track/${trip.id}`;
        if (hospital.phone) {
          await sendSms(hospital.phone, msg);
          await sendWhatsapp(hospital.phone, msg);
          const twiml = `<Response><Say voice="alice">This is an emergency alert from Bellor. An ambulance is arriving shortly. Please prepare for arrival.</Say></Response>`;
          await voiceCall(hospital.phone, twiml);
        }
      }
    } catch (err) {
      console.error("Notification send error:", err.message);
    }

    return res.json({
      success: true,
      trip: {
        id: trip.id,
        emergencyLevel,
        hospital: {
          id: hospital.id,
          name: hospital.name,
          phone: hospital.phone,
          is_registered: hospital.is_registered,
          latitude: hospital.latitude,
          longitude: hospital.longitude,
        },
      },
      relativeLogin: {
        phone: relativeUser.phone,
        password: "123456",
      },
    });
  } catch (e) {
    next(e);
  }
}

// ✅ PATCH /api/trip/:id/status
// Updates EmergencyTrip.status. If status becomes PATIENT_ADMITTED, also updates Patient.discharge_status.
async function updateTripStatus(req, res, next) {
  try {
    const { id } = req.params;
    const raw = String(req.body?.status || "").trim();
    if (!raw) throw new ApiError(400, "status required");

    // normalize
    let status = raw.toUpperCase();
    if (status === "ON_THE_WAY") status = "ON_WAY";
    if (status === "REACHED" || status === "REACHED_HOSPITAL") status = "REACHED_HOSPITAL";
    if (status === "ADMITTED" || status === "PATIENT_ADMIT") status = "PATIENT_ADMITTED";

    if (!ALLOWED_STATUS.has(status) && !ALLOWED_STATUS.has(raw)) {
      throw new ApiError(400, `Invalid status: ${raw}`);
    }

    const trip = await EmergencyTrip.findByPk(id);
    if (!trip) throw new ApiError(404, "Trip not found");

    // ✅ Update trip status
    trip.status = status;
    await trip.save();

    // ✅ If admitted: update patient table
    if (status === "PATIENT_ADMITTED" && trip.patient_id) {
      await Patient.update({ discharge_status: "ADMITTED" }, { where: { id: trip.patient_id } });
    }

//     // ✅ Trip completed → free ambulance & driver
// if (status === "PATIENT_ADMITTED") {
//   // Ambulance back to AVAILABLE
//   if (trip.ambulance_id) {
//     await Ambulance.update(
//       { status: "Available" },
//       { where: { id: trip.ambulance_id } }
//     );
//   }

//   // Driver back to AVAILABLE
//   if (trip.driver_id) {
//     await Driver.update(
//       { status: "Available" },
//       { where: { id: trip.driver_id } }
//     );
//   }
// }


    // ✅ Realtime emit (if socket mounted)
    const io = req.app?.get?.("io");
    if (io) {
      io.emit("trip:updated", { tripId: trip.id, status: trip.status, hospital_id: trip.hospital_id });
      io.to(`hospital:${trip.hospital_id}`).emit("trip:updated", {
        tripId: trip.id,
        status: trip.status,
        hospital_id: trip.hospital_id,
      });
      io.to(`trip:${trip.id}`).emit("trip:updated", { tripId: trip.id, status: trip.status, hospital_id: trip.hospital_id });
    }

    return res.json({ success: true, trip });
  } catch (e) {
    next(e);
  }
}

async function completeTrip(req, res, next) {
  try {
    const { id } = req.params;

    const trip = await EmergencyTrip.findByPk(id);
    if (!trip) throw new ApiError(404, "Trip not found");

    // ensure admitted
    trip.status = "PATIENT_ADMITTED";
    await trip.save();

    if (trip.patient_id) {
      await Patient.update(
        { discharge_status: "ADMITTED" },
        { where: { id: trip.patient_id } }
      );
    }

    // ✅ NOW free ambulance & driver
    if (trip.ambulance_id) {
      await Ambulance.update(
        { status: "Available" },
        { where: { id: trip.ambulance_id } }
      );
    }

    if (trip.driver_id) {
      await Driver.update(
        { status: "Available" },
        { where: { id: trip.driver_id } }
      );
    }

    return res.json({ success: true, message: "Trip completed", tripId: trip.id });
  } catch (e) {
    next(e);
  }
}


async function pushGps(req, res, next) {
  try {
    const { id } = req.params;
    const { lat, lng } = req.body;
    if (!lat || !lng) throw new ApiError(400, "lat,lng required");

    await GPSLog.create({ trip_id: id, latitude: Number(lat), longitude: Number(lng) });

    res.json({ success: true });
  } catch (e) {
    next(e);
  }
}

module.exports = { createTrip, pushGps, updateTripStatus , completeTrip  };
