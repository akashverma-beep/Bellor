const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Patient = sequelize.define(
  "Patient",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    name: { type: DataTypes.STRING(100), allowNull: false },

    relative_phone: { type: DataTypes.STRING(15), allowNull: false },

    age: { type: DataTypes.INTEGER, allowNull: true },

    gender: { type: DataTypes.STRING(10), allowNull: true },

    symptoms: { type: DataTypes.TEXT, allowNull: true },

    diagnosis: { type: DataTypes.TEXT, allowNull: true },

    treatment_summary: { type: DataTypes.TEXT, allowNull: true },

    discharge_status: { type: DataTypes.STRING(30), allowNull: true },

    id_card_type: { type: DataTypes.TEXT, allowNull: true },

    id_card_number: { type: DataTypes.TEXT, allowNull: true },

    hospital_id: { type: DataTypes.UUID, allowNull: true },

    ambulance_id: { type: DataTypes.UUID, allowNull: true },

    registered_by_staff_id: { type: DataTypes.UUID, allowNull: true },

    doctor_id: { type: DataTypes.UUID, allowNull: true }
  },
  {
    tableName: "patients",
    freezeTableName: true,
    timestamps: true
  }
);

module.exports = Patient;
