const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const DoctorProfile = sequelize.define(
  "DoctorProfile",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    user_id: { type: DataTypes.UUID, allowNull: false, unique: true },

    hospital_id: { type: DataTypes.UUID, allowNull: true },

    // denormalized user fields for quick access / reporting (aligned with DB)
    doctor_name: { type: DataTypes.STRING(100), allowNull: true },
    doctor_mobile_no: { type: DataTypes.STRING(15), allowNull: true },
    email: { type: DataTypes.STRING(100), allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, allowNull: true },

    // domain fields
    doctor_code: { type: DataTypes.STRING(50), allowNull: true },
    department: { type: DataTypes.STRING(100), allowNull: true },
    address: { type: DataTypes.TEXT, allowNull: true },
    availability_days: { type: DataTypes.STRING(120), allowNull: true },
    availability_from: { type: DataTypes.TIME, allowNull: true },
    availability_to: { type: DataTypes.TIME, allowNull: true },
    consultation_fee: { type: DataTypes.DECIMAL(10, 2), allowNull: true },

    // backward-compat virtuals (old code may still use name/phone)
    name: {
      type: DataTypes.VIRTUAL,
      get() {
        return this.getDataValue("doctor_name");
      },
      set(value) {
        this.setDataValue("doctor_name", value);
      },
    },
    phone: {
      type: DataTypes.VIRTUAL,
      get() {
        return this.getDataValue("doctor_mobile_no");
      },
      set(value) {
        this.setDataValue("doctor_mobile_no", value);
      },
    },

    specialization: { type: DataTypes.STRING(100), allowNull: true },
    qualification: { type: DataTypes.STRING(120), allowNull: true },
    experience_years: { type: DataTypes.INTEGER, allowNull: true },
    license_number: { type: DataTypes.STRING(100), allowNull: true },
  },
  {
    tableName: "doctors",
    freezeTableName: true,
    timestamps: true,
  }
);

module.exports = DoctorProfile;
