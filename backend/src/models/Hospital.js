const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Hospital = sequelize.define(
  "Hospital",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    name: { type: DataTypes.STRING(150), allowNull: false },

    phone: { type: DataTypes.STRING(15), allowNull: true },

    latitude: { type: DataTypes.DECIMAL(10, 7), allowNull: true },

    longitude: { type: DataTypes.DECIMAL(10, 7), allowNull: true },

    is_registered: { type: DataTypes.BOOLEAN, defaultValue: false }
  },
  {
    tableName: "hospitals",
    freezeTableName: true,
    timestamps: true
  }
);

module.exports = Hospital;
