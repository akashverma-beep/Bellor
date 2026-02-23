const { Op } = require("sequelize");
const { ApiError } = require("../utils/ApiError");
const {
  EmergencyTrip,
  Ambulance,
  Patient,
  GPSLog,
  Driver,
  Hospital,
  User,
  DoctorProfile,
  HospitalStaff,
} = require("../models");

const {
  nearbyHospitals: placesNearby,
  searchHospitals: placesSearch,
} = require("../services/places.service");
const { scoreHospitalCandidate, rankHospitals } = require("../utils/hospitalRanking");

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

function mapTripItem(t, hospital) {
  const last = t.gps_logs?.[0] || null;
  const lastGps = last
    ? { lat: Number(last.latitude), lng: Number(last.longitude), updatedAt: last.createdAt }
    : null;

  const severity = t.emergency_level === "RED" ? "CRITICAL" : "NORMAL";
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
    const avgSpeedKmh = 35;
    etaSec = Math.round((distanceKm / avgSpeedKmh) * 3600);
  }

  return {
    id: t.id,
    patientId: t.patient?.id || null,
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
}

async function fetchTripsByStatus(hospitalId, statuses, patientWhere = null) {
  return EmergencyTrip.findAll({
    where: {
      hospital_id: hospitalId,
      status: Array.isArray(statuses) ? { [Op.in]: statuses } : statuses,
    },
    include: [
      { model: Ambulance, as: "ambulance", attributes: ["vehicle_number", "type"] },
      { model: Driver, as: "driver", attributes: ["name", "phone"] },
      {
        model: Patient,
        as: "patient",
        attributes: ["id", "name", "discharge_status"],
        required: Boolean(patientWhere),
        where: patientWhere || undefined,
      },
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
    limit: 200,
  });
}

async function incoming(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const hospital = await Hospital.findByPk(req.user.hospital_id, {
      attributes: ["id", "name", "latitude", "longitude"],
    });

    const trips = await fetchTripsByStatus(req.user.hospital_id, [
      "PATIENT_ONBOARD",
      "ON_WAY",
      "ON_THE_WAY",
      "REACHED_HOSPITAL",
    ]);

    const items = trips.map((t) => mapTripItem(t, hospital));
    return res.json({ success: true, items });
  } catch (e) {
    next(e);
  }
}

async function arrived(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const hospital = await Hospital.findByPk(req.user.hospital_id, {
      attributes: ["id", "name", "latitude", "longitude"],
    });

    const [reachedTrips, admittedReachedTrips] = await Promise.all([
      fetchTripsByStatus(req.user.hospital_id, ["REACHED_HOSPITAL"]),
      fetchTripsByStatus(
        req.user.hospital_id,
        ["PATIENT_ADMITTED"],
        { discharge_status: "HOSPITAL_REACHED" }
      ),
    ]);

    // merge without duplicates (a trip might move between statuses)
    const seen = new Set();
    const merged = [...reachedTrips, ...admittedReachedTrips].filter((t) => {
      if (seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    });

    const items = merged.map((t) => mapTripItem(t, hospital));
    return res.json({ success: true, items });
  } catch (e) {
    next(e);
  }
}


async function admitted(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const hospital = await Hospital.findByPk(req.user.hospital_id, {
      attributes: ["id", "name", "latitude", "longitude"],
    });

    const trips = await fetchTripsByStatus(
      req.user.hospital_id,
      "PATIENT_ADMITTED",
      { discharge_status: "ADMITTED" }
    );

    const items = trips.map((t) => mapTripItem(t, hospital));
    return res.json({ success: true, items });
  } catch (e) {
    next(e);
  }
}

async function discharged(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const hospital = await Hospital.findByPk(req.user.hospital_id, {
      attributes: ["id", "name", "latitude", "longitude"],
    });

    const trips = await fetchTripsByStatus(
      req.user.hospital_id,
      "PATIENT_ADMITTED",
      { discharge_status: "DISCHARGED" }
    );

    const items = trips.map((t) => mapTripItem(t, hospital));
    return res.json({ success: true, items });
  } catch (e) {
    next(e);
  }
}

async function dischargePatient(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const { patientId } = req.params;
    if (!patientId) throw new ApiError(400, "patientId is required");

    const patient = await Patient.findByPk(patientId);
    if (!patient) throw new ApiError(404, "Patient not found");

    // ✅ ensure same hospital
    if (patient.hospital_id && String(patient.hospital_id) !== String(req.user.hospital_id)) {
      throw new ApiError(403, "Patient is not in your hospital");
    }

    // ✅ do update in DB (force update)
    const [affected] = await Patient.update(
      { discharge_status: "DISCHARGED" },
      { where: { id: patientId } }
    );

    const fresh = await Patient.findByPk(patientId, {
      attributes: ["id", "discharge_status", "hospital_id"],
    });

    return res.json({
      success: true,
      affected,
      patient: fresh,
    });
  } catch (e) {
    next(e);
  }
}


async function nearbyHospitalsDB(req, res, next) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusKm = Number(req.query.radiusKm || 10);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new ApiError(400, "lat,lng required");
    }

    const hospitals = await Hospital.findAll({
      attributes: [
        "id",
        "name",
        "phone",
        "latitude",
        "longitude",
        "is_registered",
        "source",
        "google_place_id",
        "rating",
        "user_rating_count",
      ],
      limit: 500,
    });

    const items = hospitals
      .filter((h) => h.latitude != null && h.longitude != null)
      .map((h) => {
        const d = haversineKm(lat, lng, Number(h.latitude), Number(h.longitude));
        return { ...h.toJSON(), distanceKm: d };
      })
      .filter((x) => x.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 50);

    return res.json({ success: true, items });
  } catch (e) {
    next(e);
  }
}

async function placesNearbyController(req, res, next) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusM = Number(req.query.radiusM || 15000);
    const emergencyLevel = String(req.query.emergencyLevel || "GREEN").trim().toUpperCase();

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new ApiError(400, "lat,lng required");
    }

    const items = await placesNearby({ lat, lng, radiusM, emergencyLevel });

    const avgSpeedKmh = emergencyLevel === "RED" ? 42 : 32;

    // dedupe by placeId (or id)
    const seen = new Set();
    const scored = (items || [])
      .filter((p) => p.lat != null && p.lng != null)
      .filter((p) => {
        const key = String(p.placeId || p.id || `${p.name}_${p.lat}_${p.lng}`);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((p) => {
        const distanceKm = haversineKm(lat, lng, Number(p.lat), Number(p.lng));
        const etaSec = Math.round((distanceKm / avgSpeedKmh) * 3600);

        return {
          ...p,
          distanceKm,
          etaSec,
          recommendedScore: scoreHospitalCandidate({
            distanceKm,
            etaSec,
            rating: p.rating,
            userRatingCount: p.userRatingCount,
            name: p.name,
            openNow: p.openNow,
            businessStatus: p.businessStatus,
            emergencyLevel,
          }),
        };
      });

    // rank first, THEN slice top
    const rankedAll = rankHospitals(scored);
    const ranked = rankedAll.slice(0, 80).map((p, idx) => ({
      ...p,
      recommended: idx === 0,
    }));

    return res.json({ success: true, items: ranked });
  } catch (e) {
    next(e);
  }
}

async function placesSearchController(req, res, next) {
  try {
    const q = String(req.query.q || "").trim();
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (!q) throw new ApiError(400, "q required");
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new ApiError(400, "lat,lng required");
    }

    const items = await placesSearch({ q, lat, lng });

    const withDistance = (items || [])
      .filter((p) => p.lat != null && p.lng != null)
      .map((p) => ({
        ...p,
        distanceKm: haversineKm(lat, lng, Number(p.lat), Number(p.lng)),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return res.json({ success: true, items: withDistance });
  } catch (e) {
    next(e);
  }
}

async function createDoctor(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const {
      doctorId,
      name,
      mobile,
      email,
      password,
      specialization,
      qualification,
      experience_years,
      experience,
      license_number,
      department,
      address,
      availability,
      consultationFee,
    } = req.body || {};

    if (!doctorId || !name || !mobile) {
      throw new ApiError(400, "doctorId, name and mobile are required");
    }

    const phone = String(mobile).trim();
    if (!/^\d{10}$/.test(phone)) {
      throw new ApiError(400, "Mobile number must be exactly 10 digits");
    }

    const exists = await User.findOne({ where: { phone } });
    if (exists) throw new ApiError(409, "Phone already registered");

    const tempPassword = String(password || doctorId).trim();
    if (!tempPassword) {
      throw new ApiError(400, "Could not derive a password for the doctor");
    }

    if (!DoctorProfile) throw new ApiError(500, "DoctorProfile model not configured");

    const sequelize = User.sequelize;

    const { user, doctorProfile } = await sequelize.transaction(async (t) => {
      const createdUser = await User.create(
        {
          name: String(name).trim(),
          phone,
          email: email ? String(email).trim() : null,
          role: "DOCTOR",
          hospital_id: req.user.hospital_id,
          password_hash: tempPassword,
        },
        { transaction: t }
      );

      const createdProfile = await DoctorProfile.create(
        {
          user_id: createdUser.id,
          hospital_id: req.user.hospital_id,
          doctor_code: doctorId || null,
          doctor_name: createdUser.name,
          doctor_mobile_no: createdUser.phone,
          email: createdUser.email,
          is_active: createdUser.is_active,
          department: department || null,
          address: address || null,
          availability_days: availability?.days || null,
          availability_from: availability?.from || null,
          availability_to: availability?.to || null,
          consultation_fee:
            consultationFee === "" || consultationFee == null ? null : Number(consultationFee),
          specialization: specialization || null,
          qualification: qualification || null,
          experience_years:
            (() => {
              const val = experience_years ?? experience;
              return val === "" || val == null ? null : Number(val);
            })(),
          license_number: license_number || doctorId || null,
        },
        {
          transaction: t,
          fields: [
            "user_id",
            "hospital_id",
            "doctor_code",
            "doctor_name",
            "doctor_mobile_no",
            "email",
            "is_active",
            "department",
            "address",
            "availability_days",
            "availability_from",
            "availability_to",
            "consultation_fee",
            "specialization",
            "qualification",
            "experience_years",
            "license_number",
          ],
        }
      );

      return { user: createdUser, doctorProfile: createdProfile };
    });

    res.status(201).json({
      success: true,
      doctor: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        doctor_profile: {
          id: doctorProfile.id,
          hospital_id: doctorProfile.hospital_id,
          doctor_code: doctorProfile.doctor_code,
          specialization: doctorProfile.specialization,
          qualification: doctorProfile.qualification,
          experience_years: doctorProfile.experience_years,
          license_number: doctorProfile.license_number,
          department: doctorProfile.department,
          address: doctorProfile.address,
          availability_days: doctorProfile.availability_days,
          availability_from: doctorProfile.availability_from,
          availability_to: doctorProfile.availability_to,
          consultation_fee: doctorProfile.consultation_fee,
        },
      },
      tempPassword,
    });
  } catch (e) {
    next(e);
  }
}

async function createHospitalStaff(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const { name, mobile, email, password, designation, department, shift_type } = req.body || {};

    if (!name || !mobile) {
      throw new ApiError(400, "name and mobile are required");
    }

    const phone = String(mobile).trim();
    if (!/^\d{10}$/.test(phone)) {
      throw new ApiError(400, "Mobile number must be exactly 10 digits");
    }

    const exists = await User.findOne({ where: { phone } });
    if (exists) throw new ApiError(409, "Phone already registered");

    const tempPassword = String(password || mobile).trim();
    if (!tempPassword) {
      throw new ApiError(400, "Could not derive a password for the staff");
    }

    if (!HospitalStaff) throw new ApiError(500, "HospitalStaff model not configured");

    const sequelize = User.sequelize;

    const { user, staffProfile } = await sequelize.transaction(async (t) => {
      const createdUser = await User.create(
        {
          name: String(name).trim(),
          phone,
          email: email ? String(email).trim() : null,
          role: "HOSPITAL_STAFF",
          hospital_id: req.user.hospital_id,
          password_hash: tempPassword,
        },
        { transaction: t }
      );

      const createdProfile = await HospitalStaff.create(
        {
          user_id: createdUser.id,
          hospital_id: req.user.hospital_id,
          name: createdUser.name,
          phone: createdUser.phone,
          email: createdUser.email,
          is_active: createdUser.is_active,
          designation: designation || null,
          department: department || null,
          shift_type: shift_type || null,
        },
        { transaction: t }
      );

      return { user: createdUser, staffProfile: createdProfile };
    });

    res.status(201).json({
      success: true,
      staff: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        staff_profile: {
          id: staffProfile.id,
          hospital_id: staffProfile.hospital_id,
          designation: staffProfile.designation,
          department: staffProfile.department,
          shift_type: staffProfile.shift_type,
        },
      },
      tempPassword,
    });
  } catch (e) {
    next(e);
  }
}

async function saveAdmission(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const { tripId } = req.params;
    if (!tripId) throw new ApiError(400, "tripId is required");

    const trip = await EmergencyTrip.findByPk(tripId);
    if (!trip) throw new ApiError(404, "Trip not found");
    if (trip.hospital_id !== req.user.hospital_id) {
      throw new ApiError(403, "Trip is not in your hospital");
    }

    const {
      name,
      relative_phone,
      age,
      gender,
      symptoms,
      diagnosis,
      treatment_summary,
      discharge_status,
      id_card_type,
      id_card_number,
    } = req.body || {};

    if (!name || !String(name).trim()) throw new ApiError(400, "Patient name is required");
    if (!relative_phone || !String(relative_phone).trim()) {
      throw new ApiError(400, "Relative phone is required");
    }

    const cardType = id_card_type ? String(id_card_type).trim().toUpperCase() : null;
    const cardNumber = id_card_number ? String(id_card_number).trim() : null;
    if ((cardType && !cardNumber) || (!cardType && cardNumber)) {
      throw new ApiError(400, "Both id_card_type and id_card_number are required together");
    }

    const patient = await Patient.findByPk(trip.patient_id);
    if (!patient) throw new ApiError(404, "Patient not found");

    await patient.update({
      name: String(name).trim(),
      relative_phone: String(relative_phone).trim(),
      age: age === "" || age == null ? null : Number(age),
      gender: gender || null,
      symptoms: symptoms || null,
      diagnosis: diagnosis || null,
      treatment_summary: treatment_summary || null,
      discharge_status: discharge_status || "ADMITTED",
      id_card_type: cardType,
      id_card_number: cardNumber,
      hospital_id: req.user.hospital_id,
      ambulance_id: trip.ambulance_id || patient.ambulance_id || null,
      registered_by_staff_id: trip.staff_id || req.user.id,
    });

    if (String(trip.status || "").toUpperCase() !== "PATIENT_ADMITTED") {
      trip.status = "PATIENT_ADMITTED";
      await trip.save();
    }

    res.json({
      success: true,
      patient: {
        id: patient.id,
        name: patient.name,
        relative_phone: patient.relative_phone,
        id_card_type: patient.id_card_type,
        id_card_number: patient.id_card_number,
        discharge_status: patient.discharge_status,
      },
      trip: { id: trip.id, status: trip.status },
    });
  } catch (e) {
    if (e?.name === "SequelizeUniqueConstraintError") {
      return next(new ApiError(409, "This ID card is already registered for another patient"));
    }
    next(e);
  }
}

async function listAdmissionDoctors(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const { tripId } = req.params;
    if (!tripId) throw new ApiError(400, "tripId is required");

    const trip = await EmergencyTrip.findByPk(tripId);
    if (!trip) throw new ApiError(404, "Trip not found");
    if (trip.hospital_id !== req.user.hospital_id) {
      throw new ApiError(403, "Trip is not in your hospital");
    }

    const patient = await Patient.findByPk(trip.patient_id, { attributes: ["id", "doctor_id"] });
    if (!patient) throw new ApiError(404, "Patient not found");

    const doctors = await User.findAll({
      where: { role: "DOCTOR", hospital_id: req.user.hospital_id },
      attributes: ["id", "name", "phone", "email"],
      order: [["name", "ASC"]],
      limit: 500,
    });

    res.json({
      success: true,
      doctors: doctors.map((d) => ({
        id: d.id,
        name: d.name || "Doctor",
        phone: d.phone || null,
        email: d.email || null,
      })),
      assignedDoctorId: patient.doctor_id || null,
    });
  } catch (e) {
    next(e);
  }
}

async function listHospitalDoctors(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const doctors = await User.findAll({
      where: { role: "DOCTOR", hospital_id: req.user.hospital_id },
      attributes: ["id", "name", "phone", "email", "createdAt"],
      include: [
        {
          model: DoctorProfile,
          as: "doctor_profile",
          required: false,
          attributes: [
            "doctor_code",
            "department",
            "specialization",
            "qualification",
            "experience_years",
            "availability_days",
            "availability_from",
            "availability_to",
          ],
        },
      ],
      order: [["name", "ASC"]],
      limit: 1000,
    });

    res.json({
      success: true,
      doctors: doctors.map((d) => ({
        id: d.id,
        name: d.name || "Doctor",
        phone: d.phone || null,
        email: d.email || null,
        createdAt: d.createdAt || null,
        doctor_code: d.doctor_profile?.doctor_code || null,
        department: d.doctor_profile?.department || null,
        specialization: d.doctor_profile?.specialization || null,
        qualification: d.doctor_profile?.qualification || null,
        experience_years: d.doctor_profile?.experience_years ?? null,
        availability_days: d.doctor_profile?.availability_days || null,
        availability_from: d.doctor_profile?.availability_from || null,
        availability_to: d.doctor_profile?.availability_to || null,
      })),
    });
  } catch (e) {
    next(e);
  }
}

async function updateHospitalDoctor(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const { doctorId } = req.params;
    if (!doctorId) throw new ApiError(400, "doctorId is required");

    const doctorUser = await User.findOne({
      where: { id: doctorId, role: "DOCTOR", hospital_id: req.user.hospital_id },
    });
    if (!doctorUser) throw new ApiError(404, "Doctor not found");

    const profile = await DoctorProfile.findOne({
      where: { user_id: doctorId, hospital_id: req.user.hospital_id },
    });
    if (!profile) throw new ApiError(404, "Doctor profile not found");

    const {
      name,
      mobile,
      email,
      department,
      specialization,
      qualification,
      experience_years,
      availability_days,
      availability_from,
      availability_to,
    } = req.body || {};

    if (!name || !String(name).trim()) throw new ApiError(400, "name is required");
    if (!mobile || !/^\d{10}$/.test(String(mobile).trim())) {
      throw new ApiError(400, "Mobile number must be exactly 10 digits");
    }
    if (email && !/^\S+@\S+\.\S+$/.test(String(email).trim())) {
      throw new ApiError(400, "Please enter a valid email address");
    }

    const phone = String(mobile).trim();
    const normalizedEmail = email ? String(email).trim() : null;
    const duplicatePhone = await User.findOne({
      where: { phone, id: { [Op.ne]: doctorUser.id } },
    });
    if (duplicatePhone) throw new ApiError(409, "Phone already registered");

    await User.update(
      {
        name: String(name).trim(),
        phone,
        email: normalizedEmail,
      },
      { where: { id: doctorUser.id } }
    );

    await DoctorProfile.update(
      {
        department: department ?? null,
        specialization: specialization ?? null,
        qualification: qualification ?? null,
        experience_years:
          experience_years === "" || experience_years == null ? null : Number(experience_years),
        availability_days: availability_days ?? null,
        availability_from: availability_from ?? null,
        availability_to: availability_to ?? null,
      },
      { where: { user_id: doctorUser.id } }
    );

    const updatedUser = await User.findByPk(doctorUser.id, {
      attributes: ["id", "name", "phone", "email"],
      include: [
        {
          model: DoctorProfile,
          as: "doctor_profile",
          required: false,
          attributes: [
            "doctor_code",
            "department",
            "specialization",
            "qualification",
            "experience_years",
            "availability_days",
            "availability_from",
            "availability_to",
          ],
        },
      ],
    });

    res.json({
      success: true,
      doctor: {
        id: updatedUser.id,
        name: updatedUser.name || "Doctor",
        phone: updatedUser.phone || null,
        email: updatedUser.email || null,
        doctor_code: updatedUser.doctor_profile?.doctor_code || null,
        department: updatedUser.doctor_profile?.department || null,
        specialization: updatedUser.doctor_profile?.specialization || null,
        qualification: updatedUser.doctor_profile?.qualification || null,
        experience_years: updatedUser.doctor_profile?.experience_years ?? null,
        availability_days: updatedUser.doctor_profile?.availability_days || null,
        availability_from: updatedUser.doctor_profile?.availability_from || null,
        availability_to: updatedUser.doctor_profile?.availability_to || null,
      },
    });
  } catch (e) {
    next(e);
  }
}

async function assignDoctorToAdmission(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const { tripId } = req.params;
    const { doctorId } = req.body || {};
    if (!tripId) throw new ApiError(400, "tripId is required");
    if (!doctorId) throw new ApiError(400, "doctorId is required");

    const trip = await EmergencyTrip.findByPk(tripId);
    if (!trip) throw new ApiError(404, "Trip not found");
    if (trip.hospital_id !== req.user.hospital_id) {
      throw new ApiError(403, "Trip is not in your hospital");
    }

    const doctor = await User.findByPk(doctorId, {
      attributes: ["id", "name", "role", "hospital_id"],
    });
    if (!doctor || String(doctor.role).toUpperCase() !== "DOCTOR") {
      throw new ApiError(404, "Doctor not found");
    }
    if (doctor.hospital_id !== req.user.hospital_id) {
      throw new ApiError(403, "Doctor is not in your hospital");
    }

    const patient = await Patient.findByPk(trip.patient_id);
    if (!patient) throw new ApiError(404, "Patient not found");

    await patient.update({ doctor_id: doctor.id });

    res.json({
      success: true,
      patientId: patient.id,
      doctor: { id: doctor.id, name: doctor.name || "Doctor" },
    });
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

async function dashboard(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const hospitalId = req.user.hospital_id;

    // ✅ Hospital once (for ETA + distance)
    const hospital = await Hospital.findByPk(hospitalId, {
      attributes: ["id", "name", "latitude", "longitude"],
    });

    // ✅ Single trips fetch (instead of 4 APIs)
    const trips = await EmergencyTrip.findAll({
      where: {
        hospital_id: hospitalId,
        status: {
          [Op.in]: [
            "PATIENT_ONBOARD",
            "ON_WAY",
            "ON_THE_WAY",
            "REACHED_HOSPITAL",
            "PATIENT_ADMITTED",
          ],
        },
      },
      include: [
        { model: Ambulance, as: "ambulance", attributes: ["vehicle_number", "type"] },
        { model: Driver, as: "driver", attributes: ["name", "phone"] },
        {
          model: Patient,
          as: "patient",
          attributes: ["id", "name", "discharge_status"],
          required: false,
        },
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
      limit: 300,
    });

    // ✅ buckets that match your frontend states
    const incoming = [];
    const arrived = [];
    const admitted = [];
    const discharged = [];

    for (const t of trips) {
      const item = mapTripItem(t, hospital);

      const tripStatus = String(t.status || "").toUpperCase();
      const dischargeStatus = String(t.patient?.discharge_status || "").toUpperCase();

      const isIncomingStatus = [
        "PATIENT_ONBOARD",
        "ON_WAY",
        "ON_THE_WAY",
        "REACHED_HOSPITAL",
      ].includes(tripStatus);

      if (isIncomingStatus) {
        incoming.push(item);
      }

      if (tripStatus === "REACHED_HOSPITAL") {
        arrived.push(item);
        continue;
      }

      // arrived/admitted/discharged are only from PATIENT_ADMITTED
      if (tripStatus === "PATIENT_ADMITTED") {
        if (dischargeStatus === "HOSPITAL_REACHED") arrived.push(item);
        else if (dischargeStatus === "ADMITTED") admitted.push(item);
        else if (dischargeStatus === "DISCHARGED") discharged.push(item);
        else {
          // fallback: if unknown discharge_status, keep it visible (arrived)
          arrived.push(item);
        }
      }
    }

    return res.json({
      success: true,
      incoming,
      arrived,
      admitted,
      discharged,
    });
  } catch (e) {
    next(e);
  }
}


module.exports = {
  incoming,
  arrived,
  admitted,
  discharged,
  dashboard,
  dischargePatient,
  nearbyHospitalsDB,
  placesNearbyController,
  placesSearchController,
  createDoctor,
  createHospitalStaff,
  saveAdmission,
  listHospitalDoctors,
  updateHospitalDoctor,
  listAdmissionDoctors,
  assignDoctorToAdmission,
  assignDoctor,
};
