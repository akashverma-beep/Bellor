const { Op } = require("sequelize");
const { ApiError } = require("../utils/ApiError");
const {
  Ambulance,
  Driver,
  Hospital,
  User,
  HospitalStaff,
  DoctorProfile,
  AmbulanceStaff,
  EmergencyTrip,
  Patient,
} = require("../models");

const ADMIN_CREATABLE_ROLES = new Set([
  "HOSPITAL_ADMIN",
  "DOCTOR",
  "AMBULANCE_STAFF",
  "HOSPITAL_STAFF",
]);

const ACTIVE_PATIENT_STATUSES = ["HOSPITAL_REACHED", "ADMITTED", "UNDER OBSERVATION"];

function toPositiveInt(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.floor(n);
}

function likeOpForDialect() {
  const dialect = User?.sequelize?.getDialect?.();
  return dialect === "postgres" ? Op.iLike : Op.like;
}

async function assertHospitalExists(hospitalId) {
  if (!hospitalId) throw new ApiError(400, "hospital id is required");
  const hospital = await Hospital.findByPk(hospitalId);
  if (!hospital) throw new ApiError(404, "Hospital not found");
  return hospital;
}

async function createUser(req, res, next) {
  try {
    let {
      name,
      phone,
      email,
      password,
      role,
      hospital_id,
      designation,
      department,
      shift_type,
      specialization,
      qualification,
      experience_years,
      experience,
      license_number,
      ambulance_id,
      doctor_code,
      address,
      availability_days,
      availability_from,
      availability_to,
      consultation_fee,
    } = req.body;

    if (!name || !phone || !password || !role) {
      throw new ApiError(400, "name, phone, password, role are required");
    }

    role = String(role).trim().toUpperCase();
    if (!ADMIN_CREATABLE_ROLES.has(role)) {
      throw new ApiError(
        400,
        "Only HOSPITAL_ADMIN / DOCTOR / AMBULANCE_STAFF / HOSPITAL_STAFF can be created here"
      );
    }

    const exists = await User.findOne({ where: { phone } });
    if (exists) throw new ApiError(409, "Phone already registered");

    const sequelize = User.sequelize;

    const { user, staffProfile, doctorProfile, ambulanceProfile } = await sequelize.transaction(
      async (t) => {
      const createdUser = await User.create(
        {
          name,
          phone,
          email: email || null,
          role,
          hospital_id: hospital_id || null,
          password_hash: password,
        },
        { transaction: t }
      );

        let createdStaffProfile = null;
        let createdDoctorProfile = null;
        let createdAmbulanceProfile = null;

        if (role === "HOSPITAL_STAFF") {
          if (!HospitalStaff) throw new ApiError(500, "HospitalStaff model not configured");
          createdStaffProfile = await HospitalStaff.create(
            {
              user_id: createdUser.id,
              hospital_id: hospital_id || null,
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
        }

        if (role === "DOCTOR") {
          if (!DoctorProfile) throw new ApiError(500, "DoctorProfile model not configured");
          createdDoctorProfile = await DoctorProfile.create(
            {
              user_id: createdUser.id,
              hospital_id: hospital_id || null,
              doctor_code: doctor_code || null,
              doctor_name: createdUser.name,
              doctor_mobile_no: createdUser.phone,
              email: createdUser.email,
              is_active: createdUser.is_active,
              department: department || null,
              address: address || null,
              availability_days: availability_days || null,
              availability_from: availability_from || null,
              availability_to: availability_to || null,
              consultation_fee:
                consultation_fee === "" || consultation_fee == null ? null : Number(consultation_fee),
              specialization: specialization || null,
              qualification: qualification || null,
              experience_years: (() => {
                const val = experience_years ?? experience;
                return val === "" || val == null ? null : Number(val);
              })(),
              license_number: license_number || null,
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
        }

        if (role === "AMBULANCE_STAFF") {
          if (!AmbulanceStaff) throw new ApiError(500, "AmbulanceStaff model not configured");
          createdAmbulanceProfile = await AmbulanceStaff.create(
            {
              user_id: createdUser.id,
              ambulance_id: ambulance_id || null,
              name: createdUser.name,
              phone: createdUser.phone,
              email: createdUser.email,
              is_active: createdUser.is_active,
              designation: designation || null,
              license_number: license_number || null,
              shift_type: shift_type || null,
            },
            { transaction: t }
          );
        }

        return {
          user: createdUser,
          staffProfile: createdStaffProfile,
          doctorProfile: createdDoctorProfile,
          ambulanceProfile: createdAmbulanceProfile,
        };
      }
    );

    res.status(201).json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        staff_profile: staffProfile
          ? {
              id: staffProfile.id,
              hospital_id: staffProfile.hospital_id,
              designation: staffProfile.designation,
              department: staffProfile.department,
              shift_type: staffProfile.shift_type,
            }
          : null,
        doctor_profile: doctorProfile
          ? {
              id: doctorProfile.id,
              hospital_id: doctorProfile.hospital_id,
              specialization: doctorProfile.specialization,
              qualification: doctorProfile.qualification,
              experience_years: doctorProfile.experience_years,
              license_number: doctorProfile.license_number,
            }
          : null,
        ambulance_staff_profile: ambulanceProfile
          ? {
              id: ambulanceProfile.id,
              ambulance_id: ambulanceProfile.ambulance_id,
              designation: ambulanceProfile.designation,
              license_number: ambulanceProfile.license_number,
              shift_type: ambulanceProfile.shift_type,
            }
          : null,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const users = await User.findAll({
      attributes: ["id", "name", "phone", "email", "role", "is_active", "createdAt"],
      order: [["createdAt", "DESC"]]
    });

    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
}

function mapAmbulanceType(value) {
  const v = String(value || "").toLowerCase();
  if (v.includes("advanced")) return "ALS";
  if (v.includes("mobile")) return "MICU";
  return "BLS";
}

function mapAmbulanceStatus(value) {
  const v = String(value || "").toLowerCase();
  if (v.includes("available")) return "AVAILABLE";
  if (v.includes("on duty")) return "BUSY";
  if (v.includes("maintenance")) return "IN_SERVICE";
  if (v.includes("out of service")) return "OFFLINE";
  return String(value || "").toUpperCase();
}

async function dashboard(req, res, next) {
  try {
    const [hospitals, ambulances, drivers, users, trips, patients] = await Promise.all([
      Hospital.findAll({
        attributes: ["id", "name", "phone", "is_registered", "createdAt", "updatedAt"],
        order: [["updatedAt", "DESC"]],
      }),
      Ambulance.findAll({
        attributes: ["id", "vehicle_number", "type", "status", "is_active", "createdAt", "updatedAt"],
        order: [["updatedAt", "DESC"]],
      }),
      Driver.findAll({
        attributes: ["id", "name", "phone", "status", "ambulance_id", "is_active", "updatedAt", "createdAt"],
      }),
      User.findAll({
        attributes: ["id", "role", "hospital_id"],
      }),
      EmergencyTrip.findAll({
        attributes: ["id", "hospital_id", "createdAt"],
      }),
      Patient.findAll({
        attributes: ["id", "hospital_id", "createdAt"],
      }),
    ]);

    const doctorsByHospital = users.reduce((acc, user) => {
      if (user.role !== "DOCTOR") return acc;
      const key = user.hospital_id || "unassigned";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    const doctorsTotal = users.filter((user) => user.role === "DOCTOR").length;
    const ambulanceStaffTotal = users.filter((user) => user.role === "AMBULANCE_STAFF").length;
    const hospitalNameById = hospitals.reduce((acc, hospital) => {
      acc[hospital.id] = hospital.name;
      return acc;
    }, {});

    const driversByAmbulance = drivers.reduce((acc, driver) => {
      if (!driver.ambulance_id) return acc;
      if (!acc[driver.ambulance_id]) acc[driver.ambulance_id] = driver;
      return acc;
    }, {});

    const hospitalRows = hospitals.map((hospital) => ({
      id: hospital.id,
      name: hospital.name,
      type: hospital.is_registered ? "Registered" : "Unregistered",
      city: "Unknown",
      area: "—",
      phone: hospital.phone || "—",
      status: hospital.is_registered ? "ACTIVE" : "INACTIVE",
      beds_total: 0,
      beds_available: 0,
      icu_total: 0,
      icu_available: 0,
      doctors_on_duty: doctorsByHospital[hospital.id] || 0,
      createdAt: hospital.createdAt?.getTime?.() || null,
      updatedAt: hospital.updatedAt?.getTime?.() || null,
    }));

    const ambulanceRows = ambulances.map((ambulance) => {
      const driver = driversByAmbulance[ambulance.id] || null;
      return {
        id: ambulance.id,
        vehicle_number: ambulance.vehicle_number,
        type: mapAmbulanceType(ambulance.type),
        status: mapAmbulanceStatus(ambulance.status),
        driver: driver?.name || "—",
        driver_phone: driver?.phone || "—",
        city: "Unknown",
        hospital_id: null,
        last_seen: ambulance.updatedAt?.getTime?.() || null,
        location: null,
        is_active: Boolean(ambulance.is_active),
        createdAt: ambulance.createdAt?.getTime?.() || null,
        updatedAt: ambulance.updatedAt?.getTime?.() || null,
      };
    });

    const topHospitalsByTrips = Object.entries(
      trips.reduce((acc, trip) => {
        if (!trip.hospital_id) return acc;
        acc[trip.hospital_id] = (acc[trip.hospital_id] || 0) + 1;
        return acc;
      }, {})
    )
      .map(([hospitalId, tripCount]) => ({
        hospitalId,
        hospitalName: hospitalNameById[hospitalId] || "Unknown Hospital",
        tripCount,
      }))
      .sort((a, b) => b.tripCount - a.tripCount)
      .slice(0, 5);

    const admissionsByHour = Array.from({ length: 24 }, (_, hour) => ({
      hour: `${String(hour).padStart(2, "0")}:00`,
      admissions: 0,
    }));
    patients.forEach((patient) => {
      const created = patient?.createdAt ? new Date(patient.createdAt) : null;
      if (!created || Number.isNaN(created.getTime())) return;
      admissionsByHour[created.getHours()].admissions += 1;
    });

    res.json({
      success: true,
      hospitals: hospitalRows,
      ambulances: ambulanceRows,
      summary: {
        doctorsTotal,
        ambulanceStaffTotal,
      },
      analytics: {
        topHospitalsByTrips,
        admissionsByHour,
      },
    });
  } catch (err) {
    next(err);
  }
}

function getHospitalIdFromReq(req) {
  return req?.params?.id || req?.params?.hospitalId;
}

function getPagination(query) {
  const page = toPositiveInt(query?.page, 1);
  const limit = Math.min(toPositiveInt(query?.limit, 20), 100);
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function buildMeta(total, page, limit) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return { page, limit, total, totalPages };
}

function buildStatusFilter(statusInput) {
  const raw = String(statusInput || "").trim();
  if (!raw) return null;
  const normalized = raw.toUpperCase();
  const underscore = normalized.replace(/\s+/g, "_");
  const spaced = normalized.replace(/_/g, " ");
  return { [Op.in]: Array.from(new Set([normalized, underscore, spaced])) };
}

async function hospitalSummary(req, res, next) {
  try {
    const hospitalId = getHospitalIdFromReq(req);
    await assertHospitalExists(hospitalId);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    const trendStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    const trendRows = await Patient.findAll({
      where: {
        hospital_id: hospitalId,
        createdAt: { [Op.gte]: trendStart },
      },
      attributes: ["createdAt"],
      order: [["createdAt", "ASC"]],
    });
    const trendMap = new Map();
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      trendMap.set(key, 0);
    }
    trendRows.forEach((row) => {
      const created = row?.createdAt ? new Date(row.createdAt) : null;
      if (!created || Number.isNaN(created.getTime())) return;
      const key = created.toISOString().slice(0, 10);
      if (!trendMap.has(key)) return;
      trendMap.set(key, (trendMap.get(key) || 0) + 1);
    });
    const admissionsTrend = Array.from(trendMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, admissions]) => ({ date, admissions }));

    const likeOp = likeOpForDialect();
    const [totalDoctors, onDutyDoctors, totalPatients, activePatients, admittedToday, criticalCases] =
      await Promise.all([
        DoctorProfile.count({ where: { hospital_id: hospitalId } }),
        DoctorProfile.count({ where: { hospital_id: hospitalId, is_active: true } }),
        Patient.count({ where: { hospital_id: hospitalId } }),
        Patient.count({
          where: {
            hospital_id: hospitalId,
            discharge_status: { [Op.in]: ACTIVE_PATIENT_STATUSES },
          },
        }),
        Patient.count({
          where: {
            hospital_id: hospitalId,
            discharge_status: "ADMITTED",
            createdAt: { [Op.gte]: startOfToday, [Op.lt]: endOfToday },
          },
        }),
        Patient.count({
          where: {
            hospital_id: hospitalId,
            [Op.or]: [
              { diagnosis: { [likeOp]: "%critical%" } },
              { symptoms: { [likeOp]: "%critical%" } },
            ],
          },
        }),
      ]);

    res.json({
      success: true,
      data: {
        totalDoctors,
        onDutyDoctors,
        totalPatients,
        activePatients,
        admittedToday,
        criticalCases,
        admissionsTrend,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listHospitalDoctors(req, res, next) {
  try {
    const hospitalId = getHospitalIdFromReq(req);
    await assertHospitalExists(hospitalId);
    const { page, limit, offset } = getPagination(req.query);
    const search = String(req.query?.search || "").trim();
    const likeOp = likeOpForDialect();

    const where = { hospital_id: hospitalId };
    if (search) {
      where[Op.or] = [
        { doctor_name: { [likeOp]: `%${search}%` } },
        { doctor_mobile_no: { [likeOp]: `%${search}%` } },
        { specialization: { [likeOp]: `%${search}%` } },
        { department: { [likeOp]: `%${search}%` } },
      ];
    }

    const result = await DoctorProfile.findAndCountAll({
      where,
      offset,
      limit,
      order: [["createdAt", "DESC"]],
    });

    const data = result.rows.map((row) => ({
      id: row.id,
      name: row.doctor_name || row.name || null,
      phone: row.doctor_mobile_no || row.phone || null,
      specialization: row.specialization || null,
      department: row.department || null,
      is_active: Boolean(row.is_active),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));

    res.json({
      success: true,
      data,
      meta: buildMeta(result.count, page, limit),
    });
  } catch (err) {
    next(err);
  }
}

async function listHospitalPatients(req, res, next) {
  try {
    const hospitalId = getHospitalIdFromReq(req);
    await assertHospitalExists(hospitalId);
    const { page, limit, offset } = getPagination(req.query);
    const search = String(req.query?.search || "").trim();
    const statusFilter = buildStatusFilter(req.query?.status);
    const likeOp = likeOpForDialect();

    const where = { hospital_id: hospitalId };
    if (search) {
      where[Op.or] = [
        { name: { [likeOp]: `%${search}%` } },
        { relative_phone: { [likeOp]: `%${search}%` } },
      ];
    }
    if (statusFilter) {
      where.discharge_status = statusFilter;
    }

    const result = await Patient.findAndCountAll({
      where,
      offset,
      limit,
      order: [["createdAt", "DESC"]],
    });

    const data = result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      relative_phone: row.relative_phone,
      age: row.age,
      gender: row.gender,
      discharge_status: row.discharge_status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));

    res.json({
      success: true,
      data,
      meta: buildMeta(result.count, page, limit),
    });
  } catch (err) {
    next(err);
  }
}

async function updateHospital(req, res, next) {
  try {
    const hospitalId = getHospitalIdFromReq(req);
    const hospital = await assertHospitalExists(hospitalId);
    const {
      name,
      phone,
      address,
      is_registered,
      latitude,
      longitude,
      rating,
      user_rating_count,
    } = req.body || {};

    const updates = {};
    if (name !== undefined) updates.name = name;
    if (phone !== undefined) updates.phone = phone;
    if (address !== undefined) updates.address = address;
    if (is_registered !== undefined) updates.is_registered = Boolean(is_registered);
    if (latitude !== undefined) updates.latitude = latitude;
    if (longitude !== undefined) updates.longitude = longitude;
    if (rating !== undefined) updates.rating = rating;
    if (user_rating_count !== undefined) updates.user_rating_count = user_rating_count;

    await hospital.update(updates);
    res.json({ success: true, data: hospital });
  } catch (err) {
    next(err);
  }
}

async function deactivateHospital(req, res, next) {
  try {
    const hospitalId = getHospitalIdFromReq(req);
    const hospital = await assertHospitalExists(hospitalId);
    await hospital.update({ is_registered: false });
    res.json({ success: true, data: hospital });
  } catch (err) {
    next(err);
  }
}

async function updateDoctor(req, res, next) {
  try {
    const doctorId = req.params?.doctorId;
    if (!doctorId) throw new ApiError(400, "doctor id is required");
    const doctor = await DoctorProfile.findByPk(doctorId);
    if (!doctor) throw new ApiError(404, "Doctor not found");

    const {
      name,
      phone,
      email,
      is_active,
      specialization,
      department,
      qualification,
      experience_years,
      license_number,
      availability_days,
      availability_from,
      availability_to,
      consultation_fee,
      address,
    } = req.body || {};

    const updates = {};
    if (name !== undefined) updates.doctor_name = name;
    if (phone !== undefined) updates.doctor_mobile_no = phone;
    if (email !== undefined) updates.email = email;
    if (is_active !== undefined) updates.is_active = Boolean(is_active);
    if (specialization !== undefined) updates.specialization = specialization;
    if (department !== undefined) updates.department = department;
    if (qualification !== undefined) updates.qualification = qualification;
    if (experience_years !== undefined) updates.experience_years = experience_years;
    if (license_number !== undefined) updates.license_number = license_number;
    if (availability_days !== undefined) updates.availability_days = availability_days;
    if (availability_from !== undefined) updates.availability_from = availability_from;
    if (availability_to !== undefined) updates.availability_to = availability_to;
    if (consultation_fee !== undefined) updates.consultation_fee = consultation_fee;
    if (address !== undefined) updates.address = address;

    await doctor.update(updates);

    if (doctor.user_id) {
      const userUpdates = {};
      if (name !== undefined) userUpdates.name = name;
      if (phone !== undefined) userUpdates.phone = phone;
      if (email !== undefined) userUpdates.email = email;
      if (is_active !== undefined) userUpdates.is_active = Boolean(is_active);
      if (Object.keys(userUpdates).length) {
        await User.update(userUpdates, { where: { id: doctor.user_id } });
      }
    }

    res.json({ success: true, data: doctor });
  } catch (err) {
    next(err);
  }
}

async function deactivateDoctor(req, res, next) {
  try {
    const doctorId = req.params?.doctorId;
    if (!doctorId) throw new ApiError(400, "doctor id is required");
    const doctor = await DoctorProfile.findByPk(doctorId);
    if (!doctor) throw new ApiError(404, "Doctor not found");
    await doctor.update({ is_active: false });
    if (doctor.user_id) {
      await User.update({ is_active: false }, { where: { id: doctor.user_id } });
    }
    res.json({ success: true, data: doctor });
  } catch (err) {
    next(err);
  }
}

async function updatePatient(req, res, next) {
  try {
    const patientId = req.params?.patientId;
    if (!patientId) throw new ApiError(400, "patient id is required");
    const patient = await Patient.findByPk(patientId);
    if (!patient) throw new ApiError(404, "Patient not found");

    const allowed = [
      "name",
      "relative_phone",
      "age",
      "gender",
      "symptoms",
      "diagnosis",
      "treatment_summary",
      "discharge_status",
      "hospital_id",
      "doctor_id",
      "ambulance_id",
      "id_card_type",
      "id_card_number",
    ];
    const updates = {};
    allowed.forEach((field) => {
      if (req.body?.[field] !== undefined) updates[field] = req.body[field];
    });

    await patient.update(updates);
    res.json({ success: true, data: patient });
  } catch (err) {
    next(err);
  }
}

async function deactivatePatient(req, res, next) {
  try {
    const patientId = req.params?.patientId;
    if (!patientId) throw new ApiError(400, "patient id is required");
    const patient = await Patient.findByPk(patientId);
    if (!patient) throw new ApiError(404, "Patient not found");
    await patient.update({ discharge_status: "DISCHARGED" });
    res.json({ success: true, data: patient });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createUser,
  listUsers,
  dashboard,
  hospitalSummary,
  listHospitalDoctors,
  listHospitalPatients,
  updateHospital,
  deactivateHospital,
  updateDoctor,
  deactivateDoctor,
  updatePatient,
  deactivatePatient,
};
