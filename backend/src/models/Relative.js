const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Relative = sequelize.define(
  "Relative",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    user_id: { type: DataTypes.UUID, allowNull: false, unique: true },

    // denormalized user fields for quick access / reporting (new schema)
    relative_name: { type: DataTypes.STRING(100), allowNull: true },
    relative_mobile_no: { type: DataTypes.STRING(15), allowNull: true },
    email: { type: DataTypes.STRING(100), allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, allowNull: true },

    // backward-compat virtuals (old code may still set name/phone)
    name: {
      type: DataTypes.VIRTUAL,
      get() { return this.getDataValue("relative_name"); },
      set(value) { this.setDataValue("relative_name", value); },
    },
    phone: {
      type: DataTypes.VIRTUAL,
      get() { return this.getDataValue("relative_mobile_no"); },
      set(value) { this.setDataValue("relative_mobile_no", value); },
    },

    patient_name: { type: DataTypes.STRING(100), allowNull: true },
    patient_mobile_no: { type: DataTypes.STRING(15), allowNull: true },
    address: { type: DataTypes.TEXT, allowNull: true },
    relation_type: { type: DataTypes.STRING(50), allowNull: true },
  },
  {
    tableName: "relatives",
    freezeTableName: true,
    timestamps: true,
  }
);

module.exports = Relative;
