const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { env } = require("./env");
const { User, Hospital, EmergencyTrip } = require("../models");
const { verifyTrackToken } = require("../utils/trackToken");

let io;
const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || "auth_token";

function buildCorsOrigins() {
  const raw = env.CORS_ORIGIN;
  let list = [];

  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string") {
    list = raw
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  }

  const allowAll = list.includes("*") || raw === "*" || list.length === 0 && raw === "*";
  const allowed = allowAll ? [] : list;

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

  return { allowed, allowAll, isDev, isLocalhostOrLan };
}

function readCookie(socket, name) {
  const raw = socket.handshake?.headers?.cookie || "";
  const parts = raw.split(";").map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    const [k, ...rest] = part.split("=");
    if (k === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

async function attachSocketUser(socket) {
  // ✅ token can come from:
  // 1) socket.handshake.auth.token (normal JWT)
  // 2) header: Authorization: Bearer <token>
  // 3) socket.handshake.auth.trackToken (public tracking guest)
  const trackToken = socket.handshake?.auth?.trackToken;

  if (trackToken) {
    const decoded = verifyTrackToken(trackToken);
    socket.user = {
      role: "TRACK_GUEST",
      track_trip_id: decoded.tid,
    };
    return;
  }

  const authToken =
    socket.handshake?.auth?.token ||
    (() => {
      const header = socket.handshake?.headers?.authorization || "";
      const [scheme, token] = header.split(" ");
      if (scheme === "Bearer" && token) return token;
      return null;
    })() ||
    readCookie(socket, AUTH_COOKIE_NAME);

  if (!authToken) throw new Error("Missing token");

  let decoded;
  try {
    decoded = jwt.verify(authToken, env.JWT_SECRET);
  } catch (err) {
    if (err?.name === "TokenExpiredError") throw new Error("Token expired");
    throw new Error("Unauthorized");
  }

  const dbUser = await User.findByPk(decoded.id, {
    include: [{ model: Hospital, as: "hospital", attributes: ["id", "name"] }],
  });

  if (!dbUser || dbUser.is_active === false) throw new Error("Unauthorized");

  socket.user = {
    id: dbUser.id,
    role: dbUser.role,
    hospital_id: dbUser.hospital_id || null,
  };
}

async function canJoinTrip(user, tripId) {
  // Admins can see everything
  const role = String(user?.role || "").toUpperCase();
  if (role === "TRACK_GUEST") {
    return String(user?.track_trip_id || "") === String(tripId || "");
  }
  if (role === "SUPER_ADMIN" || role === "ADMIN") return true;

  const trip = await EmergencyTrip.findByPk(tripId, {
    attributes: ["id", "hospital_id", "staff_id", "driver_id"],
  });
  if (!trip) return false;

  // hospital staff can join only their hospital trips
  if (user?.hospital_id && trip.hospital_id === user.hospital_id) return true;

  // creator staff or assigned driver can join
  if (trip.staff_id && trip.staff_id === user.id) return true;
  if (trip.driver_id && trip.driver_id === user.id) return true;

  // relative join will be handled via dedicated relative auth later
  return false;
}

function initSocket(server) {
  const { allowed, allowAll, isDev, isLocalhostOrLan } = buildCorsOrigins();

  io = new Server(server, {
    cors: {
      origin: (origin, cb) => {
        if (allowAll) return cb(null, true);
        if (!origin) return cb(null, true);

        // allow explicit list
        if (allowed.includes(origin)) return cb(null, true);

        // allow local dev / LAN
        if (isDev && isLocalhostOrLan(origin)) return cb(null, true);

        return cb(new Error("Not allowed by Socket CORS: " + origin));
      },
      credentials: true,
      methods: ["GET", "POST"],
    },
  });

  // ✅ JWT auth middleware
  io.use(async (socket, next) => {
    try {
      await attachSocketUser(socket);
      return next();
    } catch (e) {
      const err = new Error(e.message || "Unauthorized");
      err.data = { code: "AUTH_FAILED", message: err.message };
      return next(err);
    }
  });

  io.on("connection", (socket) => {
    console.log("✅ Socket connected:", socket.id, "user:", socket.user?.id);

    // Public tracking link auto-joins its trip room
    if (socket.user?.role === "TRACK_GUEST" && socket.user?.track_trip_id) {
      socket.join(`trip:${socket.user.track_trip_id}`);
    }

    // ✅ Auto-join hospital room if user belongs to a hospital
    if (socket.user?.hospital_id) {
      socket.join(`hospital:${socket.user.hospital_id}`);
    }

    // ✅ Join hospital room (restricted)
    socket.on("join:hospital", ({ hospitalId }) => {
      console.log("📌 join:hospital request", hospitalId, "by", socket.user?.id);
      const hid = String(hospitalId || "");
      if (!hid) return;

      if (socket.user?.hospital_id && String(socket.user.hospital_id) === hid) {
        socket.join(`hospital:${hid}`);
        console.log("✅ joined room:", `hospital:${hid}`);
      } else {
        console.log("⛔ join:hospital denied. user hospital:", socket.user?.hospital_id);
      }
    });

    // ✅ Join trip room (restricted)
    socket.on("join:trip", async ({ tripId }) => {
      console.log("📌 join:trip request", tripId, "by", socket.user?.id);
      const tid = String(tripId || "");
      if (!tid) return;

      const ok = await canJoinTrip(socket.user, tid);
      if (!ok) return console.log("⛔ join:trip denied");

      socket.join(`trip:${tid}`);
      console.log("✅ joined room:", `trip:${tid}`);
    });

    // ✅ Location update: broadcast to trip room (DB save should be throttled in REST/controller)
    socket.on("location:update", async ({ tripId, lat, lng }) => {
      if (socket.user?.role === "TRACK_GUEST") return; // read-only
      const tid = String(tripId || "");
      if (!tid) return;

      // Only allow if the user is allowed to join this trip
      const ok = await canJoinTrip(socket.user, tid);
      if (!ok) return;

      io.to(`trip:${tid}`).emit("trip:location", {
        tripId: tid,
        lat: Number(lat),
        lng: Number(lng),
        ts: new Date().toISOString(),
      });
    });

    socket.on("disconnect", () => {
      console.log("❌ Socket disconnected:", socket.id);
    });
  });

  return io;
}

module.exports = { initSocket, getIO: () => io };
