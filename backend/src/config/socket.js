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
}

module.exports = { initSocket, getIO: () => io };
