const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Patient = sequelize.define("Patient", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },

  // Ambulance mandatory
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  relative_phone: {
    type: DataTypes.STRING,
    allowNull: false
  },

  // Optional at ambulance time
  age: DataTypes.INTEGER,
  gender: DataTypes.STRING,
  symptoms: DataTypes.TEXT,

  // Hospital filled later
  diagnosis: DataTypes.TEXT,
  treatment_summary: DataTypes.TEXT,
  discharge_status: DataTypes.STRING
});

module.exports = Patient;
