const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const EmergencyTrip = sequelize.define(
  "EmergencyTrip",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    ambulance_id: { type: DataTypes.UUID, allowNull: false },

    driver_id: { type: DataTypes.UUID, allowNull: false },

    patient_id: { type: DataTypes.UUID, allowNull: false },

    hospital_id: { type: DataTypes.UUID, allowNull: false },

    staff_id: {
  type: DataTypes.UUID,
  allowNull: true,
},


    emergency_level: {
      type: DataTypes.ENUM("RED", "GREEN"),
      allowNull: false
    },

    status: { type: DataTypes.STRING(30), defaultValue: "ON_WAY" }
  },
  {
    tableName: "emergency_trips",
    freezeTableName: true,
    timestamps: true
  }
);

module.exports = EmergencyTrip;
