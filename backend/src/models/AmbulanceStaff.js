const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const AmbulanceStaff = sequelize.define(
  "AmbulanceStaff",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
    },

    ambulance_id: {
      type: DataTypes.UUID,
      allowNull: true,
    },

    designation: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },

    license_number: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },

    shift_type: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
  },
  {
    tableName: "ambulance_staff",
    freezeTableName: true,

    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  }
);

module.exports = AmbulanceStaff;
