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

  CORS_ORIGIN: process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map(s => s.trim())
  : ["http://localhost:3000"],

  REQUIRE_HTTPS: String(process.env.REQUIRE_HTTPS || "").toLowerCase() === "true",

  DB_HOST: required("DB_HOST"),
  DB_PORT: parseInt(process.env.DB_PORT || "5432", 10),
  DB_NAME: required("DB_NAME"),
  DB_USER: required("DB_USER"),
  DB_PASSWORD: required("DB_PASSWORD"),
  DB_SSL: process.env.DB_SSL,
  DB_SSL_REJECT_UNAUTHORIZED: process.env.DB_SSL_REJECT_UNAUTHORIZED,

  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10),
  RATE_LIMIT_MAX: parseInt(process.env.RATE_LIMIT_MAX || "200", 10),

  LOG_LEVEL: process.env.LOG_LEVEL || "info",

  JWT_SECRET: required("JWT_SECRET"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  BCRYPT_SALT_ROUNDS: parseInt(process.env.BCRYPT_SALT_ROUNDS || "10", 10),
  COOKIE_SECURE: String(process.env.COOKIE_SECURE || "").toLowerCase() === "true",
  COOKIE_SAMESITE: process.env.COOKIE_SAMESITE || "",
  COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || "",

  TRACK_BASE_URL: process.env.TRACK_BASE_URL || "",
  TRACK_TOKEN_SECRET: process.env.TRACK_TOKEN_SECRET || process.env.JWT_SECRET,
  TRACK_TOKEN_TTL_SEC: parseInt(process.env.TRACK_TOKEN_TTL_SEC || "7200", 10),

  ALERT_PROVIDER: (process.env.ALERT_PROVIDER || "TWILIO").toUpperCase(),

  // Twilio / WhatsApp / Voice
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || "",
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || "",
  TWILIO_PHONE_FROM: process.env.TWILIO_PHONE_FROM || "",
  // support either TWILIO_WHATSAPP_FROM or legacy TWILIO_FROM_WHATSAPP
  TWILIO_WHATSAPP_FROM: process.env.TWILIO_WHATSAPP_FROM || process.env.TWILIO_FROM_WHATSAPP || "",
  PHONE_DEFAULT_COUNTRY: process.env.PHONE_DEFAULT_COUNTRY || "91",
  SMS_ENABLED: process.env.SMS_ENABLED || "true",

  // Exotel (optional provider for India)
  EXOTEL_SID: process.env.EXOTEL_SID || process.env.EXOTEL_API_KEY || "",
  EXOTEL_TOKEN: process.env.EXOTEL_TOKEN || process.env.EXOTEL_API_TOKEN || "",
  EXOTEL_FROM: process.env.EXOTEL_FROM || "",
  EXOTEL_DOMAIN: process.env.EXOTEL_DOMAIN || "api.exotel.com",

  // Google Maps / Places
  GOOGLE_MAPS_KEY: process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_KEY || "",
  GOOGLE_PLACES_API_KEY: process.env.GOOGLE_PLACES_API_KEY || "",
  GOOGLE_PLACES_LANG: process.env.GOOGLE_PLACES_LANG || "en",
  GOOGLE_PLACES_REGION: process.env.GOOGLE_PLACES_REGION || "IN",

  // Status labels (kept configurable but defaulted)
  AMBULANCE_STATUS_ON_DUTY: process.env.AMBULANCE_STATUS_ON_DUTY || "On Duty",
  AMBULANCE_STATUS_AVAILABLE: process.env.AMBULANCE_STATUS_AVAILABLE || "Available",
  DRIVER_STATUS_ON_DUTY: process.env.DRIVER_STATUS_ON_DUTY || "On Duty",
  DRIVER_STATUS_AVAILABLE: process.env.DRIVER_STATUS_AVAILABLE || "Available",

};

module.exports = { env };
