const { env } = require("./env");
const { logger } = require("./logger");

function checkAlerts() {
  const provider = (env.ALERT_PROVIDER || "TWILIO").toUpperCase();
  if (provider === "TWILIO") {
    const missing = [
      { key: "TWILIO_ACCOUNT_SID", val: env.TWILIO_ACCOUNT_SID },
      { key: "TWILIO_AUTH_TOKEN", val: env.TWILIO_AUTH_TOKEN },
      { key: "TWILIO_PHONE_FROM", val: env.TWILIO_PHONE_FROM },
    ].filter((x) => !x.val);
    if (missing.length) {
      logger.warn(
        `Alerting disabled: missing ${missing.map((x) => x.key).join(", ")}. Unknown-hospital SMS/voice will NOT fire.`
      );
      return false;
    }
    logger.info("Alert provider: Twilio ready");
    return true;
  }

  if (provider === "EXOTEL") {
    const missing = [
      { key: "EXOTEL_SID", val: env.EXOTEL_SID },
      { key: "EXOTEL_TOKEN", val: env.EXOTEL_TOKEN },
      { key: "EXOTEL_FROM", val: env.EXOTEL_FROM },
    ].filter((x) => !x.val);
    if (missing.length) {
      logger.warn(
        `Alerting disabled: missing ${missing.map((x) => x.key).join(", ")}. Unknown-hospital SMS will NOT fire.`
      );
      return false;
    }
    logger.info("Alert provider: Exotel ready (SMS)");
    return true;
  }

  logger.warn(`Alert provider ${provider} is not supported; alerts disabled`);
  return false;
}

function checkMaps() {
  if (!env.GOOGLE_MAPS_KEY) {
    logger.warn("GOOGLE_MAPS_API_KEY missing; Places/nearby hospital fallback may not work");
    return false;
  }
  return true;
}

function runStartupChecks() {
  checkAlerts();
  checkMaps();
}

module.exports = { runStartupChecks };
