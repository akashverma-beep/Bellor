import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../../utils/api";
import { createTrackingSocket } from "../../utils/socket";

function formatTime(ts) {
  if (!ts) return "-";
  try {
    const d = new Date(ts);
    return d.toLocaleTimeString();
  } catch {
    return ts;
  }
}

function formatExpiry(expiresAt) {
  if (!expiresAt) return null;
  const ms = expiresAt - Date.now();
  if (ms <= 0) return "Link expired";
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins} min left`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m left`;
}

export default function TrackTrip() {
  const { id: token } = useParams();
  const safeToken = useMemo(() => encodeURIComponent(token || ""), [token]);
  const [trip, setTrip] = useState(null);
  const [positions, setPositions] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [expiresAt, setExpiresAt] = useState(null);

  const latest = useMemo(() => (Array.isArray(positions) && positions.length ? positions[0] : null), [positions]);

  const mapEmbedUrl = useMemo(() => {
    if (!latest?.lat || !latest?.lng) return null;
    return `https://www.google.com/maps?q=${latest.lat},${latest.lng}&z=15&output=embed`;
  }, [latest]);

  const navUrl = useMemo(() => {
    if (!latest?.lat || !latest?.lng) return null;
    return `https://www.google.com/maps/dir/?api=1&destination=${latest.lat},${latest.lng}&travelmode=driving`;
  }, [latest]);

  useEffect(() => {
    let socket;
    let cancelled = false;

    async function init() {
      setLoading(true);
      setError("");
      try {
        const res = await api.get(`/track/${safeToken}`);
        if (cancelled) return;

        const t = res.data?.trip;
        const latestLogs = Array.isArray(res.data?.latest) ? res.data.latest : [];
        setTrip(t);
        setPositions(latestLogs);
        if (res.data?.expiresAt) setExpiresAt(res.data.expiresAt);

        if (t?.id) {
          socket = createTrackingSocket(token);
          socket.on("connect_error", (err) => {
            setError(`Live tracking failed: ${err.message}`);
          });
          socket.on("trip:location", (payload) => {
            if (!payload?.lat || !payload?.lng) return;
            if (t?.id && payload.tripId && String(payload.tripId) !== String(t.id)) return;
            setPositions((prev) => {
              const next = [payload, ...(prev || [])];
              const seen = new Set();
              const unique = [];
              for (const p of next) {
                const key = `${p.lat}:${p.lng}:${p.ts || p.createdAt || ""}`;
                if (seen.has(key)) continue;
                seen.add(key);
                unique.push(p);
                if (unique.length >= 20) break;
              }
              return unique;
            });
          });

          socket.on("connect", () => {
            socket.emit("join:trip", { tripId: t.id });
          });
        }
      } catch (e) {
        if (cancelled) return;
        setError(e?.response?.data?.message || "Unable to load tracking data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();

    return () => {
      cancelled = true;
      if (socket) socket.disconnect();
    };
  }, [token]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg,#0f172a,#1e293b)",
        color: "#e2e8f0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "780px",
          background: "#111827",
          border: "1px solid #1f2937",
          borderRadius: "16px",
          boxShadow: "0 20px 80px rgba(0,0,0,0.45)",
          overflow: "hidden",
        }}
      >
        <div style={{ padding: "20px 24px", borderBottom: "1px solid #1f2937" }}>
          <p style={{ fontSize: "12px", letterSpacing: "0.12em", color: "#22d3ee", margin: 0 }}>
            LIVE AMBULANCE TRACKING
          </p>
          <h2 style={{ margin: "6px 0 4px", fontWeight: 700, color: "#e2e8f0" }}>
            Trip {trip?.id ? `#${trip.id.slice(0, 8)}` : "Loading"}
          </h2>
          {trip && (
            <p style={{ margin: 0, color: "#cbd5e1", fontSize: "14px" }}>
              Status: <strong>{trip.status}</strong> - Emergency: <strong>{trip.emergency}</strong>
              {expiresAt && ` - ${formatExpiry(expiresAt)}`}
            </p>
          )}
        </div>

        <div style={{ padding: "20px 24px", display: "grid", gap: "12px" }}>
          {loading && <p>Loading live position...</p>}
          {error && (
            <p style={{ color: "#f87171", fontWeight: 600 }}>
              {error}
            </p>
          )}

          {!loading && !error && trip && (
            <>
              <div
                style={{
                  background: "#0b1222",
                  border: "1px solid #1f2937",
                  borderRadius: "12px",
                  padding: "12px",
                  display: "grid",
                  gap: "6px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#cbd5e1" }}>Patient</span>
                  <span style={{ fontWeight: 600 }}>{trip.patient?.name || "Patient"}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#cbd5e1" }}>Hospital</span>
                  <span style={{ fontWeight: 600 }}>{trip.hospital?.name || "TBD"}</span>
                </div>
                {trip.hospital?.address && (
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#cbd5e1" }}>Address</span>
                    <span style={{ fontWeight: 600, textAlign: "right" }}>{trip.hospital.address}</span>
                  </div>
                )}
              </div>

              {latest ? (
                <div
                  style={{
                    background: "#0b1222",
                    border: "1px solid #1f2937",
                    borderRadius: "12px",
                    padding: "12px",
                    display: "grid",
                    gap: "6px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#cbd5e1" }}>Last update</span>
                    <span style={{ fontWeight: 600 }}>{formatTime(latest.ts || latest.createdAt)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#cbd5e1" }}>Latitude</span>
                    <span style={{ fontWeight: 600 }}>{Number(latest.lat).toFixed(6)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#cbd5e1" }}>Longitude</span>
                    <span style={{ fontWeight: 600 }}>{Number(latest.lng).toFixed(6)}</span>
                  </div>
                </div>
              ) : (
                <p style={{ color: "#cbd5e1" }}>Waiting for first GPS ping...</p>
              )}

              {mapEmbedUrl && (
                <div style={{ borderRadius: "12px", overflow: "hidden", border: "1px solid #1f2937" }}>
                  <iframe
                    title="Live map"
                    src={mapEmbedUrl}
                    style={{ width: "100%", height: "320px", border: "0" }}
                    allowFullScreen
                    loading="lazy"
                  />
                </div>
              )}

              {navUrl && (
                <a
                  href={navUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    background: "#22c55e",
                    color: "#0b1222",
                    fontWeight: 700,
                    padding: "12px",
                    borderRadius: "12px",
                    textDecoration: "none",
                    boxShadow: "0 10px 30px rgba(34,197,94,0.35)",
                  }}
                >
                  Open in Google Maps
                </a>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
