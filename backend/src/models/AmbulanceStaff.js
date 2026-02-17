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

    // denormalized user fields for quick access / reporting
    name: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    phone: {
      type: DataTypes.STRING(15),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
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
