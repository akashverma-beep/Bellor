const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Ambulance = sequelize.define("Ambulance", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  vehicle_number: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});

module.exports = Ambulance;
