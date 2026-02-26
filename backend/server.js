const http = require("http");
const app = require("./src/app");
const { env } = require("./src/config/env");
const { logger } = require("./src/config/logger");
const sequelize = require("./src/config/db");
const { initSocket } = require("./src/config/socket");
const { runStartupChecks } = require("./src/config/startupChecks");

// Load all models
require("./src/models");

async function start() {
  try {
    runStartupChecks();

    // Connect database
    await sequelize.connectDB();
    logger.info("✅ Database connected successfully");

    // Create HTTP server
    const server = http.createServer(app);

    // ✅ Init Socket.IO and attach to express app (controllers use req.app.get("io"))
    const io = initSocket(server);
    app.set("io", io);

    server.listen(env.PORT, "0.0.0.0", () => {
      logger.info(
        `🚀 Server running on http://localhost:${env.PORT} (${env.NODE_ENV})`
      );
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      try {
        logger.info(`🛑 ${signal} received. Shutting down gracefully...`);

        // close http server
        server.close(async () => {
          try {
            await sequelize.close();
            logger.info("✅ DB connection closed");
          } catch (e) {
            logger.error("❌ Error while closing DB", { message: e.message });
          } finally {
            process.exit(0);
          }
        });

        // fallback force exit if server doesn't close
        setTimeout(() => {
          logger.error("⚠️ Force exiting after timeout...");
          process.exit(1);
        }, 10000);
      } catch (e) {
        logger.error("❌ Shutdown error", { message: e.message, stack: e.stack });
        process.exit(1);
      }
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (err) {
    logger.error("❌ Failed to start server", {
      message: err.message,
      stack: err.stack,
    });
    process.exit(1);
  }
}

start();
