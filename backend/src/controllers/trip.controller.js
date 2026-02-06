const { ApiError } = require("../utils/ApiError");
const { Ambulance, Driver, Patient, Hospital, EmergencyTrip, GPSLog, User } = require("../models");
const { sendSms, sendWhatsapp, voiceCall } = require("../utils/notify");
const { env } = require("../config/env");

// ✅ Use switchable Places (GOOGLE/OSM/AUTO + cache + limiter)
const { nearbyHospitals: placesNearby } = require("../services/places.service");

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

function isMultiSpecialtyName(name = "") {
  const n = String(name).toLowerCase();
  return (
    n.includes("multi") ||
    n.includes("multispecial") ||
    n.includes("multi-special") ||
    n.includes("super specialty") ||
    n.includes("superspecial") ||
    n.includes("medical college") ||
    n.includes("institute") ||
    n.includes("research") ||
    n.includes("care hospital")
  );
}

// lower score = better
function scoreHospital({ distanceKm, rating, userRatingCount, name }) {
  const r = Number(rating || 0);
  const c = Number(userRatingCount || 0);
  const d = Number(distanceKm || 999);

  const bonus = isMultiSpecialtyName(name) ? -0.6 : 0; // multispeciality boost
  const reviewBoost = Math.log10(c + 1); // 0..~5

  return d * 0.7 - r * 1.2 - reviewBoost * 0.35 + bonus;
}

async function upsertGoogleHospital(place) {
  // place normalized: { placeId,name,address,lat,lng,rating,userRatingCount }
  if (!place?.placeId) return null;

  const existing = await Hospital.findOne({ where: { google_place_id: place.placeId } });
  if (existing) return existing;

  const created = await Hospital.create({
    name: place.name || "Google Hospital",
    phone: null,
    latitude: place.lat ?? null,
    longitude: place.lng ?? null,
    is_registered: false,
    source: "GOOGLE",
    google_place_id: place.placeId,
    rating: place.rating ?? null,
    user_rating_count: place.userRatingCount ?? null,
  });

  return created;
}

// ✅ IMPORTANT: match your DB enum values
// Change these two strings to your exact ENUM values if needed:
function normalizeAmbulanceStatus(kind) {
  // kind: "ON_DUTY" | "AVAILABLE"
  // If your enum is "ON_DUTY"/"AVAILABLE" then return that.
  // If your enum is "On Duty"/"Available" then return that.
  if (kind === "ON_DUTY") return process.env.AMBULANCE_STATUS_ON_DUTY || "On Duty";
  return process.env.AMBULANCE_STATUS_AVAILABLE || "Available";
}
function normalizeDriverStatus(kind) {
  if (kind === "ON_DUTY") return process.env.DRIVER_STATUS_ON_DUTY || "On Duty";
  return process.env.DRIVER_STATUS_AVAILABLE || "Available";
}

const ALLOWED_TRIP_STATUS = new Set([
  "PATIENT_ONBOARD",
  "ON_WAY",
  "REACHED_HOSPITAL",
  "PATIENT_ADMITTED",
]);

function normalizeTripStatus(raw) {
  let status = String(raw || "").trim().toUpperCase();
  if (status === "ON_THE_WAY") status = "ON_WAY";
  if (status === "REACHED") status = "REACHED_HOSPITAL";
  if (status === "REACHED_HOSPITAL") status = "REACHED_HOSPITAL";
  if (status === "PATIENT_ON_BOARD") status = "PATIENT_ONBOARD";
  if (status === "ADMITTED" || status === "PATIENT_ADMIT") status = "PATIENT_ADMITTED";
  return status;
}

// ✅ POST /api/trips
async function createTrip(req, res, next) {
  try {
    const staffId = req.user?.id;
    if (!staffId) throw new ApiError(401, "Unauthorized");

    const {
      emergencyLevel, // "RED" | "GREEN"
      ambulanceId,
      driverId,
      selectedHospitalId, // DB hospital id (GREEN)
      selectedHospital,   // Google hospital object (GREEN) {placeId,name,address,lat,lng,rating,userRatingCount}
      patient,
      relativePhone,
      currentLocation, // {lat,lng}
    } = req.body;

    if (!["RED", "GREEN"].includes(emergencyLevel)) throw new ApiError(400, "Invalid emergencyLevel");
    if (!ambulanceId || !driverId) throw new ApiError(400, "ambulanceId and driverId required");
    if (!patient?.name) throw new ApiError(400, "patient.name required");
    if (!relativePhone) throw new ApiError(400, "relativePhone required");
    if (!currentLocation?.lat || !currentLocation?.lng) throw new ApiError(400, "currentLocation required");

    // ✅ Create Patient (REGISTER time)
    const p = await Patient.create({
      name: patient.name,
      phone: patient.phone || null,
      age: patient.age || null,
      gender: patient.gender || null,
      notes: patient.notes || null,
      relative_phone: relativePhone,
    });

    let hospital = null;

    // ---------------- GREEN: user selects hospital ----------------
    if (emergencyLevel === "GREEN") {
      if (selectedHospitalId) {
        hospital = await Hospital.findByPk(selectedHospitalId);
        if (!hospital) throw new ApiError(404, "Selected hospital not found (DB id)");
      } else if (selectedHospital?.placeId) {
        hospital = await upsertGoogleHospital(selectedHospital);
        if (!hospital) throw new ApiError(400, "selectedHospital invalid");
      } else {
        throw new ApiError(400, "selectedHospitalId or selectedHospital(placeId) required for GREEN");
      }
    }

    // ---------------- RED: auto-select best nearby ----------------
    if (emergencyLevel === "RED") {
      const lat = Number(currentLocation.lat);
      const lng = Number(currentLocation.lng);

      // ✅ from places.service (auto: google -> osm fallback)
      const places = await placesNearby({ lat, lng, radiusM: 15000 });

      const candidates = (places || [])
        .filter((x) => x.lat != null && x.lng != null)
        .map((x) => {
          const distanceKm = haversineKm(lat, lng, Number(x.lat), Number(x.lng));
          const score = scoreHospital({
            distanceKm,
            rating: x.rating,
            userRatingCount: x.userRatingCount,
            name: x.name,
          });
          return { ...x, distanceKm, score };
        })
        .sort((a, b) => a.score - b.score);

      const best = candidates[0];
      if (!best) throw new ApiError(404, "No hospitals found nearby");

      // If best is DB hospital (already has id) OR google hospital (placeId)
      if (best.id) {
        hospital = await Hospital.findByPk(best.id);
      } else if (best.placeId) {
        hospital = await upsertGoogleHospital(best);
      }

      if (!hospital) throw new ApiError(404, "Unable to select hospital");
    }

    // ✅ Create trip with PATIENT_ONBOARD
    const trip = await EmergencyTrip.create({
      ambulance_id: ambulanceId,
      driver_id: driverId,
      patient_id: p.id,
      hospital_id: hospital.id,
      staff_id: staffId,
      emergency_level: emergencyLevel,
      status: "PATIENT_ONBOARD",
    });

    // Save first GPS
    await GPSLog.create({
      trip_id: trip.id,
      latitude: Number(currentLocation.lat),
      longitude: Number(currentLocation.lng),
    });

    // ✅ Update resources to On Duty
    await Ambulance.update(
      { status: normalizeAmbulanceStatus("ON_DUTY") },
      { where: { id: ambulanceId } }
    );
    await Driver.update(
      { status: normalizeDriverStatus("ON_DUTY") },
      { where: { id: driverId } }
    );

    // Relative user auto-create
    const relativeUser =
      (await User.findOne({ where: { phone: relativePhone } })) ||
      (await User.create({ name: "Relative", phone: relativePhone, role: "RELATIVE", password_hash: "123456" }));

    // Notify hospital
    try {
      if (hospital.is_registered) {
        const io = req.app?.get?.("io");
        if (io) {
          io.to(`hospital:${hospital.id}`).emit("trip:new", {
            tripId: trip.id,
            emergencyLevel,
            patient: { id: p.id, name: p.name },
            ambulanceId,
          });
        }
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
          google_place_id: hospital.google_place_id || null,
          source: hospital.source || "DB",
          rating: hospital.rating || null,
          user_rating_count: hospital.user_rating_count || null,
        },
      },
      relativeLogin: { phone: relativeUser.phone, password: "123456" },
    });
  } catch (e) {
    next(e);
  }
}

// ✅ PATCH /api/trips/:id/status
async function updateTripStatus(req, res, next) {
  try {
    const { id } = req.params;
    const raw = String(req.body?.status || "").trim();
    if (!raw) throw new ApiError(400, "status required");

    const status = normalizeTripStatus(raw);
    if (!ALLOWED_TRIP_STATUS.has(status)) throw new ApiError(400, `Invalid status: ${raw}`);

    const trip = await EmergencyTrip.findByPk(id);
    if (!trip) throw new ApiError(404, "Trip not found");

    trip.status = status;
    await trip.save();

    // ✅ patient admitted => patient table update
    if (status === "PATIENT_ADMITTED" && trip.patient_id) {
      await Patient.update({ discharge_status: "ADMITTED" }, { where: { id: trip.patient_id } });
    }

    // ✅ realtime emit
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

// ✅ POST /api/trips/:id/complete
async function completeTrip(req, res, next) {
  try {
    const { id } = req.params;

    const trip = await EmergencyTrip.findByPk(id);
    if (!trip) throw new ApiError(404, "Trip not found");

    // ✅ Ensure admitted
    trip.status = "PATIENT_ADMITTED";
    await trip.save();

    // ✅ Update patient table
    if (trip.patient_id) {
      await Patient.update({ discharge_status: "ADMITTED" }, { where: { id: trip.patient_id } });
    }

    // ✅ Free resources
    if (trip.ambulance_id) {
      await Ambulance.update(
        { status: normalizeAmbulanceStatus("Available") },
        { where: { id: trip.ambulance_id } }
      );
    }

    if (trip.driver_id) {
      await Driver.update(
        { status: normalizeDriverStatus("Available") },
        { where: { id: trip.driver_id } }
      );
    }

    // ✅ realtime emit (optional)
    const io = req.app?.get?.("io");
    if (io) {
      io.emit("trip:completed", { tripId: trip.id });
      io.to(`trip:${trip.id}`).emit("trip:completed", { tripId: trip.id });
      io.to(`hospital:${trip.hospital_id}`).emit("trip:completed", { tripId: trip.id });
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

module.exports = { createTrip, pushGps, updateTripStatus, completeTrip };
