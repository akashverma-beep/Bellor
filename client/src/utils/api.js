import axios from "axios";

// Prefer explicit env override; otherwise use same-origin to avoid mixed content.
const envApi = process.env.REACT_APP_API_URL;
const defaultApi = (() => {
  if (typeof window === "undefined") return "http://localhost:5000/api";
  const { hostname, origin } = window.location;
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
  if (isLocal) return "http://localhost:5000/api";
  // same-origin fallback keeps protocol aligned in prod
  return `${origin.replace(/\/$/, "")}/api`;
})();

const BASE_URL = (envApi || defaultApi).replace(/\/$/, "");

const api = axios.create({
  baseURL: BASE_URL,
  // Use HttpOnly auth cookie; allow fallback bearer if present
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
