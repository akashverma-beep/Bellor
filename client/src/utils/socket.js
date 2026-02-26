import { io } from "socket.io-client";

const envSocket = process.env.REACT_APP_SOCKET_URL;

const defaultSocket = (() => {
  if (typeof window === "undefined") return "http://localhost:5000";
  const { protocol, host, hostname } = window.location;
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
  if (isLocal) return "http://localhost:5000";
  const scheme = protocol === "https:" ? "wss:" : "ws:";
  return `${scheme}//${host}`;
})();

const SOCKET_URL = envSocket ? envSocket : defaultSocket;

export const createSocket = (token) => {
  return io(SOCKET_URL, {
    auth: token ? { token } : undefined,
    withCredentials: true,
    transports: ["websocket"],
    autoConnect: true,
    reconnection: true,
    reconnectionDelay: 500,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 10,
  });
};

export const createTrackingSocket = (trackToken) => {
  return io(SOCKET_URL, {
    auth: trackToken ? { trackToken } : {},
    transports: ["websocket"],
    autoConnect: true,
    reconnection: true,
  });
};
