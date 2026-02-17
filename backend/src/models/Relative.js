const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Relative = sequelize.define(
  "Relative",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    user_id: { type: DataTypes.UUID, allowNull: false, unique: true },

    address: { type: DataTypes.TEXT, allowNull: true },
    relation_type: { type: DataTypes.STRING(50), allowNull: true },
    emergency_contact: { type: DataTypes.STRING(15), allowNull: true },
  },
  {
    tableName: "relatives",
    freezeTableName: true,
    timestamps: true,
  }
);

module.exports = Relative;
