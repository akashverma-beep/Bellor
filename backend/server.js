const http = require("http");
const app = require("./src/app");
const { env } = require("./src/config/env");
const { logger } = require("./src/config/logger");
const sequelize = require("./src/config/db");
const { initSocket } = require("./src/config/socket");


// Load all models
require("./src/models");

async function start() {
  try {
    // Connect database
    await sequelize.connectDB();
    logger.info("Database connected successfully");

    // Create HTTP server
    const server = http.createServer(app);
    initSocket(server);


    server.listen(env.PORT, "0.0.0.0", () => {
      logger.info(
        `🚀 Server running on http://localhost:${env.PORT} (${env.NODE_ENV})`
      );
    });

    // Graceful shutdown
    process.on("SIGTERM", async () => {
      logger.info("SIGTERM received. Shutting down gracefully...");
      await sequelize.close();
      server.close(() => {
        process.exit(0);
      });
    });

  } catch (err) {
    logger.error("❌ Failed to start server", {
      message: err.message,
      stack: err.stack
    });
    process.exit(1);
  }
}

start();
