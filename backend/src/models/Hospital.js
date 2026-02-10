const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Hospital = sequelize.define(
  "Hospital",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    name: { type: DataTypes.STRING(150), allowNull: false },

    phone: { type: DataTypes.STRING(20), allowNull: true },

    latitude: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
    longitude: { type: DataTypes.DECIMAL(10, 7), allowNull: true },

    is_registered: { type: DataTypes.BOOLEAN, defaultValue: false },
    address: { type: DataTypes.TEXT, allowNull: true },


    // ✅ NEW: Google places mapping
    google_place_id: { type: DataTypes.STRING(150), allowNull: true, unique: true },

    // ✅ NEW: DB / GOOGLE
    source: {
      type: DataTypes.ENUM("DB", "GOOGLE"),
      allowNull: false,
      defaultValue: "DB",
    },

    // ✅ NEW: Google metadata (optional but useful for sorting)
    rating: { type: DataTypes.DECIMAL(3, 2), allowNull: true },
    user_rating_count: { type: DataTypes.INTEGER, allowNull: true },
  },
  {
    tableName: "hospitals",
    freezeTableName: true,
    timestamps: true,
  }
);

module.exports = Hospital;
