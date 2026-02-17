const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const DoctorProfile = sequelize.define(
  "DoctorProfile",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    user_id: { type: DataTypes.UUID, allowNull: false, unique: true },

    hospital_id: { type: DataTypes.UUID, allowNull: true },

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
