const { ApiError } = require("../utils/ApiError");
const { Ambulance, Driver, Hospital, User, HospitalStaff } = require("../models");

const ADMIN_CREATABLE_ROLES = new Set([
  "HOSPITAL_ADMIN",
  "DOCTOR",
  "AMBULANCE_STAFF",
  "HOSPITAL_STAFF",
]);

async function createUser(req, res, next) {
  try {
    let { name, phone, email, password, role, hospital_id, designation, department, shift_type } =
      req.body;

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

    const { user, staffProfile } = await sequelize.transaction(async (t) => {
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
      if (role === "HOSPITAL_STAFF") {
        if (!HospitalStaff) throw new ApiError(500, "HospitalStaff model not configured");
        createdStaffProfile = await HospitalStaff.create(
          {
            user_id: createdUser.id,
            hospital_id: hospital_id || null,
            designation: designation || null,
            department: department || null,
            shift_type: shift_type || null,
          },
          { transaction: t }
        );
      }

      return { user: createdUser, staffProfile: createdStaffProfile };
    });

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
    const [hospitals, ambulances, drivers, users] = await Promise.all([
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
    ]);

    const doctorsByHospital = users.reduce((acc, user) => {
      if (user.role !== "DOCTOR") return acc;
      const key = user.hospital_id || "unassigned";
      acc[key] = (acc[key] || 0) + 1;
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

    res.json({ success: true, hospitals: hospitalRows, ambulances: ambulanceRows });
  } catch (err) {
    next(err);
  }
}

module.exports = { createUser, listUsers, dashboard };
