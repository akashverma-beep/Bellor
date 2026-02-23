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
  return Op.iLike;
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

async function hospitalSummary(req, res, next) {
  try {
    const { id: hospitalId } = req.params;
    await assertHospitalExists(hospitalId);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const trendDays = toPositiveInt(req.query.days, 7);
    const trendStart = new Date(today);
    trendStart.setDate(trendStart.getDate() - (trendDays - 1));

    const [totalDoctors, totalPatients, activePatients, admittedToday, criticalCases, trips] =
      await Promise.all([
        User.count({ where: { hospital_id: hospitalId, role: "DOCTOR" } }),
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
            updatedAt: { [Op.gte]: today },
          },
        }),
        Patient.count({
          where: {
            hospital_id: hospitalId,
            discharge_status: { [Op.in]: ["ADMITTED", "UNDER OBSERVATION"] },
          },
        }),
        EmergencyTrip.findAll({
          where: {
            hospital_id: hospitalId,
            status: "PATIENT_ADMITTED",
            updatedAt: { [Op.gte]: trendStart },
          },
          attributes: ["updatedAt"],
          order: [["updatedAt", "ASC"]],
          limit: 5000,
        }),
      ]);

    const admissionsByDay = new Map();
    for (let i = 0; i < trendDays; i += 1) {
      const d = new Date(trendStart);
      d.setDate(d.getDate() + i);
      admissionsByDay.set(d.toISOString().slice(0, 10), 0);
    }
    trips.forEach((trip) => {
      const day = new Date(trip.updatedAt).toISOString().slice(0, 10);
      if (admissionsByDay.has(day)) {
        admissionsByDay.set(day, admissionsByDay.get(day) + 1);
      }
    });

    const admissionsTrend = Array.from(admissionsByDay.entries()).map(([date, count]) => ({
      date,
      admissions: count,
    }));

    res.json({
      success: true,
      data: {
        totalDoctors,
        onDutyDoctors: 0,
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
    const { id: hospitalId } = req.params;
    await assertHospitalExists(hospitalId);

    const page = toPositiveInt(req.query.page, 1);
    const limit = Math.min(toPositiveInt(req.query.limit, 20), 100);
    const offset = (page - 1) * limit;
    const search = String(req.query.search || "").trim();
    const likeOp = likeOpForDialect();

    const searchFilters = search
      ? {
          [Op.or]: [
            { name: { [likeOp]: `%${search}%` } },
            { phone: { [likeOp]: `%${search}%` } },
            { "$doctor_profile.specialization$": { [likeOp]: `%${search}%` } },
          ],
        }
      : {};

    const { rows, count } = await User.findAndCountAll({
      where: {
        hospital_id: hospitalId,
        role: "DOCTOR",
        ...searchFilters,
      },
      attributes: ["id", "name", "phone", "email", "hospital_id", "is_active", "createdAt"],
      include: [
        {
          model: DoctorProfile,
          as: "doctor_profile",
          required: false,
          attributes: ["specialization", "department", "qualification", "experience_years"],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit,
      offset,
      distinct: true,
      subQuery: false,
    });

    const total = Number(count) || 0;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    res.json({
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        name: row.name || null,
        phone: row.phone || null,
        email: row.email || null,
        hospital_id: row.hospital_id || null,
        is_active: row.is_active,
        specialization: row.doctor_profile?.specialization || null,
        department: row.doctor_profile?.department || null,
        qualification: row.doctor_profile?.qualification || null,
        experience_years: row.doctor_profile?.experience_years ?? null,
        createdAt: row.createdAt || null,
      })),
      meta: { page, limit, total, totalPages },
    });
  } catch (err) {
    next(err);
  }
}

async function listHospitalPatients(req, res, next) {
  try {
    const { id: hospitalId } = req.params;
    await assertHospitalExists(hospitalId);

    const page = toPositiveInt(req.query.page, 1);
    const limit = Math.min(toPositiveInt(req.query.limit, 20), 100);
    const offset = (page - 1) * limit;
    const status = String(req.query.status || "").trim();
    const search = String(req.query.search || "").trim();
    const likeOp = likeOpForDialect();

    const where = { hospital_id: hospitalId };
    if (status) where.discharge_status = status;
    if (search) {
      where[Op.or] = [
        { name: { [likeOp]: `%${search}%` } },
        { relative_phone: { [likeOp]: `%${search}%` } },
      ];
    }

    const { rows, count } = await Patient.findAndCountAll({
      where,
      attributes: [
        "id",
        "name",
        "relative_phone",
        "age",
        "gender",
        "discharge_status",
        "doctor_id",
        "createdAt",
        "updatedAt",
      ],
      order: [["updatedAt", "DESC"]],
      limit,
      offset,
    });

    const total = Number(count) || 0;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    res.json({
      success: true,
      data: rows,
      meta: { page, limit, total, totalPages },
    });
  } catch (err) {
    next(err);
  }
}

async function updateHospital(req, res, next) {
  try {
    const { id } = req.params;
    const hospital = await assertHospitalExists(id);
    const {
      name,
      phone,
      address,
      latitude,
      longitude,
      is_registered,
      rating,
      user_rating_count,
    } = req.body || {};

    await hospital.update({
      name: name ?? hospital.name,
      phone: phone ?? hospital.phone,
      address: address ?? hospital.address,
      latitude: latitude ?? hospital.latitude,
      longitude: longitude ?? hospital.longitude,
      is_registered:
        typeof is_registered === "boolean" ? is_registered : hospital.is_registered,
      rating: rating ?? hospital.rating,
      user_rating_count: user_rating_count ?? hospital.user_rating_count,
    });

    res.json({ success: true, hospital });
  } catch (err) {
    next(err);
  }
}

async function deactivateHospital(req, res, next) {
  try {
    const { id } = req.params;
    const hospital = await assertHospitalExists(id);
    await hospital.update({ is_registered: false });
    res.json({ success: true, hospital });
  } catch (err) {
    next(err);
  }
}

async function updateDoctor(req, res, next) {
  try {
    const { doctorId } = req.params;
    const doctorUser = await User.findOne({
      where: { id: doctorId, role: "DOCTOR" },
      include: [{ model: DoctorProfile, as: "doctor_profile", required: false }],
    });
    if (!doctorUser) throw new ApiError(404, "Doctor not found");

    const {
      name,
      phone,
      email,
      hospital_id,
      specialization,
      department,
      qualification,
      experience_years,
      availability_days,
      availability_from,
      availability_to,
    } = req.body || {};

    if (phone) {
      const normalizedPhone = String(phone).trim();
      const duplicatePhone = await User.findOne({
        where: { phone: normalizedPhone, id: { [Op.ne]: doctorUser.id } },
      });
      if (duplicatePhone) throw new ApiError(409, "Phone already registered");
    }

    await doctorUser.update({
      name: name ?? doctorUser.name,
      phone: phone ?? doctorUser.phone,
      email: email ?? doctorUser.email,
      hospital_id: hospital_id ?? doctorUser.hospital_id,
    });

    await DoctorProfile.update(
      {
        hospital_id: hospital_id ?? doctorUser.hospital_id,
        specialization:
          specialization !== undefined
            ? specialization
            : doctorUser.doctor_profile?.specialization ?? null,
        department:
          department !== undefined ? department : doctorUser.doctor_profile?.department ?? null,
        qualification:
          qualification !== undefined
            ? qualification
            : doctorUser.doctor_profile?.qualification ?? null,
        experience_years:
          experience_years !== undefined
            ? experience_years
            : doctorUser.doctor_profile?.experience_years ?? null,
        availability_days:
          availability_days !== undefined
            ? availability_days
            : doctorUser.doctor_profile?.availability_days ?? null,
        availability_from:
          availability_from !== undefined
            ? availability_from
            : doctorUser.doctor_profile?.availability_from ?? null,
        availability_to:
          availability_to !== undefined
            ? availability_to
            : doctorUser.doctor_profile?.availability_to ?? null,
      },
      { where: { user_id: doctorUser.id } }
    );

    const fresh = await User.findByPk(doctorUser.id, {
      attributes: ["id", "name", "phone", "email", "role", "hospital_id", "is_active"],
      include: [
        {
          model: DoctorProfile,
          as: "doctor_profile",
          required: false,
          attributes: ["specialization", "department", "qualification", "experience_years"],
        },
      ],
    });

    res.json({ success: true, doctor: fresh });
  } catch (err) {
    next(err);
  }
}

async function deactivateDoctor(req, res, next) {
  try {
    const { doctorId } = req.params;
    const doctorUser = await User.findOne({ where: { id: doctorId, role: "DOCTOR" } });
    if (!doctorUser) throw new ApiError(404, "Doctor not found");
    await doctorUser.update({ is_active: false });
    res.json({ success: true, doctor: { id: doctorUser.id, is_active: false } });
  } catch (err) {
    next(err);
  }
}

async function updatePatient(req, res, next) {
  try {
    const { patientId } = req.params;
    const patient = await Patient.findByPk(patientId);
    if (!patient) throw new ApiError(404, "Patient not found");

    const {
      name,
      relative_phone,
      age,
      gender,
      symptoms,
      diagnosis,
      treatment_summary,
      discharge_status,
      doctor_id,
      hospital_id,
    } = req.body || {};

    await patient.update({
      name: name ?? patient.name,
      relative_phone: relative_phone ?? patient.relative_phone,
      age: age ?? patient.age,
      gender: gender ?? patient.gender,
      symptoms: symptoms ?? patient.symptoms,
      diagnosis: diagnosis ?? patient.diagnosis,
      treatment_summary: treatment_summary ?? patient.treatment_summary,
      discharge_status: discharge_status ?? patient.discharge_status,
      doctor_id: doctor_id ?? patient.doctor_id,
      hospital_id: hospital_id ?? patient.hospital_id,
    });

    res.json({ success: true, patient });
  } catch (err) {
    next(err);
  }
}

async function deactivatePatient(req, res, next) {
  try {
    const { patientId } = req.params;
    const patient = await Patient.findByPk(patientId);
    if (!patient) throw new ApiError(404, "Patient not found");

    await patient.update({ discharge_status: "DISCHARGED" });
    res.json({
      success: true,
      patient: { id: patient.id, discharge_status: patient.discharge_status },
    });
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
