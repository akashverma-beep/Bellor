const Twilio = require("twilio");
const axios = require("axios");
const { env } = require("../config/env");

const twClient = env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN ?
  Twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN) : null;

async function sendSms(to, body) {
  if (!twClient) return false;
  try {
    await twClient.messages.create({ from: env.TWILIO_PHONE_FROM, to, body });
    return true;
  } catch (err) {
    console.error("SMS send error:", err.message);
    return false;
  }
}

async function sendWhatsapp(to, body) {
  if (!twClient) return false;
  try {
    await twClient.messages.create({ from: `whatsapp:${env.TWILIO_WHATSAPP_FROM}`, to: `whatsapp:${to}`, body });
    return true;
  } catch (err) {
    console.error("WhatsApp send error:", err.message);
    return false;
  }
}

async function voiceCall(to, twiml) {
  if (!twClient) return false;
  try {
    await twClient.calls.create({ from: env.TWILIO_PHONE_FROM, to, twiml });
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

module.exports = { sendSms, sendWhatsapp, voiceCall, placesNearby };
