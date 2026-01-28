const http = require("http");
const app = require("./src/app");
const { env } = require("./src/config/env");
const { logger } = require("./src/config/logger");
const sequelize = require("./src/config/db");
const { connectDB } = require("./src/config/db");
require("./src/models"); // important: loads models + associations

async function start() {
  try {
    await connectDB();

    if (env.NODE_ENV !== "production") {
      await sequelize.sync({ alter: true });
      logger.info("✅ Sequelize synced (alter=true)");
    }

    const server = http.createServer(app);

    server.listen(env.PORT, () => {
      logger.info(`Server running on port ${env.PORT} (${env.NODE_ENV})`);
    });
  } catch (err) {
    logger.error("Failed to start server", { message: err.message, stack: err.stack });
    process.exit(1);
  }
}

start();
