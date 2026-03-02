const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");

const { env } = require("./config/env");
const { logger, morganStream } = require("./config/logger");
const { rateLimiter } = require("./middlewares/rateLimiter");
const { enforceHttps } = require("./middlewares/enforceHttps");
const { setupSwagger } = require("./config/swagger");
const routes = require("./routes");
const { notFound } = require("./middlewares/notFound");
const { errorHandler } = require("./middlewares/errorHandler");

const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(enforceHttps);


const allowedOrigins = Array.isArray(env.CORS_ORIGIN) ? env.CORS_ORIGIN : [];

const isDev = env.NODE_ENV !== "production";
const isLocalhostOrLan = (origin) => {
  try {
    const u = new URL(origin);
    const h = u.hostname;
    return (
      h === "localhost" ||
      h === "127.0.0.1" ||
      h.startsWith("192.168.") ||
      h.startsWith("10.") ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(h)
    );
  } catch {
    return false;
  }
};

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);

      if (isDev && isLocalhostOrLan(origin)) return cb(null, true);

      return cb(new Error("Not allowed by CORS: " + origin));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.options(/.*/, cors());


app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(
  morgan(env.NODE_ENV === "production" ? "combined" : "dev", {
    stream: morganStream,
  })
);

app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

setupSwagger(app);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Bellor Backend API is running ✅",
    env: env.NODE_ENV,
  });
});

app.get("/api/health", (req, res) => {
  res.json({ success: true, status: "ok" });
});

app.use("/api", rateLimiter);
app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

logger.debug("App initialized");

module.exports = app;
