const { DataTypes } = require("sequelize");
const bcrypt = require("bcrypt");
const { env } = require("../config/env");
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
  password_hash: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});

// instance method
User.prototype.verifyPassword = function (plain) {
  return bcrypt.compare(plain, this.password_hash);
};

// hooks
User.beforeCreate(async (user) => {
  const rounds = env.BCRYPT_SALT_ROUNDS;
  user.password_hash = await bcrypt.hash(user.password_hash, rounds);
});

User.beforeUpdate(async (user) => {
  if (user.changed("password_hash")) {
    const rounds = env.BCRYPT_SALT_ROUNDS;
    user.password_hash = await bcrypt.hash(user.password_hash, rounds);
  }
});

module.exports = User;
