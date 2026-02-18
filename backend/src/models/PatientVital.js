const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const PatientVital = sequelize.define(
  "PatientVital",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    patient_id: { type: DataTypes.UUID, allowNull: false },
    hospital_id: { type: DataTypes.UUID, allowNull: false },
    doctor_id: { type: DataTypes.UUID, allowNull: false },
    trip_id: { type: DataTypes.UUID, allowNull: true },
    bp_systolic: DataTypes.INTEGER,
    bp_diastolic: DataTypes.INTEGER,
    pulse: DataTypes.INTEGER,
    spo2: DataTypes.INTEGER,
    temperature_c: DataTypes.DECIMAL(4, 1),
    respiratory_rate: DataTypes.INTEGER,
    blood_glucose: DataTypes.INTEGER,
    chief_complaint: DataTypes.TEXT,
    provisional_diagnosis: DataTypes.TEXT,
    investigations: DataTypes.TEXT,
    clinical_notes: DataTypes.TEXT,
    diagnosis: DataTypes.TEXT,
    notes: DataTypes.TEXT,
    recorded_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "patient_vitals",
    freezeTableName: true,
    // DB table currently lacks createdAt/updatedAt; disable auto timestamps
    timestamps: false,
  }
);

module.exports = PatientVital;
