const { ApiError } = require("../utils/ApiError");
const { signToken } = require("../utils/jwt");
const { QueryTypes } = require("sequelize");
const {
  User,
  Hospital,
  Relative,
  DoctorProfile,
  HospitalStaff,
  AmbulanceStaff,
} = require("../models");

const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || "auth_token";
const isProd = process.env.NODE_ENV === "production";
const COOKIE_MAX_AGE_MS = parseInt(process.env.AUTH_COOKIE_MAX_AGE_MS || `${7 * 24 * 60 * 60 * 1000}`, 10);

function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "lax" : "lax",
    maxAge: COOKIE_MAX_AGE_MS,
    path: "/",
  });
}

function clearAuthCookie(res) {
  res.cookie(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "lax" : "lax",
    maxAge: 0,
    expires: new Date(0),
    path: "/",
  });
}

const ALLOWED_ROLES = new Set([
  "AMBULANCE_STAFF",
  "RELATIVE",
  "HOSPITAL_ADMIN",
  "DOCTOR",
  "SUPER_ADMIN",
]);

const PUBLIC_ALLOWED_ROLES = new Set(["RELATIVE"]);

async function register(req, res, next) {
  const sequelize = User.sequelize;

  try {
    let { name, phone, email, password, role } = req.body;

    if (!name || !phone || !password || !role) {
      throw new ApiError(400, "name, phone, password, role are required");
    }

    role = String(role).trim().toUpperCase();

    if (!ALLOWED_ROLES.has(role)) {
      throw new ApiError(400, "Invalid role");
    }

    // ✅ Public endpoint can only register RELATIVE
    if (!PUBLIC_ALLOWED_ROLES.has(role)) {
      throw new ApiError(403, `${role} registration is not allowed publicly`);
    }

    const exists = await User.findOne({ where: { phone } });
    if (exists) throw new ApiError(409, "Phone already registered");

    if (role === "SUPER_ADMIN") {
      const superAdminCount = await User.count({ where: { role: "SUPER_ADMIN" } });
      if (superAdminCount > 0) {
        throw new ApiError(403, "SUPER_ADMIN registration is locked. Contact system admin.");
      }
    }

    // ✅ Transaction (User + Profile together)
    const user = await sequelize.transaction(async (t) => {
      const createdUser = await User.create(
        {
          name,
          phone,
          email: email || null,
          role,
          password_hash: password,
        },
        { transaction: t }
      );

      // ✅ Role-based profile insert
      if (createdUser.role === "RELATIVE") {
        const {
          address,
          relation_type,
          patient_mobile_no,
          patient_name,
          relative_mobile_no, // optional override
          relative_name, // optional override
        } = req.body;

        if (!Relative) throw new ApiError(500, "Relative model not configured");

        await Relative.create(
          {
            user_id: createdUser.id,
            relative_name: relative_name || createdUser.name,
            relative_mobile_no: relative_mobile_no || createdUser.phone,
            patient_mobile_no: patient_mobile_no || null,
            patient_name: patient_name || null,
            email: createdUser.email,
            is_active: createdUser.is_active,
            address: address || null,
            relation_type: relation_type || null,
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

      if (createdUser.role === "DOCTOR") {
        const {
          hospital_id,
          specialization,
          qualification,
          experience_years,
          experience,
          license_number,
        } = req.body;

        if (!DoctorProfile) throw new ApiError(500, "DoctorProfile model not configured");

        await DoctorProfile.create(
          {
            user_id: createdUser.id,
            hospital_id: hospital_id || null,
            doctor_name: createdUser.name,
            doctor_mobile_no: createdUser.phone,
            email: createdUser.email,
            is_active: createdUser.is_active,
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
              "doctor_name",
              "doctor_mobile_no",
              "email",
              "is_active",
              "specialization",
              "qualification",
              "experience_years",
              "license_number",
            ],
          }
        );
      }

      if (createdUser.role === "HOSPITAL_STAFF") {
        const { hospital_id, designation, department, shift_type } = req.body;

        if (!HospitalStaff) throw new ApiError(500, "HospitalStaff model not configured");

        await HospitalStaff.create(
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

      if (createdUser.role === "AMBULANCE_STAFF") {
        const { ambulance_id, designation, license_number, shift_type } = req.body;

        if (!AmbulanceStaff) throw new ApiError(500, "AmbulanceStaff model not configured");

        await AmbulanceStaff.create(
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


      return createdUser;
    });

    const token = signToken({ id: user.id, role: user.role });
    // Issue session cookie for immediate auth on web clients
    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      token,
      user: { id: user.id, name: user.name, phone: user.phone, role: user.role },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { phone, identifier, password } = req.body;

    const ident = (identifier || phone || "").toString().trim();
    if (!ident || !password) {
      throw new ApiError(400, "identifier (email/phone) and password are required");
    }

    const isEmail = ident.includes("@");

    const user = await User.findOne({
      where: isEmail ? { email: ident } : { phone: ident },
    });

    if (!user) {
      throw new ApiError(
        404,
        isEmail
          ? "No account found with this email"
          : "No account found with this phone number"
      );
    }

    const ok = await user.verifyPassword(password);
    if (!ok) throw new ApiError(401, "Wrong password");

    const token = signToken({ id: user.id, role: user.role });
    // Issue session cookie so frontend doesn't need to persist the token
    setAuthCookie(res, token);

    res.json({
      success: true,
      token,
      user: { id: user.id, name: user.name, phone: user.phone, role: user.role },
    });
  } catch (err) {
    next(err);
  }
}

async function loadProfileBySchema({ table, userId, selectMap }) {
  const columns = await User.sequelize.getQueryInterface().describeTable(table);
  const selectCols = [];

  if (columns.id) selectCols.push('"id"');
  if (columns.user_id) selectCols.push('"user_id"');
  if (columns.hospital_id) selectCols.push('"hospital_id"');
  if (columns.ambulance_id) selectCols.push('"ambulance_id"');
  if (columns.email) selectCols.push('"email"');
  if (columns.is_active) selectCols.push('"is_active"');
  if (columns.createdAt) selectCols.push('"createdAt"');
  if (columns.updatedAt) selectCols.push('"updatedAt"');
  if (columns.created_at) selectCols.push('"created_at"');
  if (columns.updated_at) selectCols.push('"updated_at"');

  for (const [outKey, possibleCols] of Object.entries(selectMap || {})) {
    const match = possibleCols.find((c) => columns[c]);
    if (match) {
      if (match === outKey) selectCols.push(`"${match}"`);
      else selectCols.push(`"${match}" AS "${outKey}"`);
    }
  }

  if (!selectCols.length) return null;

  return User.sequelize.query(
    `SELECT ${selectCols.join(", ")} FROM "${table}" WHERE "user_id" = :userId LIMIT 1`,
    {
      replacements: { userId },
      type: QueryTypes.SELECT,
      plain: true,
    }
  );
}

async function me(req, res) {
  const include = [
    { model: Hospital, as: "hospital", attributes: ["id", "name"], required: false },
  ];

  const u = await User.findByPk(req.user.id, {
    attributes: ["id", "name", "phone", "email", "role", "hospital_id"],
    include,
  });

  let relativeProfile = null;
  let doctorProfile = null;
  let staffProfile = null;
  let ambulanceStaffProfile = null;

  if (Relative && u?.role === "RELATIVE") {
    try {
      const row = await loadProfileBySchema({
        table: "relatives",
        userId: u.id,
        selectMap: {
          relative_name: ["relative_name", "name"],
          relative_mobile_no: ["relative_mobile_no", "phone"],
          patient_name: ["patient_name"],
          patient_mobile_no: ["patient_mobile_no"],
          address: ["address"],
          relation_type: ["relation_type"],
        },
      });
      if (row) {
        relativeProfile = {
          ...row,
          relative_name: row.relative_name || u.name || null,
          relative_mobile_no: row.relative_mobile_no || u.phone || null,
        };
      }
    } catch (_) {
      relativeProfile = null;
    }
  }

  if (DoctorProfile && u?.role === "DOCTOR") {
    try {
      const row = await loadProfileBySchema({
        table: "doctors",
        userId: u.id,
        selectMap: {
          doctor_name: ["doctor_name", "name"],
          doctor_mobile_no: ["doctor_mobile_no", "phone"],
          specialization: ["specialization"],
          qualification: ["qualification"],
          experience_years: ["experience_years", "experience"],
          license_number: ["license_number"],
          doctor_code: ["doctor_code"],
          department: ["department"],
          address: ["address"],
          availability_days: ["availability_days"],
          availability_from: ["availability_from"],
          availability_to: ["availability_to"],
          consultation_fee: ["consultation_fee"],
        },
      });
      if (row) {
        doctorProfile = {
          ...row,
          doctor_name: row.doctor_name || u.name || null,
          doctor_mobile_no: row.doctor_mobile_no || u.phone || null,
        };
      }
    } catch (_) {
      doctorProfile = null;
    }
  }

  if (HospitalStaff && u?.role === "HOSPITAL_STAFF") {
    try {
      staffProfile = await loadProfileBySchema({
        table: "hospital_staff",
        userId: u.id,
        selectMap: {
          name: ["name", "staff_name"],
          phone: ["phone", "staff_mobile_no"],
          designation: ["designation"],
          department: ["department"],
          shift_type: ["shift_type"],
        },
      });
    } catch (_) {
      staffProfile = null;
    }
  }

  if (AmbulanceStaff && u?.role === "AMBULANCE_STAFF") {
    try {
      ambulanceStaffProfile = await loadProfileBySchema({
        table: "ambulance_staff",
        userId: u.id,
        selectMap: {
          name: ["name", "staff_name"],
          phone: ["phone", "staff_mobile_no"],
          designation: ["designation"],
          license_number: ["license_number"],
          shift_type: ["shift_type"],
        },
      });
    } catch (_) {
      ambulanceStaffProfile = null;
    }
  }

  res.json({
    success: true,
    user: {
      id: u.id,
      name: u.name,
      phone: u.phone,
      email: u.email,
      role: u.role,
      hospitalId: u.hospital_id || null,
      hospitalName: u.hospital?.name || null,
      hospital_id: u.hospital_id || null,

      relative_profile: relativeProfile,
      doctor_profile: doctorProfile,
      staff_profile: staffProfile,
      ambulance_staff_profile: ambulanceStaffProfile,
    },
  });
}

function logout(req, res) {
  clearAuthCookie(res);
  res.json({ success: true });
}

module.exports = { register, login, me, logout };

