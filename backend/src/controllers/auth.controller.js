const { ApiError } = require("../utils/ApiError");
const { signToken } = require("../utils/jwt");
const { QueryTypes } = require("sequelize");
const { env } = require("../config/env");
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

function isSecureRequest(req) {
  const proto = (req.headers["x-forwarded-proto"] || "").toString().toLowerCase();
  return req.secure || proto === "https";
}

function setAuthCookie(req, res, token) {
  const secureFlag = env.COOKIE_SECURE || isSecureRequest(req) || isProd;
  const sameSite =
    env.COOKIE_SAMESITE ||
    (secureFlag ? "strict" : "lax");
  const domain = env.COOKIE_DOMAIN || undefined;

  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: secureFlag,
    sameSite,
    domain,
    maxAge: COOKIE_MAX_AGE_MS,
    path: "/",
  });
}

function clearAuthCookie(req, res) {
  const secureFlag = env.COOKIE_SECURE || isSecureRequest(req) || isProd;
  const sameSite =
    env.COOKIE_SAMESITE ||
    (secureFlag ? "strict" : "lax");
  const domain = env.COOKIE_DOMAIN || undefined;

  res.cookie(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    secure: secureFlag,
    sameSite,
    domain,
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
  return next(new ApiError(403, "Self-registration is disabled. Contact admin to create an account."));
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
    setAuthCookie(req, res, token);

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
  clearAuthCookie(req, res);
  res.json({ success: true });
}

module.exports = { register, login, me, logout };

