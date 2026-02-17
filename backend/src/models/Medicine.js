const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Medicine = sequelize.define(
  "Medicine",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    brand_name: { type: DataTypes.TEXT, allowNull: false },
    generic_name: { type: DataTypes.TEXT },
    composition: { type: DataTypes.TEXT },

    form: { type: DataTypes.TEXT },
    strength: { type: DataTypes.TEXT },
    route: { type: DataTypes.TEXT },

    manufacturer: { type: DataTypes.TEXT },
    mrp: { type: DataTypes.DECIMAL(10, 2) },

    is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  {
    tableName: "medicines",
    freezeTableName: true,
    timestamps: false, 
  }
);

module.exports = Medicine;
