const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const PatientMedicine = sequelize.define(
  "PatientMedicine",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    patient_id: { type: DataTypes.UUID, allowNull: false },
    hospital_id: { type: DataTypes.UUID, allowNull: false },
    doctor_id: { type: DataTypes.UUID, allowNull: false },
    trip_id: { type: DataTypes.UUID, allowNull: true },
    name: { type: DataTypes.TEXT, allowNull: false },
    dose: DataTypes.TEXT,
    frequency: DataTypes.TEXT,
    duration_days: DataTypes.INTEGER,
    route: DataTypes.TEXT,
    instructions: DataTypes.TEXT,
    status: { type: DataTypes.ENUM("ACTIVE", "STOPPED"), defaultValue: "ACTIVE" },
    start_date: DataTypes.DATEONLY,
    end_date: DataTypes.DATEONLY,
  },
  {
    tableName: "patient_medicines",
    freezeTableName: true,
    // table currently has no createdAt/updatedAt columns
    timestamps: false,
  }
);

module.exports = PatientMedicine;
