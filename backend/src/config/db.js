// src/config/db.js
const { Sequelize } = require("sequelize");
const { env } = require("./env");
const { logger } = require("./logger");

const useSSL = String(env.DB_SSL || "").toLowerCase() === "true";
const rejectUnauthorized =
  String(env.DB_SSL_REJECT_UNAUTHORIZED || "").toLowerCase() === "true";

const sequelize = new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASSWORD, {
  host: env.DB_HOST,
  port: Number(env.DB_PORT || 5432),
  dialect: "postgres",
  logging: (msg) => logger.debug(msg),

  // ✅ Required for Supabase (especially with pooler)
  dialectOptions: useSSL
    ? {
        ssl: {
          require: true,
          rejectUnauthorized,
        },
      }
    : {},

  define: {
    freezeTableName: true,
    schema: "public",
  },
});

sequelize.connectDB = async () => {
  await sequelize.authenticate();
  logger.info("Sequelize DB connected");
};

module.exports = sequelize;
