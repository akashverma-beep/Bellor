const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Ambulance = sequelize.define(
  "Ambulance",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    vehicle_number: { type: DataTypes.STRING(255), allowNull: false, unique: true },

    type: {
      type: DataTypes.ENUM("Basic Life Support", "Advanced Life Support", "Mobile ICU"),
      allowNull: false,
      defaultValue: "Basic Life Support"
    },

    status: {
      type: DataTypes.ENUM("Available", "On Duty", "Maintenance", "Out of Service"),
      allowNull: false,
      defaultValue: "Available"
    },

    icon_name: { type: DataTypes.STRING(50), defaultValue: "local_hospital" },

    is_active: { type: DataTypes.BOOLEAN, defaultValue: true }
  },
  {
    tableName: "ambulances",
    freezeTableName: true,
    timestamps: true
  }
);

module.exports = Ambulance;
