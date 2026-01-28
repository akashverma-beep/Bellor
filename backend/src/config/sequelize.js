
const { Sequelize } = require("sequelize");
const { env } = require("./env");
const { logger } = require("./logger");

const sequelize = new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASSWORD, {
  host: env.DB_HOST,
  port: env.DB_PORT,
  dialect: "postgres",
  logging: (msg) => logger.debug(msg),
});

async function connectSequelize() {
  await sequelize.authenticate();
  logger.info("Sequelize connected");
}

module.exports = { sequelize, connectSequelize };
