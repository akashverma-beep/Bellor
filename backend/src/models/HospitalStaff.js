const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const HospitalStaff = sequelize.define(
  "HospitalStaff",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    user_id: { type: DataTypes.UUID, allowNull: false, unique: true },

    hospital_id: { type: DataTypes.UUID, allowNull: true },

    // denormalized user fields for quick access / reporting
    name: { type: DataTypes.STRING(100), allowNull: true },
    phone: { type: DataTypes.STRING(15), allowNull: true },
    email: { type: DataTypes.STRING(100), allowNull: true },
    is_active: { type: DataTypes.BOOLEAN, allowNull: true },

    designation: { type: DataTypes.STRING(100), allowNull: true },
    department: { type: DataTypes.STRING(100), allowNull: true },
    shift_type: { type: DataTypes.STRING(50), allowNull: true },
  },
  {
    tableName: "hospital_staff",
    freezeTableName: true,
    timestamps: true,
  }
);

module.exports = HospitalStaff;
