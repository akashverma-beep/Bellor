const Twilio = require("twilio");
const axios = require("axios");
const { env } = require("../config/env");

const ALERT_PROVIDER = (env.ALERT_PROVIDER || "TWILIO").toUpperCase();

const hasTwilio =
  Boolean(env.TWILIO_ACCOUNT_SID) &&
  Boolean(env.TWILIO_AUTH_TOKEN) &&
  Boolean(env.TWILIO_PHONE_FROM);
const twClient = hasTwilio ? Twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN) : null;

const hasExotel =
  ALERT_PROVIDER === "EXOTEL" &&
  Boolean(env.EXOTEL_SID) &&
  Boolean(env.EXOTEL_TOKEN) &&
  Boolean(env.EXOTEL_FROM);

function normalizeE164(raw) {
  if (!raw) return null;
  // strip leading whatsapp: if present
  const cleaned = String(raw).trim().replace(/^whatsapp:/i, "");
  const s = cleaned;

  // keep leading + if provided
  if (s.startsWith("+")) {
    const clean = `+${s.replace(/[^0-9]/g, "")}`;
    return /^\+\d{10,15}$/.test(clean) ? clean : null;
  }

  // remove all non-digits
  const digits = s.replace(/\D/g, "");
  if (!digits.length) return null;

  // drop leading 0s
  const noZero = digits.replace(/^0+/, "");
  const cc = String(env.PHONE_DEFAULT_COUNTRY || "91").replace(/\D/g, "");
  const candidate = `+${cc}${noZero}`;
  return /^\+\d{10,15}$/.test(candidate) ? candidate : null;
}

function normalizeWhatsAppFrom(fromNumber) {
  const e164 = normalizeE164(fromNumber);
  return e164 ? `whatsapp:${e164}` : null;
}

function maskPhone(num) {
  if (!num) return "";
  const s = String(num);
  if (s.length <= 4) return "***" + s;
  return `${s.slice(0, 2)}***${s.slice(-2)}`;
}

// ---------- Exotel helpers ----------
async function exotelRequest(endpoint, params) {
  if (!hasExotel) {
    console.warn("Exotel request skipped: missing credentials");
    return null;
  }

  const url = `https://${env.EXOTEL_DOMAIN}/v1/Accounts/${env.EXOTEL_SID}/${endpoint}`;
  try {
    const res = await axios.post(url, new URLSearchParams(params).toString(), {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      auth: { username: env.EXOTEL_SID, password: env.EXOTEL_TOKEN },
      timeout: 10000,
    });
    return res.data;
  } catch (err) {
    console.error("Exotel request error:", err?.response?.data || err.message);
    return null;
  }
}

async function sendSmsExotel(to, body) {
  const dest = normalizeE164(to);
  const from = normalizeE164(env.EXOTEL_FROM);
  if (!dest || !from) {
    console.error("Exotel SMS error: invalid to/from", { to, from: env.EXOTEL_FROM });
    return false;
  }
  const data = await exotelRequest("Sms/send", {
    From: from.replace("+", ""),
    To: dest.replace("+", ""),
    Body: body,
  });
  if (!data) return false;
  console.info("SMS sent via Exotel", { to: maskPhone(dest) });
  return true;
}

async function sendSms(to, body) {
  if (ALERT_PROVIDER === "EXOTEL") {
    return sendSmsExotel(to, body);
  }
  if (!twClient) {
    console.warn("SMS send skipped: Twilio is not configured");
    return false;
  }
  if (String(env.SMS_ENABLED || "true").toLowerCase() !== "true") {
    console.info("SMS send skipped (SMS_ENABLED=false)");
    return false; // SMS temporarily disabled
  }
  const dest = normalizeE164(to);
  if (!dest) {
    console.error("SMS send error: invalid destination", to);
    return false;
  }
  const from = normalizeE164(env.TWILIO_PHONE_FROM);
  if (!from) {
    console.error("SMS send error: invalid TWILIO_PHONE_FROM");
    return false;
  }
  try {
    const msg = await twClient.messages.create({ from, to: dest, body });
    console.info("SMS sent", { to: maskPhone(dest), sid: msg?.sid });
    return true;
  } catch (err) {
    console.error("SMS send error:", err.message);
    return false;
  }
}

async function sendWhatsapp(to, body) {
  if (!twClient) {
    console.warn("WhatsApp send skipped: Twilio is not configured");
    return false;
  }
  const dest = normalizeE164(to);
  const from = normalizeWhatsAppFrom(env.TWILIO_WHATSAPP_FROM);
  if (!dest) {
    console.error("WhatsApp send error: invalid destination", to);
    return false;
  }
  if (!from) {
    console.error("WhatsApp send error: invalid TWILIO_WHATSAPP_FROM");
    return false;
  }
  try {
    const msg = await twClient.messages.create({
      from,
      to: `whatsapp:${dest}`,
      body,
    });
    console.info("WhatsApp sent", { to: maskPhone(dest), sid: msg?.sid });
    return true;
  } catch (err) {
    console.error("WhatsApp send error:", err.message);
    return false;
  }
}

async function voiceCall(to, twiml) {
  if (ALERT_PROVIDER === "EXOTEL") {
    console.warn("Voice call via Exotel not implemented in this build; please use Twilio");
    return false;
  }
  if (!twClient) {
    console.warn("Voice call skipped: Twilio is not configured");
    return false;
  }
  const dest = normalizeE164(to);
  const from = normalizeE164(env.TWILIO_PHONE_FROM);
  if (!dest) {
    console.error("Voice call error: invalid destination", to);
    return false;
  }
  if (!from) {
    console.error("Voice call error: invalid TWILIO_PHONE_FROM");
    return false;
  }
  try {
    const call = await twClient.calls.create({ from, to: dest, twiml });
    console.info("Voice call placed", { to: maskPhone(dest), sid: call?.sid });
    return true;
  } catch (err) {
    console.error("Voice call error:", err.message);
    return false;
  }
}

// Google Places Nearby Search - returns array of places with location and name
async function placesNearby(lat, lng, radius = 5000, type = "hospital") {
  if (!env.GOOGLE_MAPS_KEY) return [];
  try {
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json`;
    const res = await axios.get(url, {
      params: {
        key: env.GOOGLE_MAPS_KEY,
        location: `${lat},${lng}`,
        radius,
        type,
      },
    });
    return res.data.results || [];
  } catch (err) {
    console.error("Places API error:", err.message);
    return [];
  }
}

module.exports = { sendSms, sendWhatsapp, voiceCall, placesNearby, normalizeE164 };
