const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const User = sequelize.define("User", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: DataTypes.STRING,
  phone: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: false
  },
  email: DataTypes.STRING,
  role: {
    type: DataTypes.ENUM(
      "AMBULANCE_STAFF",
      "RELATIVE",
      "HOSPITAL_ADMIN",
      "DOCTOR",
      "SUPER_ADMIN"
    ),
    allowNull: false
  },
  password_hash: DataTypes.TEXT,
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});

module.exports = User;
