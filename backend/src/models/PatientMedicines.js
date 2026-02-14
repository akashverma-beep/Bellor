// backend/src/models/PatientMedicine.js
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

    medicine_id: { type: DataTypes.UUID, allowNull: true },
    name: { type: DataTypes.TEXT, allowNull: true },

    dose: { type: DataTypes.TEXT, allowNull: true },
    frequency: { type: DataTypes.TEXT, allowNull: true },
    duration_days: { type: DataTypes.INTEGER, allowNull: true },

    route: { type: DataTypes.TEXT, allowNull: true },
    instructions: { type: DataTypes.TEXT, allowNull: true },

    status: {
      type: DataTypes.ENUM("ACTIVE", "STOPPED"),
      allowNull: false,
      defaultValue: "ACTIVE",
    },

    start_date: { type: DataTypes.DATEONLY, allowNull: true },
    end_date: { type: DataTypes.DATEONLY, allowNull: true },

    prn: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  {
    tableName: "patient_medicines",
    freezeTableName: true,
    timestamps: false,
    underscored: true,
  }
);

module.exports = PatientMedicine;
