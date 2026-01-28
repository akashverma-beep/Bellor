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
  type: {
    type: DataTypes.ENUM('Basic Life Support', 'Advanced Life Support', 'Mobile ICU'),
    defaultValue: 'Basic Life Support',
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('Available', 'On Duty', 'Maintenance', 'Out of Service'),
    defaultValue: 'Available'
  },
  icon_name: {
    type: DataTypes.STRING,
    defaultValue: 'local_hospital'
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
});

module.exports = Ambulance;