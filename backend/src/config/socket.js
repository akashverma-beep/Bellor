const { Server } = require("socket.io");

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: { origin: "*" }
  });

  io.on("connection", (socket) => {
    console.log("Ambulance connected:", socket.id);

    socket.on("location:update", (data) => {
      socket.broadcast.emit("location:receive", data);
    });

    socket.on("disconnect", () => {
      console.log("Disconnected:", socket.id);
    });
  });

  io.on("connection", (socket) => {
  socket.on("join:trip", ({ tripId }) => {
    if (tripId) socket.join(`trip:${tripId}`);
  });

  socket.on("join:hospital", ({ hospitalId }) => {
    if (hospitalId) socket.join(`hospital:${hospitalId}`);
  });

  socket.on("location:update", async ({ tripId, lat, lng }) => {
    // optional: save + broadcast
    io.to(`trip:${tripId}`).emit("trip:location", { tripId, lat, lng, ts: new Date().toISOString() });
  });
});

}

module.exports = { initSocket, getIO: () => io };
