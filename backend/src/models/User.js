const { DataTypes } = require("sequelize");
const bcrypt = require("bcrypt");
const { env } = require("../config/env");
const sequelize = require("../config/db");

const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    name: { type: DataTypes.STRING(100), allowNull: true },

    phone: { type: DataTypes.STRING(15), allowNull: false, unique: true },

    email: { type: DataTypes.STRING(100), allowNull: true },

    role: {
      type: DataTypes.STRING(30),
      allowNull: false,
      validate: {
        isIn: [[
          "AMBULANCE_STAFF",
          "RELATIVE",
          "HOSPITAL_ADMIN",
          "DOCTOR",
          "SUPER_ADMIN"
        ]]
      }
    },
    hospital_id: { type: DataTypes.UUID, allowNull: true },

    password_hash: { type: DataTypes.TEXT, allowNull: true },

    is_active: { type: DataTypes.BOOLEAN, defaultValue: true }
  },
  {
    tableName: "users",
    freezeTableName: true,
    timestamps: true
  }
);

User.prototype.verifyPassword = function (plain) {
  if (!this.password_hash) return Promise.resolve(false);
  return bcrypt.compare(plain, this.password_hash);
};

User.beforeCreate(async (user) => {
  if (user.password_hash) {
    user.password_hash = await bcrypt.hash(user.password_hash, env.BCRYPT_SALT_ROUNDS);
  }
});

User.beforeUpdate(async (user) => {
  if (user.changed("password_hash") && user.password_hash) {
    user.password_hash = await bcrypt.hash(user.password_hash, env.BCRYPT_SALT_ROUNDS);
  }
});

// keep denormalized fields in role profiles in sync when user changes
User.afterUpdate(async (user) => {
  const { DoctorProfile, HospitalStaff, Relative, AmbulanceStaff } = sequelize.models;
  const updates = [];

  const commonPayload = {
    name: user.name,
    phone: user.phone,
    email: user.email,
    is_active: user.is_active,
  };

  if (DoctorProfile) {
    const docPayload = {
      doctor_name: user.name,
      doctor_mobile_no: user.phone,
      email: user.email,
      is_active: user.is_active,
    };
    updates.push(DoctorProfile.update(docPayload, { where: { user_id: user.id } }));
  }
  if (HospitalStaff) updates.push(HospitalStaff.update(commonPayload, { where: { user_id: user.id } }));
  if (AmbulanceStaff) updates.push(AmbulanceStaff.update(commonPayload, { where: { user_id: user.id } }));

  if (Relative) {
    const relPayload = {
      relative_name: user.name,
      relative_mobile_no: user.phone,
      email: user.email,
      is_active: user.is_active,
    };
    updates.push(Relative.update(relPayload, { where: { user_id: user.id } }));
  }

  if (updates.length) {
    await Promise.all(updates);
  }
});

module.exports = User;
