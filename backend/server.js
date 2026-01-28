const http = require("http");
const app = require("./src/app");
const { env } = require("./src/config/env");
const { logger } = require("./src/config/logger");
const sequelize = require("./src/config/db");
require("./src/models");

async function start() {
  try {
    
    await sequelize.connectDB();

    const server = http.createServer(app);

    server.listen(env.PORT, () => {
      logger.info(`Server running on port ${env.PORT} (${env.NODE_ENV})`);
    });
  } catch (err) {
    logger.error("Failed to start server", {
      message: err.message,
      stack: err.stack
    });
    process.exit(1);
  }
}

start();
