/* Sequelize CLI configuration for migrations */
require("dotenv").config({ path: process.env.DOTENV_CONFIG_PATH || ".env" });

function baseConfig() {
  const useSSL = String(process.env.DB_SSL || "").toLowerCase() === "true";
  const rejectUnauthorized =
    String(process.env.DB_SSL_REJECT_UNAUTHORIZED || "").toLowerCase() === "true";

  const dialectOptions = useSSL
    ? {
        ssl: {
          require: true,
          rejectUnauthorized,
        },
      }
    : {};

  return {
    username: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || null,
    database: process.env.DB_NAME || "bellor_db",
    host: process.env.DB_HOST || "127.0.0.1",
    port: parseInt(process.env.DB_PORT || "5432", 10),
    dialect: "postgres",
    logging: false,
    dialectOptions,
  };
}

module.exports = {
  development: baseConfig(),
  test: baseConfig(),
  production: baseConfig(),
};
