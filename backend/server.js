const http = require("http");
const app = require("./src/app");
const { env } = require("./src/config/env");
const { logger } = require("./src/config/logger");
const sequelize = require("./src/config/db");
const { initSocket } = require("./src/config/socket");

// ✅ Load all models (associations)
require("./src/models");

let server; // so we can close on shutdown

async function start() {
  try {
    // ✅ Connect database
    await sequelize.connectDB();
    logger.info("✅ Database connected successfully");

    // ✅ Create HTTP server
    server = http.createServer(app);

    // ✅ Improve timeouts (helps sockets + reverse proxy setups)
    server.keepAliveTimeout = 65 * 1000; // 65s
    server.headersTimeout = 70 * 1000;   // must be > keepAliveTimeout

    // ✅ Init Socket.IO
    initSocket(server);
    logger.info("✅ Socket.IO initialized");

    // ✅ Start server
    const host = env.HOST || "0.0.0.0";
    const port = env.PORT || 5000;

    server.listen(port, host, () => {
      logger.info(`🚀 Server running on http://localhost:${port} (${env.NODE_ENV})`);
    });

    // ✅ Graceful shutdown function
    const shutdown = async (signal) => {
      try {
        logger.info(`${signal} received. Shutting down gracefully...`);

        // Stop accepting new connections
        if (server) {
          await new Promise((resolve) => server.close(resolve));
          logger.info("✅ HTTP server closed");
        }

        // Close DB
        await sequelize.close();
        logger.info("✅ Database connection closed");

        process.exit(0);
      } catch (err) {
        logger.error("❌ Error during shutdown", { message: err.message, stack: err.stack });
        process.exit(1);
      }
    };

    // ✅ Handle termination signals
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    // ✅ Catch unhandled promise rejections
    process.on("unhandledRejection", (reason) => {
      logger.error("❌ Unhandled Rejection", { reason });
    });

    // ✅ Catch uncaught exceptions
    process.on("uncaughtException", (err) => {
      logger.error("❌ Uncaught Exception", { message: err.message, stack: err.stack });
      // optional: shutdown server if needed
      // process.exit(1);
    });

  } catch (err) {
    logger.error("❌ Failed to start server", {
      message: err.message,
      stack: err.stack,
    });
    process.exit(1);
  }
}

start();
