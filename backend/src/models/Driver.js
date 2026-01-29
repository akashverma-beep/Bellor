const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Driver = sequelize.define(
  "Driver",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    name: { type: DataTypes.STRING(255), allowNull: false },

    phone: { type: DataTypes.STRING(255), allowNull: false },

    status: {
      type: DataTypes.ENUM("Available", "On Break", "On Duty", "Off Duty"),
      allowNull: false,
      defaultValue: "Available"
    },

    ambulance_id: { type: DataTypes.UUID, allowNull: true },

    is_active: { type: DataTypes.BOOLEAN, defaultValue: true }
  },
  {
    tableName: "drivers",
    freezeTableName: true,
    timestamps: true
  }
);

module.exports = Driver;
