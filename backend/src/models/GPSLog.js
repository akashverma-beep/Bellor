const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const GPSLog = sequelize.define(
  "GPSLog",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    trip_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    latitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: false,
    },

    longitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: false,
    },
  },
  {
    tableName: "gps_logs",
    freezeTableName: true,
    timestamps: true,
    updatedAt: false, // table has only createdAt
  }
);

module.exports = GPSLog;
