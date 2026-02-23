const { ApiError } = require("../utils/ApiError");
const { signToken } = require("../utils/jwt");
const {
  User,
  Hospital,
  Relative,
  DoctorProfile,
  HospitalStaff,
  AmbulanceStaff,
} = require("../models");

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

    res.json({
      success: true,
      token,
      user: { id: user.id, name: user.name, phone: user.phone, role: user.role },
    });
  } catch (err) {
    next(err);
  }
}

async function me(req, res) {
  const include = [
    { model: Hospital, as: "hospital", attributes: ["id", "name"], required: false },
  ];

  // ✅ Optional profile includes (must match aliases in models/index.js)
  if (Relative) {
    include.push({ model: Relative, as: "relative_profile", required: false });
  }
  if (DoctorProfile) {
    include.push({ model: DoctorProfile, as: "doctor_profile", required: false });
  }
  if (HospitalStaff) {
    include.push({ model: HospitalStaff, as: "staff_profile", required: false });
  }
  if (AmbulanceStaff) {
    include.push({ model: AmbulanceStaff, as: "ambulance_staff_profile", required: false });
  }

  const u = await User.findByPk(req.user.id, {
    attributes: ["id", "name", "phone", "email", "role", "hospital_id"],
    include,
  });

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

      relative_profile: u.relative_profile || null,
      doctor_profile: u.doctor_profile || null,
      staff_profile: u.staff_profile || null,
      ambulance_staff_profile: u.ambulance_staff_profile || null,
    },
  });
}

module.exports = { register, login, me };
