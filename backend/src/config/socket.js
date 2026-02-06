// src/config/socket.js
const { Server } = require("socket.io");
const { EmergencyTrip, GPSLog, Patient } = require("../models");

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: "*", // prod me env.CORS_ORIGIN use karna
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("🟢 Socket connected:", socket.id);

    // ✅ Join rooms
    socket.on("join:trip", ({ tripId }) => {
      if (!tripId) return;
      socket.join(`trip:${tripId}`);
    });

    socket.on("join:hospital", ({ hospitalId }) => {
      if (!hospitalId) return;
      socket.join(`hospital:${hospitalId}`);
    });

    socket.on("join:relative", ({ phone }) => {
      if (!phone) return;
      socket.join(`relative:${phone}`);
    });

    // ✅ Ambulance sends live location
    // payload: { tripId, lat, lng }
    socket.on("location:update", async (payload, ack) => {
      try {
        const tripId = payload?.tripId;
        const lat = Number(payload?.lat);
        const lng = Number(payload?.lng);

        if (!tripId || !Number.isFinite(lat) || !Number.isFinite(lng)) {
          if (ack) ack({ ok: false, message: "tripId/lat/lng required" });
          return;
        }

        // 1) Save GPS log (✅ only fields that exist in your model/table)
        await GPSLog.create({
          trip_id: tripId,
          latitude: lat,
          longitude: lng,
        });

        // 2) Read trip -> hospital + relative phone
        // NOTE: include alias safe: try as "patient"; if your association name differs,
        // it will still not crash due to optional chaining.
        const trip = await EmergencyTrip.findByPk(tripId, {
          attributes: ["id", "hospital_id", "patient_id", "status", "emergency_level"],
          include: [
            {
              model: Patient,
              as: "patient", // if your association uses different alias, change here
              attributes: ["relative_phone"],
              required: false,
            },
          ],
        });

        // 3) Always emit to trip room
        const livePayload = {
          tripId,
          lat,
          lng,
          ts: Date.now(),
        };

        io.to(`trip:${tripId}`).emit("location:live", livePayload);

        // 4) Emit to hospital room
        if (trip?.hospital_id) {
          io.to(`hospital:${trip.hospital_id}`).emit("location:live", {
            ...livePayload,
            emergencyLevel: trip.emergency_level ?? null,
            status: trip.status ?? null,
          });
        }

        // 5) Emit to relative room (by phone)
        const relPhone = trip?.patient?.relative_phone;
        if (relPhone) {
          io.to(`relative:${relPhone}`).emit("location:live", {
            ...livePayload,
            emergencyLevel: trip?.emergency_level ?? null,
            status: trip?.status ?? null,
          });
        }

        if (ack) ack({ ok: true });
      } catch (err) {
        console.error("❌ location:update error:", err);
        if (ack) ack({ ok: false, message: "server error" });
      }
    });

    // ✅ Trip status update (optional)
    // payload: { tripId, status }
    socket.on("trip:status", async (payload, ack) => {
      try {
        const tripId = payload?.tripId;
        const status = payload?.status;

        if (!tripId || !status) {
          if (ack) ack({ ok: false, message: "tripId/status required" });
          return;
        }

        await EmergencyTrip.update({ status }, { where: { id: tripId } });

        io.to(`trip:${tripId}`).emit("trip:status", { tripId, status });

        // also notify hospital + relative
        const trip = await EmergencyTrip.findByPk(tripId, {
          attributes: ["hospital_id"],
          include: [
            {
              model: Patient,
              as: "patient", // same note: alias should match association
              attributes: ["relative_phone"],
              required: false,
            },
          ],
        });

        if (trip?.hospital_id) {
          io.to(`hospital:${trip.hospital_id}`).emit("trip:status", { tripId, status });
        }

        const relPhone = trip?.patient?.relative_phone;
        if (relPhone) {
          io.to(`relative:${relPhone}`).emit("trip:status", { tripId, status });
        }

        if (ack) ack({ ok: true });
      } catch (err) {
        console.error("❌ trip:status error:", err);
        if (ack) ack({ ok: false, message: "server error" });
      }
    });

    socket.on("disconnect", () => {
      console.log("🔴 Socket disconnected:", socket.id);
    });
  });

  return io;
}

function getIO() {
  if (!io) throw new Error("Socket.IO not initialized. Call initSocket(server) first.");
  return io;
}

module.exports = { initSocket, getIO };
