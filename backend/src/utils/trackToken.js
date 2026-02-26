const jwt = require("jsonwebtoken");
const { env } = require("../config/env");

const TRACK_SECRET = env.TRACK_TOKEN_SECRET || env.JWT_SECRET;
const TTL_SEC = Number(env.TRACK_TOKEN_TTL_SEC || 7200); // default 2h

function signTrackToken(tripId) {
  if (!tripId) throw new Error("tripId required for track token");
  return jwt.sign({ tid: tripId, scope: "TRACK" }, TRACK_SECRET, {
    expiresIn: `${TTL_SEC}s`,
  });
}

function verifyTrackToken(token) {
  const decoded = jwt.verify(token, TRACK_SECRET);
  if (decoded.scope !== "TRACK" || !decoded.tid) {
    throw new Error("Invalid tracking token");
  }
  return decoded;
}

module.exports = { signTrackToken, verifyTrackToken };
