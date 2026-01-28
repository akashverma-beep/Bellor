const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Hospital = sequelize.define("Hospital", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  phone: DataTypes.STRING,
  latitude: DataTypes.DECIMAL(10, 7),
  longitude: DataTypes.DECIMAL(10, 7),
  is_registered: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
});

module.exports = Hospital;
