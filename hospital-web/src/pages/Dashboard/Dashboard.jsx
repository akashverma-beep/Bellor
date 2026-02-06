import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import "./Dashboard.css";

const REFRESH_MS = 7000;
const U = (v) => String(v || "").toUpperCase();
const prettyStatus = (s) => String(s || "").replaceAll("_", " ");

export default function Dashboard() {
  const nav = useNavigate();

  const [me, setMe] = useState(null);
  const [now, setNow] = useState(() => new Date());

  const [theme, setTheme] = useState(
    () => localStorage.getItem("dashboard-theme") || "dark"
  );

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("ALL");
  const [openItem, setOpenItem] = useState(null);

  // Optimized interval for clock
  useEffect(() => {
    const t = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Prevent double-scrollbars with passive listener
  useEffect(() => {
    const cls = "dash-lock";
    if (openItem) {
      document.body.classList.add(cls);
    } else {
      document.body.classList.remove(cls);
    }
    return () => document.body.classList.remove(cls);
  }, [openItem]);

  const hardLoginRedirect = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  }, []);

  const toggleTheme = useCallback(() => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("dashboard-theme", next);
  }, [theme]);

  const loadMe = useCallback(async () => {
    try {
      const res = await api.get("/auth/me");
      setMe(res.data.user);
    } catch (e) {
      hardLoginRedirect();
    }
  }, [hardLoginRedirect]);

  const loadIncoming = useCallback(async (silent = false) => {
    try {
      if (!silent) setRefreshing(true);
      setError("");
      const res = await api.get("/hospital/incoming");
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
    } catch (e) {
      if (e?.response?.status === 401) {
        hardLoginRedirect();
        return;
      }
      setError(e?.response?.data?.message || "Failed to load incoming trips.");
    } finally {
      if (!silent) setRefreshing(false);
      setLoading(false);
    }
  }, [hardLoginRedirect]);

  // Initial load
  useEffect(() => {
    let mounted = true;
    
    const initLoad = async () => {
      try {
        await loadMe();
        if (mounted) await loadIncoming(false);
      } catch {
        if (mounted) hardLoginRedirect();
      }
    };
    
    initLoad();
    
    return () => {
      mounted = false;
    };
  }, [loadMe, loadIncoming, hardLoginRedirect]);

  // Auto-refresh
  useEffect(() => {
    const t = setInterval(() => {
      loadIncoming(true);
    }, REFRESH_MS);
    
    return () => clearInterval(t);
  }, [loadIncoming]);

  // Optimized sorting with memoization
  const sorted = useMemo(() => {
    const list = [...items];
    
    return list.sort((a, b) => {
      // Critical first
      const aCritical = U(a.severity) === "CRITICAL" ? 0 : 1;
      const bCritical = U(b.severity) === "CRITICAL" ? 0 : 1;
      if (aCritical !== bCritical) return aCritical - bCritical;

      // Then by distance
      const aDist = typeof a.distanceKm === "number" ? a.distanceKm : Infinity;
      const bDist = typeof b.distanceKm === "number" ? b.distanceKm : Infinity;
      if (aDist !== bDist) return aDist - bDist;

      // Finally by timestamp
      const aTime = a?.lastGps?.updatedAt ? new Date(a.lastGps.updatedAt).getTime() : 0;
      const bTime = b?.lastGps?.updatedAt ? new Date(b.lastGps.updatedAt).getTime() : 0;
      return bTime - aTime;
    });
  }, [items]);

  // Optimized filtering with memoization
  const filtered = useMemo(() => {
  const q = query.trim().toLowerCase();

  // ✅ Show only active trips (hide Patient Admitted / Completed)
  const activeOnly = sorted.filter((x) =>
    ["PATIENT_ONBOARD", "ON_WAY", "REACHED_HOSPITAL"].includes(U(x.status))
  );

  if (!q && tab === "ALL") return activeOnly;

  return activeOnly.filter((x) => {
    if (tab !== "ALL" && U(x.severity) !== tab) return false;
    if (!q) return true;

    const fields = [
      x.patientName,
      x.name,
      x.driverName,
      x.vehicleNumber,
      x.vehicle,
      x.staffPhone,
      x.status,
      x.ambulanceName,
      x.ambulanceType,
    ];
    return fields.some((field) => field && String(field).toLowerCase().includes(q));
  });
}, [sorted, tab, query]);
 

  // Optimized KPIs calculation
  const kpis = useMemo(() => {
    let total = 0, critical = 0, normal = 0, onWay = 0;
    
    for (const x of items) {
      total++;
      if (U(x.severity) === "CRITICAL") critical++;
      if (U(x.severity) === "NORMAL") normal++;
      if (U(x.status) === "ON_WAY") onWay++;
    }
    
    return { total, critical, normal, onWay };
  }, [items]);

  const hospitalName = me?.hospitalName || "Hospital";

  const fmtEta = useCallback((sec) => {
    if (typeof sec !== "number" || sec <= 0) return null;
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  }, []);

  const openMapNewTab = useCallback((lat, lng) => {
    if (typeof lat !== "number" || typeof lng !== "number") {
      alert("Live location not available yet.");
      return;
    }
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, "_blank");
  }, []);

  const onStartAdmission = useCallback((tripId) => nav(`/admission/${tripId}`), [nav]);

  // Optimized modal close handler
  const closeModal = useCallback((e) => {
    if (e.target === e.currentTarget) setOpenItem(null);
  }, []);

  // Throttle search input
  const handleSearchChange = useCallback((e) => {
    setQuery(e.target.value);
  }, []);

  return (
    <div className={`dashDark ${theme}`}>
      <div className="bg-orbs" aria-hidden="true">
        <span className="orb o1" />
        <span className="orb o2" />
        <span className="orb o3" />
      </div>

      <header className="topbar">
        <div className="brand">
          <div className="logo" aria-hidden="true" />
          <div>
            <div className="hname">{hospitalName}</div>
            <div className="hsub">
              {now.toLocaleDateString(undefined, {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
              <span className="sep">•</span>
              {now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
            </div>
          </div>
        </div>

        <div className="actions">
          <div className="pill">
            <span className="dot" />
            {kpis.total} Active
          </div>

          <button 
            className="btn ghost" 
            onClick={() => loadIncoming(false)} 
            type="button"
            disabled={refreshing}
            aria-label={refreshing ? "Refreshing data" : "Refresh data"}
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>

          <button 
            className="btn ghost" 
            onClick={toggleTheme} 
            type="button"
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          >
            {theme === "light" ? "🌙 Dark" : "☀️ Light"}
          </button>

          <button className="btn danger" onClick={logout} type="button">
            Logout
          </button>
        </div>
      </header>

      <section className="kpis">
        <div className="kpi kpi-blue">
          <div className="kpiLabel">Total</div>
          <div className="kpiValue">{kpis.total}</div>
        </div>
        <div className="kpi kpi-red">
          <div className="kpiLabel">Critical</div>
          <div className="kpiValue">{kpis.critical}</div>
        </div>
        <div className="kpi kpi-green">
          <div className="kpiLabel">Normal</div>
          <div className="kpiValue">{kpis.normal}</div>
        </div>
        <div className="kpi kpi-gray">
          <div className="kpiLabel">On Way</div>
          <div className="kpiValue">{kpis.onWay}</div>
        </div>
      </section>

      <main className="panel">
        <div className="panelHead">
          <div>
            <div className="title">Incoming Ambulances</div>
            <div className="subtitle">Live hospital reception view</div>
          </div>

          <div className="filters">
            <div className="tabs" role="tablist">
              <button 
                className={`tab ${tab === "ALL" ? "active" : ""}`} 
                onClick={() => setTab("ALL")}
                role="tab"
                aria-selected={tab === "ALL"}
              >
                All
              </button>
              <button 
                className={`tab ${tab === "CRITICAL" ? "active" : ""}`} 
                onClick={() => setTab("CRITICAL")}
                role="tab"
                aria-selected={tab === "CRITICAL"}
              >
                Critical
              </button>
              <button 
                className={`tab ${tab === "NORMAL" ? "active" : ""}`} 
                onClick={() => setTab("NORMAL")}
                role="tab"
                aria-selected={tab === "NORMAL"}
              >
                Normal
              </button>
            </div>

            <input
              className="search"
              placeholder="Search patient / driver / vehicle / staff…"
              value={query}
              onChange={handleSearchChange}
              type="search"
              aria-label="Search incoming ambulances"
            />
          </div>
        </div>

        {error ? (
          <div className="banner err">
            <div>
              <div className="bTitle">Error</div>
              <div className="bText">{error}</div>
            </div>
            <button className="btn ghost" onClick={() => loadIncoming(false)} type="button">
              Retry
            </button>
          </div>
        ) : null}

        <div className="list">
          {loading ? (
            <>
              {[...Array(3)].map((_, i) => (
                <div key={`skeleton-${i}`} className="skeleton" />
              ))}
            </>
          ) : null}

          {!loading && filtered.map((x, idx) => {
            const isCritical = U(x.severity) === "CRITICAL";
            const status = U(x.status);

            const patientName = x.patientName || x.name || "Unknown Patient";
            const vehicleNumber = x.vehicleNumber || x.vehicle || "N/A";
            const driverName = x.driverName || "N/A";
            const staffPhone = x.staffPhone || "N/A";
            const ambType = x.ambulanceType || x.ambulanceName || "Ambulance";

            const lat = x?.lastGps?.lat;
            const lng = x?.lastGps?.lng;

            const eta = fmtEta(x.etaSec);

            return (
              <div
                key={x.id}
                className={`row live ${isCritical ? "critical" : "normal"}`}
                style={{ animationDelay: `${Math.min(idx * 40, 400)}ms` }}
                role="article"
                aria-label={`${patientName} - ${isCritical ? 'Critical' : 'Normal'} priority`}
              >
                <div className="left">
                  <div className="badges">
                    <span className={`badge ${isCritical ? "bCritical" : "bNormal"}`}>
                      {isCritical ? "CRITICAL" : "NORMAL"}
                    </span>

                    <span className="badge bStatus">{prettyStatus(x.status)}</span>

                    {typeof x.distanceKm === "number" ? (
                      <span className="badge bBlue">📍 {x.distanceKm.toFixed(1)} km</span>
                    ) : null}

                    {eta ? <span className="badge bPurple">⏱ {eta}</span> : null}
                  </div>

                  <div className="pName">
                    <span className="pLabel">Patient Name</span>
                    <span className="pDash">-</span>
                    <span className="pValue">{patientName}</span>
                  </div>

                  <div className="meta">
                    <span>🚑 <b>{ambType}</b></span>
                    <span>• Vehicle: <b>{vehicleNumber}</b></span>
                    <span>• Driver: <b>{driverName}</b></span>
                    <span>• Staff: <b>{staffPhone}</b></span>
                  </div>
                </div>

                <div className="right">
                  <button 
                    className="btn soft eye" 
                    onClick={() => setOpenItem(x)} 
                    type="button"
                    aria-label={`View details for ${patientName}`}
                  >
                    View Details
                  </button>

                  {status === "ON_WAY" ? (
                    <button
                      className="mapBtn"
                      onClick={() => openMapNewTab(lat, lng)}
                      type="button"
                      aria-label="Open live map in new tab"
                      disabled={!(typeof lat === "number" && typeof lng === "number")}
                    >
                      Live Map
                    </button>
                  ) : null}

                  <button 
                    className="btn solid" 
                    onClick={() => onStartAdmission(x.id)} 
                    type="button"
                    aria-label={`Start admission for ${patientName}`}
                  >
                    Start Admission
                  </button>
                </div>
              </div>
            );
          })}

          {!loading && filtered.length === 0 ? (
            <div className="empty" role="status" aria-live="polite">
              No ambulances found.
              <div className="emptySub">Try clearing search or switching tabs.</div>
            </div>
          ) : null}
        </div>
      </main>

      {openItem ? (
        <div 
          className="modalBack" 
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-label="Ambulance details"
        >
          <div className="modal fancy" onClick={(e) => e.stopPropagation()}>
            <div className="mHead">
              <div>
                <div className="mTitle">
                  Patient Name - {(openItem.patientName || openItem.name || "Patient")}
                </div>
                <div className="mSub">
                  <b>{prettyStatus(openItem.status)}</b> <span className="sep">•</span>{" "}
                  <b>{U(openItem.severity) === "CRITICAL" ? "CRITICAL" : "NORMAL"}</b>
                </div>
              </div>

              <div className="mHeadRight">
                <button 
                  className="btn ghost" 
                  onClick={() => setOpenItem(null)} 
                  type="button"
                  aria-label="Close details"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="mGrid">
              <div className="mCard">
                <div className="mLabel">Ambulance Type</div>
                <div className="mVal">{openItem.ambulanceType || openItem.ambulanceName || "Ambulance"}</div>
                <div className="mSmall">
                  Vehicle No: <b>{openItem.vehicleNumber || openItem.vehicle || "N/A"}</b>
                </div>
              </div>

              <div className="mCard">
                <div className="mLabel">Driver</div>
                <div className="mVal">{openItem.driverName || "N/A"}</div>
                <div className="mSmall">
                  Driver Phone: <b>{openItem.driverPhone || "N/A"}</b>
                </div>
              </div>

              <div className="mCard">
                <div className="mLabel">Ambulance Staff</div>
                <div className="mVal">{openItem.staffName || "Ambulance Staff"}</div>
                <div className="mSmall">
                  Staff Phone: <b>{openItem.staffPhone || "N/A"}</b>
                </div>
              </div>

              <div className="mCard">
                <div className="mLabel">Distance / ETA</div>
                <div className="mVal">
                  {typeof openItem.distanceKm === "number" ? `${openItem.distanceKm.toFixed(1)} km` : "N/A"}
                </div>
                <div className="mSmall">
                  ETA: <b>{fmtEta(openItem.etaSec) || "N/A"}</b>
                </div>
              </div>
            </div>

            <div className="mMapWrap">
              <div className="mMapTitle">Live Location Preview</div>
              <iframe
                title="map"
                className="mMap small"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={
                  openItem?.lastGps?.lat && openItem?.lastGps?.lng
                    ? `https://www.google.com/maps?q=${openItem.lastGps.lat},${openItem.lastGps.lng}&z=15&output=embed`
                    : `about:blank`
                }
                aria-label="Live location map"
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}