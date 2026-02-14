const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");

const { env } = require("./config/env");
const { logger, morganStream } = require("./config/logger");
const { rateLimiter } = require("./middlewares/rateLimiter");
const routes = require("./routes");
const { notFound } = require("./middlewares/notFound");
const { errorHandler } = require("./middlewares/errorHandler");

const app = express();

app.set("trust proxy", 1);
app.use(helmet());

app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(
  morgan(env.NODE_ENV === "production" ? "combined" : "dev", {
    stream: morganStream,
  })
);

// ✅ Root route (browser test)
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Bellor Backend API is running ✅",
    env: env.NODE_ENV,
  });
});

// ✅ Health check (useful for frontend/server monitoring)
app.get("/api/health", (req, res) => {
  res.json({ success: true, status: "ok" });
});

// API routes + limiter
app.use("/api", rateLimiter);
app.use("/api", routes);

// Error middlewares (keep LAST)
app.use(notFound);
app.use(errorHandler);

app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

logger.debug("App initialized");

module.exports = app;
