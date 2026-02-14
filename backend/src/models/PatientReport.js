const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const PatientReport = sequelize.define(
  "PatientReport",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    patient_id: { type: DataTypes.UUID, allowNull: false },
    hospital_id: { type: DataTypes.UUID, allowNull: false },
    doctor_id: { type: DataTypes.UUID, allowNull: false },
    trip_id: { type: DataTypes.UUID, allowNull: true },
    report_type: DataTypes.TEXT,
    title: { type: DataTypes.TEXT, allowNull: false },
    file_url: { type: DataTypes.TEXT, allowNull: false },
    mime_type: DataTypes.TEXT,
    file_size_bytes: DataTypes.BIGINT,
    notes: DataTypes.TEXT,
    meta: DataTypes.JSONB,
  },
  {
    tableName: "patient_reports",
    freezeTableName: true,
    // table currently has no createdAt/updatedAt columns
    timestamps: false,
  }
);

module.exports = PatientReport;
