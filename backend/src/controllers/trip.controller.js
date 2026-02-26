const { ApiError } = require("../utils/ApiError");
const {
  Ambulance,
  Driver,
  Patient,
  Hospital,
  EmergencyTrip,
  GPSLog,
  User,
  Relative,
} = require("../models");
const { sendSms, sendWhatsapp, voiceCall } = require("../utils/notify");
const { env } = require("../config/env");
const crypto = require("crypto");
const { signTrackToken } = require("../utils/trackToken");
const { Op } = require("sequelize");
const sequelize = require("../config/db");

// ✅ Use switchable Places (GOOGLE/OSM/AUTO + cache + limiter)
const { nearbyHospitals: placesNearby } = require("../services/places.service");
const { scoreHospitalCandidate } = require("../utils/hospitalRanking");

// ✅ UUID validator (for safety if client sends placeId in selectedHospitalId by mistake)
const { isUUID } = require("validator");

/* ---------------------------------- HELPERS ---------------------------------- */

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function externalPlaceId(place) {
  const rawPlaceId = String(place?.placeId || "").trim();
  if (rawPlaceId) return rawPlaceId.slice(0, 150);

  const name = String(place?.name || "").trim().toLowerCase();
  const lat = Number(place?.lat);
  const lng = Number(place?.lng);

  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const source = String(place?.source || "EXT").trim().toUpperCase();
  const seed = `${source}|${name}|${lat.toFixed(6)}|${lng.toFixed(6)}`;
  const hash = crypto.createHash("sha1").update(seed).digest("hex");
  return `ext:${hash}`;
}

async function upsertExternalHospital(place) {
  const placeId = externalPlaceId(place);
  if (!placeId) return null;

  const existing = await Hospital.findOne({
    where: { google_place_id: placeId },
  });
  if (existing) return existing;

  const lat = Number(place?.lat);
  const lng = Number(place?.lng);

  return Hospital.create({
    name: place.name || "External Hospital",
    phone: null,
    latitude: Number.isFinite(lat) ? lat : null,
    longitude: Number.isFinite(lng) ? lng : null,
    is_registered: false,
    // Current DB enum supports only DB/GOOGLE.
    source: "GOOGLE",
    google_place_id: placeId,
    rating: place.rating ?? null,
    user_rating_count: place.userRatingCount ?? null,
    address: place.address ?? null,
  });
}

// ✅ IMPORTANT: match your DB enum values
function normalizeAmbulanceStatus(kind) {
  // kind: "ON_DUTY" | "AVAILABLE"
  if (kind === "ON_DUTY") return env.AMBULANCE_STATUS_ON_DUTY;
  return env.AMBULANCE_STATUS_AVAILABLE;
}
function normalizeDriverStatus(kind) {
  if (kind === "ON_DUTY") return env.DRIVER_STATUS_ON_DUTY;
  return env.DRIVER_STATUS_AVAILABLE;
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
  if (status === "PATIENT_ON_BOARD") status = "PATIENT_ONBOARD";
  if (status === "ADMITTED" || status === "PATIENT_ADMIT")
    status = "PATIENT_ADMITTED";
  return status;
}

function getIO(req) {
  return req.app?.get?.("io") || null;
}

function makeTrackingUrl(tripId) {
  const base = (process.env.TRACK_BASE_URL || env.TRACK_BASE_URL || "").replace(
    /\/$/,
    ""
  );
  const token = signTrackToken(tripId);
  const path = `/track/${encodeURIComponent(token)}`;
  return base ? `${base}${path}` : path;
}

function buildRelativeMessage({ patientName, emergencyLevel, hospitalName, trackingUrl }) {
  const level = String(emergencyLevel || "").toUpperCase();
  const levelLabel = level === "RED" ? "Critical" : level === "GREEN" ? "Normal" : level;

  return (
    `🚑 Bellor Live Ambulance Tracking` +
    `\nPatient: ${patientName || "Patient"}` +
    `\nEmergency: ${levelLabel}` +
    `\nHospital: ${hospitalName || "Pending"}` +
    `\nTrack live: ${trackingUrl}`
  );
}

// RBAC helpers
const HOSPITAL_ROLES = new Set(["HOSPITAL_ADMIN", "HOSPITAL_STAFF"]);
const HOSPITAL_STATUS_WRITE = new Set(["REACHED_HOSPITAL", "PATIENT_ADMITTED"]);
const ACTIVE_TRIP_STATUS = ["PATIENT_ONBOARD", "ON_WAY", "REACHED_HOSPITAL"];
const STATUS_ORDER = {
  PATIENT_ONBOARD: 1,
  ON_WAY: 2,
  REACHED_HOSPITAL: 3,
  PATIENT_ADMITTED: 4,
};

function roleOf(user) {
  return String(user?.role || "").toUpperCase();
}

function isAmbulanceStaff(user) {
  return roleOf(user) === "AMBULANCE_STAFF";
}

function isHospitalUser(user) {
  return HOSPITAL_ROLES.has(roleOf(user));
}

function sameId(a, b) {
  if (a == null || b == null) return false;
  return String(a) === String(b);
}

function assertTripActor(trip, user, { allowHospital = false, action = "perform this action" } = {}) {
  if (isAmbulanceStaff(user) && sameId(trip.staff_id, user?.id)) return "STAFF";

  if (allowHospital && isHospitalUser(user) && sameId(trip.hospital_id, user?.hospital_id)) {
    return "HOSPITAL";
  }

  throw new ApiError(403, `Not allowed to ${action} for this trip`);
}

function assertLatLng(lat, lng, { fieldHint = "lat,lng" } = {}) {
  const latNum = Number(lat);
  const lngNum = Number(lng);
  if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
    throw new ApiError(400, `${fieldHint} must be numbers`);
  }
  if (latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) {
    throw new ApiError(400, `${fieldHint} out of range`);
  }
  return { lat: latNum, lng: lngNum };
}

const GPS_MIN_INTERVAL_MS = 1000;
const GPS_DUP_DISTANCE_M = 5; // meters
const GPS_DUP_WINDOW_MS = 5000;
const GPS_BUCKET_TTL_MS = 5 * 60 * 1000;
const gpsRateMemory = new Map(); // key: tripId:userId -> lastTs
const gpsTripLast = new Map(); // key: tripId -> {ts,lat,lng}

function cleanupGpsMemory(now = Date.now()) {
  if (gpsRateMemory.size > 5000) {
    for (const [k, ts] of gpsRateMemory) {
      if (now - ts > GPS_BUCKET_TTL_MS) gpsRateMemory.delete(k);
    }
  }
  if (gpsTripLast.size > 5000) {
    for (const [k, v] of gpsTripLast) {
      if (now - (v?.ts || 0) > GPS_BUCKET_TTL_MS) gpsTripLast.delete(k);
    }
  }
}

const distanceMeters = (lat1, lon1, lat2, lon2) => haversineKm(lat1, lon1, lat2, lon2) * 1000;

async function releaseActiveTrip(trip, transaction) {
  await EmergencyTrip.update(
    { status: "PATIENT_ADMITTED" },
    { where: { id: trip.id }, transaction }
  );

  if (trip.patient_id) {
    await Patient.update(
      {
        // Mark as arrived; full admission is captured via hospital admission flow
        discharge_status: "HOSPITAL_REACHED",
        hospital_id: trip.hospital_id,
        ambulance_id: trip.ambulance_id,
        registered_by_staff_id: trip.staff_id,
      },
      { where: { id: trip.patient_id }, transaction }
    );
  }

  if (trip.ambulance_id) {
    await Ambulance.update(
      { status: normalizeAmbulanceStatus("AVAILABLE") },
      { where: { id: trip.ambulance_id }, transaction }
    );
  }

  if (trip.driver_id) {
    await Driver.update(
      { status: normalizeDriverStatus("AVAILABLE") },
      { where: { id: trip.driver_id }, transaction }
    );
  }
}

/* ---------------------------------- CONTROLLERS ---------------------------------- */

// ✅ POST /api/trips
async function createTrip(req, res, next) {
  try {
    const staffId = req.user?.id;
    if (!staffId) throw new ApiError(401, "Unauthorized");
    if (!isAmbulanceStaff(req.user)) throw new ApiError(403, "Only ambulance staff can create trips");

    let {
      emergencyLevel, // "RED" | "GREEN"
      ambulanceId,
      driverId,
      selectedHospitalId, // DB hospital id (GREEN) OR (wrongly) placeId
      selectedHospital, // {placeId,name,address,lat,lng,rating,userRatingCount,source,address}
      patient,
      relativePhone,
      currentLocation, // {lat,lng}
    } = req.body;

    if (!["RED", "GREEN"].includes(emergencyLevel))
      throw new ApiError(400, "Invalid emergencyLevel");
    if (!ambulanceId || !driverId)
      throw new ApiError(400, "ambulanceId and driverId required");
    if (!patient?.name) throw new ApiError(400, "patient.name required");
    if (!relativePhone) throw new ApiError(400, "relativePhone required");
    const { lat: currentLat, lng: currentLng } = assertLatLng(
      currentLocation?.lat,
      currentLocation?.lng,
      { fieldHint: "currentLocation.lat/lng" }
    );

    // ✅ SAFETY: if client mistakenly sends placeId in selectedHospitalId
    if (selectedHospitalId && !isUUID(String(selectedHospitalId))) {
      selectedHospital = selectedHospital || {};
      selectedHospital.placeId =
        selectedHospital.placeId || String(selectedHospitalId);
      selectedHospitalId = null;
    }

    let hospital = null;

    // ---------------- GREEN: user selects hospital ----------------
    if (emergencyLevel === "GREEN") {
      if (selectedHospitalId) {
        hospital = await Hospital.findByPk(selectedHospitalId);
        if (!hospital)
          throw new ApiError(404, "Selected hospital not found (DB id)");
      } else if (
        selectedHospital?.placeId ||
        (selectedHospital?.name &&
          selectedHospital?.lat != null &&
          selectedHospital?.lng != null)
      ) {
        hospital = await upsertExternalHospital(selectedHospital);
        if (!hospital) throw new ApiError(400, "selectedHospital invalid");
      } else {
        throw new ApiError(
          400,
          "selectedHospitalId or selectedHospital(placeId/lat/lng) required for GREEN"
        );
      }
    }

    // ---------------- RED: auto-select best nearby ----------------
    if (emergencyLevel === "RED") {
      const lat = Number(currentLocation.lat);
      const lng = Number(currentLocation.lng);

      const places = await placesNearby({ lat, lng, radiusM: 15000 });

      const candidates = (places || [])
        .filter((x) => x.lat != null && x.lng != null)
        .map((x) => {
          const distanceKm = haversineKm(lat, lng, Number(x.lat), Number(x.lng));
          const recommendedScore = scoreHospitalCandidate({
            distanceKm,
            rating: x.rating,
            userRatingCount: x.userRatingCount,
            name: x.name,
          });
          return { ...x, distanceKm, recommendedScore };
        })
        .sort(
          (a, b) =>
            a.recommendedScore - b.recommendedScore ||
            a.distanceKm - b.distanceKm
        );

      const best = candidates[0];
      if (!best) throw new ApiError(404, "No hospitals found nearby");

      if (best.id) hospital = await Hospital.findByPk(best.id);
      else hospital = await upsertExternalHospital(best);

      if (!hospital) throw new ApiError(404, "Unable to select hospital");
    }

    if (!hospital?.id) throw new ApiError(500, "Hospital resolution failed");

    const busyAmbStatuses = new Set(["ON DUTY", "MAINTENANCE", "OUT OF SERVICE"]);
    const busyDriverStatuses = new Set(["ON DUTY", "ON BREAK", "OFF DUTY"]);

    const result = await sequelize.transaction(async (t) => {
      // Lock ambulance + driver rows to avoid double-booking under load
      const ambulance = await Ambulance.findByPk(ambulanceId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!ambulance) throw new ApiError(404, "Ambulance not found");
      if (ambulance.is_active === false) throw new ApiError(409, "Ambulance is inactive");
      const ambStatus = String(ambulance.status || "").toUpperCase();
      if (busyAmbStatuses.has(ambStatus)) {
        throw new ApiError(409, "Ambulance is not available");
      }

      const driver = await Driver.findByPk(driverId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!driver) throw new ApiError(404, "Driver not found");
      if (driver.is_active === false) throw new ApiError(409, "Driver is inactive");
      const driverStatus = String(driver.status || "").toUpperCase();
      if (busyDriverStatuses.has(driverStatus)) {
        throw new ApiError(409, "Driver is not available");
      }
      // Allow remapping available driver to the selected ambulance when no active trips
      if (!driver.ambulance_id || String(driver.ambulance_id) !== String(ambulanceId)) {
        await Driver.update(
          { ambulance_id: ambulanceId },
          { where: { id: driverId }, transaction: t }
        );
      }

      // Existing active assignments?
      const activeAmbTrip = await EmergencyTrip.findOne({
        where: { ambulance_id: ambulanceId, status: { [Op.in]: ACTIVE_TRIP_STATUS } },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (activeAmbTrip) {
        if (!sameId(activeAmbTrip.staff_id, staffId)) {
          throw new ApiError(409, "Ambulance already has an active trip");
        }
        // Auto-complete previous trip for same staff to free resources
        await releaseActiveTrip(activeAmbTrip, t);
      }

      const activeDriverTrip = await EmergencyTrip.findOne({
        where: { driver_id: driverId, status: { [Op.in]: ACTIVE_TRIP_STATUS } },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (activeDriverTrip && activeDriverTrip.id !== activeAmbTrip?.id) {
        if (!sameId(activeDriverTrip.staff_id, staffId)) {
          throw new ApiError(409, "Driver already has an active trip");
        }
        await releaseActiveTrip(activeDriverTrip, t);
      }

      // ✅ Create Patient
      const p = await Patient.create(
        {
          name: patient.name,
          phone: patient.phone || null,
          age: patient.age || null,
          gender: patient.gender || null,
          notes: patient.notes || null, // ⚠ if your model expects `symptoms`, handle it there
          relative_phone: relativePhone,
          ambulance_id: ambulanceId,
          hospital_id: hospital.id,
          registered_by_staff_id: staffId,
        },
        { transaction: t }
      );

      // ✅ Create trip
      const trip = await EmergencyTrip.create(
        {
          ambulance_id: ambulanceId,
          driver_id: driverId,
          patient_id: p.id,
          hospital_id: hospital.id,
          staff_id: staffId,
          emergency_level: emergencyLevel,
          status: "PATIENT_ONBOARD",
        },
        { transaction: t }
      );

      // Save first GPS
      await GPSLog.create(
        {
          trip_id: trip.id,
          latitude: currentLat,
          longitude: currentLng,
        },
        { transaction: t }
      );

      // ✅ Update resources to On Duty
      await Ambulance.update(
        { status: normalizeAmbulanceStatus("ON_DUTY") },
        { where: { id: ambulanceId }, transaction: t }
      );
      await Driver.update(
        { status: normalizeDriverStatus("ON_DUTY") },
        { where: { id: driverId }, transaction: t }
      );

      // ✅ Relative user auto-create (SECURE)
      const relativeUser =
        (await User.findOne({ where: { phone: relativePhone }, transaction: t, lock: t.LOCK.UPDATE })) ||
        (await User.create(
          {
            name: "Relative",
            phone: relativePhone,
            role: "RELATIVE",
            // DO NOT use default password
            password_hash: crypto.randomBytes(32).toString("hex"),
          },
          { transaction: t }
        ));

      // Create relative profile row
      if (Relative && relativeUser.role === "RELATIVE") {
        const existingProfile = await Relative.findOne({
          where: { user_id: relativeUser.id },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (!existingProfile) {
          await Relative.create(
            {
              user_id: relativeUser.id,
              relative_name: relativeUser.name,
              relative_mobile_no: relativePhone,
              patient_mobile_no: p?.phone || patient?.phone || null,
              patient_name: p?.name || patient?.name || null,
              email: relativeUser.email || null,
              is_active: relativeUser.is_active,
              address: null,
              relation_type: null,
            },
            {
              transaction: t,
              fields: [
                "user_id",
                "relative_name",
                "relative_mobile_no",
                "patient_mobile_no",
                "patient_name",
                "email",
                "is_active",
                "address",
                "relation_type",
              ],
            }
          );
        }
      }

      return { trip, patient: p, relativeUser };
    });

    const { trip, patient: p, relativeUser } = result;

    // ✅ Notify hospital + realtime
    try {
      const io = getIO(req);

      // always emit to hospital room (registered or not)
      if (io && trip.hospital_id) {
        io.to(`hospital:${trip.hospital_id}`).emit("trip:new", {
          tripId: trip.id,
          emergencyLevel,
          patient: { id: p.id, name: p.name },
          ambulanceId,
          driverId,
        });
      }

      // If hospital is not registered, also send SMS/Whatsapp/Call if phone exists
      if (!hospital.is_registered) {
        const trackingUrl = makeTrackingUrl(trip.id);
        const msg = `Emergency alert from Bellor. Emergency: ${emergencyLevel}. Track: ${trackingUrl}`;

        if (hospital.phone) {
          await sendSms(hospital.phone, msg);
          await sendWhatsapp(hospital.phone, msg);
          const twiml = `<Response><Say voice="alice">Emergency alert from Bellor. An ambulance is arriving shortly. Please prepare for arrival.</Say></Response>`;
          await voiceCall(hospital.phone, twiml);
        }
      }
    } catch (err) {
      console.error("Notification send error:", err.message);
    }

    // ✅ Notify relative with live tracking
    try {
      const trackingUrl = makeTrackingUrl(trip.id);
      const msg = buildRelativeMessage({
        patientName: p?.name,
        emergencyLevel,
        hospitalName: hospital?.name,
        trackingUrl,
      });

      if (relativePhone) {
        await sendSms(relativePhone, msg);
        await sendWhatsapp(relativePhone, msg);
      }
    } catch (err) {
      console.error("Relative notification error:", err.message);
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
          address: hospital.address || null,
        },
      },
      // ✅ NEVER send password in API response
      relativePhone: relativeUser.phone,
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
    if (!ALLOWED_TRIP_STATUS.has(status))
      throw new ApiError(400, `Invalid status: ${raw}`);

    const trip = await EmergencyTrip.findByPk(id);
    if (!trip) throw new ApiError(404, "Trip not found");

    const actor = assertTripActor(trip, req.user, {
      allowHospital: true,
      action: "update status",
    });

    if (actor === "HOSPITAL" && !HOSPITAL_STATUS_WRITE.has(status)) {
      throw new ApiError(
        403,
        "Hospital users can only mark trip as REACHED_HOSPITAL or PATIENT_ADMITTED"
      );
    }

    // Prevent status regression (e.g., ADMITTED -> REACHED_HOSPITAL)
    const currentOrder = STATUS_ORDER[normalizeTripStatus(trip.status)] || 0;
    const nextOrder = STATUS_ORDER[status] || 0;
    if (nextOrder < currentOrder) {
      throw new ApiError(409, "Cannot move trip status backwards");
    }

    trip.status = status;
    await trip.save();

    // ✅ reached hospital => capture arrival against patient record
    if (status === "REACHED_HOSPITAL" && trip.patient_id) {
      await Patient.update(
        {
          discharge_status: "HOSPITAL_REACHED",
          hospital_id: trip.hospital_id,
          ambulance_id: trip.ambulance_id,
          registered_by_staff_id: trip.staff_id,
        },
        { where: { id: trip.patient_id } }
      );
    }

    // ✅ patient admitted => patient table update
    if (status === "PATIENT_ADMITTED" && trip.patient_id) {
      await Patient.update(
        {
          // Default to arrived; hospital admission flow will set ADMITTED
          discharge_status: "HOSPITAL_REACHED",
          hospital_id: trip.hospital_id,
          ambulance_id: trip.ambulance_id,
          registered_by_staff_id: trip.staff_id,
        },
        { where: { id: trip.patient_id } }
      );
    }

    // ✅ patient admitted => mark resources AVAILABLE too
    if (status === "PATIENT_ADMITTED") {
      if (trip.ambulance_id) {
        await Ambulance.update(
          { status: normalizeAmbulanceStatus("AVAILABLE") },
          { where: { id: trip.ambulance_id } }
        );
      }
      if (trip.driver_id) {
        await Driver.update(
          { status: normalizeDriverStatus("AVAILABLE") },
          { where: { id: trip.driver_id } }
        );
      }
    }

    // ✅ realtime emit (NO GLOBAL EMIT)
    const io = getIO(req);
    if (io) {
      const payload = {
        tripId: trip.id,
        status: trip.status,
        hospital_id: trip.hospital_id,
      };
      io.to(`hospital:${trip.hospital_id}`).emit("trip:updated", payload);
      io.to(`trip:${trip.id}`).emit("trip:updated", payload);
    }

    return res.json({ success: true, trip });
  } catch (e) {
    next(e);
  }
}

async function getTripById(req, res, next) {
  try {
    const { id } = req.params;

    const trip = await EmergencyTrip.findByPk(id, {
      include: [
        { model: Hospital, as: "hospital" },
        { model: Patient, as: "patient" },
        { model: Ambulance, as: "ambulance" },
        { model: Driver, as: "driver" },
      ],
    });

    if (!trip)
      return res
        .status(404)
        .json({ success: false, message: "Trip not found" });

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

    const actor = assertTripActor(trip, req.user, {
      allowHospital: true,
      action: "complete this trip",
    });

    if (actor === "HOSPITAL") {
      const currentStatus = normalizeTripStatus(trip.status);
      if (!HOSPITAL_STATUS_WRITE.has(currentStatus)) {
        throw new ApiError(
          403,
          "Hospital users can complete only trips that have reached your hospital"
        );
      }
    }

    trip.status = "PATIENT_ADMITTED";
    await trip.save();

    // ✅ Update patient table
    if (trip.patient_id) {
      await Patient.update(
        {
          // Trip completion marks arrival; admission handled separately
          discharge_status: "HOSPITAL_REACHED",
          hospital_id: trip.hospital_id,
          ambulance_id: trip.ambulance_id,
          registered_by_staff_id: trip.staff_id,
        },
        { where: { id: trip.patient_id } }
      );
    }

    // ✅ Mark resources available (FIXED)
    if (trip.ambulance_id) {
      await Ambulance.update(
        { status: normalizeAmbulanceStatus("AVAILABLE") },
        { where: { id: trip.ambulance_id } }
      );
    }

    if (trip.driver_id) {
      await Driver.update(
        { status: normalizeDriverStatus("AVAILABLE") },
        { where: { id: trip.driver_id } }
      );
    }

    // ✅ realtime emit (NO GLOBAL EMIT)
    const io = req.app.get("io");
    if (io) {
      io.to(`trip:${trip.id}`).emit("trip:completed", { tripId: trip.id });
      io.to(`hospital:${trip.hospital_id}`).emit("trip:completed", { tripId: trip.id });
      io.to(`trip:${trip.id}`).emit("trip:updated", {
        tripId: trip.id,
        status: "PATIENT_ADMITTED",
      });
      io.to(`hospital:${trip.hospital_id}`).emit("trip:updated", {
        tripId: trip.id,
        status: "PATIENT_ADMITTED",
      });
    }

    return res.json({
      success: true,
      message: "Trip completed",
      tripId: trip.id,
    });
  } catch (e) {
    next(e);
  }
}

async function pushGps(req, res, next) {
  try {
    const { id } = req.params;
    const { lat, lng, speed } = req.body || {};
    const { lat: latNum, lng: lngNum } = assertLatLng(lat, lng, { fieldHint: "lat,lng" });

    // Optional speed validation (not persisted yet)
    if (speed != null) {
      const s = Number(speed);
      if (!Number.isFinite(s) || s < 0 || s > 300) {
        throw new ApiError(400, "speed must be between 0-300 km/h if provided");
      }
    }

    const trip = await EmergencyTrip.findByPk(id, {
      attributes: ["id", "staff_id", "hospital_id"],
    });
    if (!trip) throw new ApiError(404, "Trip not found");

    assertTripActor(trip, req.user, { action: "push GPS updates" });

    const now = Date.now();
    const bucketKey = `${trip.id}:${req.user?.id || "anon"}`;
    const lastHit = gpsRateMemory.get(bucketKey);
    if (lastHit && now - lastHit < GPS_MIN_INTERVAL_MS) {
      throw new ApiError(429, "Too many GPS updates. Limit 1/sec per user per trip.");
    }
    gpsRateMemory.set(bucketKey, now);

    const last = gpsTripLast.get(trip.id);
    if (last && now - last.ts < GPS_DUP_WINDOW_MS) {
      const deltaM = distanceMeters(latNum, lngNum, last.lat, last.lng);
      if (deltaM < GPS_DUP_DISTANCE_M) {
        // silently accept but avoid DB flood
        gpsTripLast.set(trip.id, { ts: now, lat: latNum, lng: lngNum });
        cleanupGpsMemory(now);
        return res.json({ success: true, skipped: "duplicate" });
      }
    }
    gpsTripLast.set(trip.id, { ts: now, lat: latNum, lng: lngNum });

    await GPSLog.create({
      trip_id: id,
      latitude: latNum,
      longitude: lngNum,
    });

    const io = getIO(req);
    if (io) {
      const payload = {
        tripId: id,
        lat: latNum,
        lng: lngNum,
        ts: new Date().toISOString(),
      };

      io.to(`trip:${id}`).emit("trip:location", payload);

      // Optional: hospital room too (keeps hospital dashboard live even without joining trip room)
      if (trip?.hospital_id) {
        io.to(`hospital:${trip.hospital_id}`).emit("trip:location", payload);
      }
    }

    cleanupGpsMemory();
    res.json({ success: true });
  } catch (e) {
    next(e);
  }
}

// ✅ GET /api/trips/:id/share-payload
async function getSharePayload(req, res, next) {
  function levelLabel(level) {
    const v = String(level || "").toUpperCase();
    if (v === "RED") return "Critical";
    if (v === "GREEN") return "Normal";
    return level || "-";
  }

  function safe(v) {
    if (v == null) return "-";
    const s = String(v).trim();
    return s.length ? s : "-";
  }

  try {
    const { id } = req.params;

    const trip = await EmergencyTrip.findByPk(id, {
      include: [
        { model: Hospital, as: "hospital", required: false },
        { model: Patient, as: "patient", required: false },
        { model: Ambulance, as: "ambulance", required: false },
        { model: Driver, as: "driver", required: false },
        { model: User, as: "staff", required: false },
      ],
    });

    if (!trip) throw new ApiError(404, "Trip not found");

    const hospital = trip.hospital || null;
    const patient = trip.patient || null;
    const ambulance = trip.ambulance || null;
    const driver = trip.driver || null;
    const staff = trip.staff || null;

    const levelText = levelLabel(trip.emergency_level);

    const hospitalName = safe(hospital?.name);
    const hospitalPhone = safe(hospital?.phone);
    const hospitalAddress = safe(hospital?.address);

    const patientName = safe(patient?.name);
    const relativePhone = safe(patient?.relative_phone);

    const ambulanceNo = safe(ambulance?.vehicle_number || ambulance?.vehicle_no);

    const driverName = safe(driver?.name);
    const driverPhone = safe(driver?.phone);

    const staffName = safe(staff?.name);
    const staffPhone = safe(staff?.phone);

    const hLat = Number(hospital?.latitude ?? hospital?.lat);
    const hLng = Number(hospital?.longitude ?? hospital?.lng);
    const hasCoords = Number.isFinite(hLat) && Number.isFinite(hLng);

    const googleNavUrl = hasCoords
      ? `https://www.google.com/maps/dir/?api=1&destination=${hLat},${hLng}&travelmode=driving`
      : null;

    const trackingUrl = makeTrackingUrl(trip.id);

    const msg = `🚑 *Bellor Emergency Update*

━━━━━━━━━━━━━━━━━━

⚠️ *Emergency Level:* ${levelText}

*Patient Details*
👤 Name: ${patientName}
📞 Relative Contact: ${relativePhone}

*Hospital Details*
🏥 ${hospitalName}
📍 Address: ${hospitalAddress}
☎️ Hospital Phone: ${hospitalPhone}

*Ambulance Team*
🚑 Vehicle No: ${ambulanceNo}
👨‍✈️ Driver: ${driverName} (${driverPhone})
👩‍⚕️ Medical Staff: ${staffName} (${staffPhone})

━━━━━━━━━━━━━━━━━━

📡 *Track Live Ambulance Location*
${trackingUrl}

${googleNavUrl ? `🧭 *Open in Google Maps*\n${googleNavUrl}\n\n` : ""}━━━━━━━━━━━━━━━━━━

✅ Please keep this message for coordination and updates.`;

    return res.json({
      success: true,
      message: msg,
      hospitalPhone: hospital?.phone || null,
    });
  } catch (e) {
    next(e);
  }
}

module.exports = {
  createTrip,
  pushGps,
  updateTripStatus,
  completeTrip,
  getTripById,
  getSharePayload,
};
