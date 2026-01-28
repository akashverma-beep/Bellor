const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const { env } = require("./config/env");
const { logger, morganStream } = require("./config/logger");
const { rateLimiter } = require("./middlewares/rateLimiter");
const routes = require("./routes");
const { notFound } = require("./middlewares/notFound");
const { errorHandler } = require("./middlewares/errorHandler");

const app = express();

// Trust proxy if behind load balancer (Render/NGINX)
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// CORS
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev", { stream: morganStream }));

// Rate limiting
app.use("/api", rateLimiter);

// Routes
app.use("/api", routes);

// 404 + error handler
app.use(notFound);
app.use(errorHandler);

// Avoid unused warning
logger.debug("App initialized");

module.exports = app;
