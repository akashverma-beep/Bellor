const dotenv = require("dotenv");
dotenv.config();

function required(key) {
  const val = process.env[key];
  if (!val) {
    throw new Error(`Missing required env: ${key}`);
  }
  return val;
}

const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: parseInt(process.env.PORT || "5000", 10),

  CORS_ORIGIN: process.env.CORS_ORIGIN || "*",

  DB_HOST: required("DB_HOST"),
  DB_PORT: parseInt(process.env.DB_PORT || "5432", 10),
  DB_NAME: required("DB_NAME"),
  DB_USER: required("DB_USER"),
  DB_PASSWORD: required("DB_PASSWORD"),

  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10),
  RATE_LIMIT_MAX: parseInt(process.env.RATE_LIMIT_MAX || "200", 10),

  LOG_LEVEL: process.env.LOG_LEVEL || "info",

  JWT_SECRET: required("JWT_SECRET"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  BCRYPT_SALT_ROUNDS: parseInt(process.env.BCRYPT_SALT_ROUNDS || "10", 10),
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || "",
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || "",
  TWILIO_PHONE_FROM: process.env.TWILIO_PHONE_FROM || "",
  TWILIO_WHATSAPP_FROM: process.env.TWILIO_WHATSAPP_FROM || "",
  GOOGLE_MAPS_KEY: process.env.GOOGLE_MAPS_KEY || "",
  TRACK_BASE_URL: process.env.TRACK_BASE_URL || "",

};

module.exports = { env };
