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

module.exports = { createUser, listUsers, dashboard };
