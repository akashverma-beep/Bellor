import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import "./Dashboard.css";

const REFRESH_MS = 7000;
const U = (v) => String(v || "").toUpperCase();
const prettyStatus = (s) => String(s || "").replaceAll("_", " ");

export default function Dashboard() {
  const nav = useNavigate();

  const [me, setMe] = useState(null);
  const [now, setNow] = useState(new Date());

  const [theme, setTheme] = useState(
    localStorage.getItem("dashboard-theme") || "dark"
  );

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("ALL"); // ALL | CRITICAL | NORMAL
  const [openItem, setOpenItem] = useState(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const hardLoginRedirect = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("dashboard-theme", next);
  };

  const loadMe = async () => {
    const res = await api.get("/auth/me");
    setMe(res.data.user);
  };

  const loadIncoming = async (silent = false) => {
    try {
      if (!silent) setRefreshing(true);
      setError("");
      const res = await api.get("/hospital/incoming");
      setItems(Array.isArray(res.data?.items) ? res.data.items : []);
    } catch (e) {
      if (e?.response?.status === 401) return hardLoginRedirect();
      setError(e?.response?.data?.message || "Failed to load incoming trips.");
    } finally {
      if (!silent) setRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        await loadMe();
        await loadIncoming(false);
      } catch {
        hardLoginRedirect();
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setInterval(() => loadIncoming(true), REFRESH_MS);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Define the handleSearchChange function
  function handleSearchChange(event) {
    const { value } = event.target;
    console.log("Search query:", value);
    // Add logic to handle search input changes
  }

  // Define the onAddDoctor function
  function onAddDoctor() {
    console.log("Add Doctor button clicked");
    // Add logic to handle adding a new doctor
  }

  // ✅ Sort: CRITICAL first then nearest distanceKm
  const sorted = useMemo(() => {
    const list = [...items];
    const sevRank = (x) => (U(x.severity) === "CRITICAL" ? 0 : 1);
    const dist = (x) =>
      typeof x.distanceKm === "number" ? x.distanceKm : Number.POSITIVE_INFINITY;

    list.sort((a, b) => {
      const sa = sevRank(a);
      const sb = sevRank(b);
      if (sa !== sb) return sa - sb;

      const da = dist(a);
      const db = dist(b);
      if (da !== db) return da - db;

      const ta = a?.lastGps?.updatedAt ? new Date(a.lastGps.updatedAt).getTime() : 0;
      const tb = b?.lastGps?.updatedAt ? new Date(b.lastGps.updatedAt).getTime() : 0;
      return tb - ta;
    });

    return list;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return sorted
      .filter((x) => (tab === "ALL" ? true : U(x.severity) === tab))
      .filter((x) => {
        if (!q) return true;
        const hay = [
          x.patientName,
          x.name,
          x.driverName,
          x.vehicleNumber,
          x.vehicle,
          x.staffPhone,
          x.status,
          x.ambulanceName,
          x.ambulanceType,
        ]
          .map((v) => String(v || "").toLowerCase())
          .join(" | ");
        return hay.includes(q);
      });
  }, [sorted, tab, query]);

  const kpis = useMemo(() => {
    const total = items.length;
    const critical = items.filter((x) => U(x.severity) === "CRITICAL").length;
    const normal = items.filter((x) => U(x.severity) === "NORMAL").length;
    const onWay = items.filter((x) => U(x.status) === "ON_WAY").length;
    return { total, critical, normal, onWay };
  }, [items]);

  const hospitalName = me?.hospitalName || "Hospital";

  const fmtEta = (sec) => {
    if (typeof sec !== "number") return null;
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  };

  const openMapNewTab = (lat, lng) => {
    if (typeof lat !== "number" || typeof lng !== "number") {
      alert("Live location not available yet.");
      return;
    }
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, "_blank");
  };

  const onStartAdmission = (tripId) => nav(`/admission/${tripId}`);

  return (
    <div className={`dashDark ${theme}`} style={{ overflow: "hidden" }}>
      <div className="bg-orbs" aria-hidden="true">
        <span className="orb o1" />
        <span className="orb o2" />
        <span className="orb o3" />
      </div>

      <header className="topbar">
        <div className="brand">
          <div className="logo" />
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

          <button className="btn ghost" onClick={() => loadIncoming(false)} type="button">
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>

          <button className="btn ghost" onClick={toggleTheme} type="button">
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

      <main className="panel" style={{ overflow: "auto" }}>
        <div className="panelHead">
          <div>
            <div className="title">Incoming Ambulances</div>
            <div className="subtitle">Live hospital reception view</div>
          </div>

          <div className="filters">
            <div className="tabs">
              <button className={`tab ${tab === "ALL" ? "active" : ""}`} onClick={() => setTab("ALL")}>
                All
              </button>
              <button className={`tab ${tab === "CRITICAL" ? "active" : ""}`} onClick={() => setTab("CRITICAL")}>
                Critical
              </button>
              <button className={`tab ${tab === "NORMAL" ? "active" : ""}`} onClick={() => setTab("NORMAL")}>
                Normal
              </button>
            </div>

            {/* UPDATED: Search + Add Doctor button (Option 2) */}
            <div className="dashSearchRow">
              <input
                className="search"
                placeholder="Search patient / driver / vehicle / staff…"
                value={query}
                onChange={handleSearchChange}
                type="search"
                aria-label="Search incoming ambulances"
              />

              <button
                className="btn ghost addDoctorBtn"
                type="button"
                onClick={onAddDoctor}
                aria-label="Add a new doctor"
              >
                + Add Doctor
              </button>
            </div>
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
              <div className="skeleton" />
              <div className="skeleton" />
              <div className="skeleton" />
            </>
          ) : null}

          {!loading &&
            filtered.map((x, idx) => {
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
                >
                  <div className="left">
                    <div className="badges">
                      <span className={`badge ${isCritical ? "bCritical" : "bNormal"}`}>
                        {isCritical ? "CRITICAL" : "NORMAL"}
                      </span>

                      <span className="badge bStatus">
                        {prettyStatus(x.status)}
                      </span>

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
                    <button className="btn soft eye" onClick={() => setOpenItem(x)} type="button">
                      View Details
                    </button>

                    {status === "ON_WAY" ? (
                      <button
                        className="mapBtn"
                        onClick={() => openMapNewTab(lat, lng)}
                        type="button"
                      >
                        Live Map
                      </button>
                    ) : null}

                    <button className="btn solid" onClick={() => onStartAdmission(x.id)} type="button">
                      Start Admission
                    </button>
                  </div>
                </div>
              );
            })}

          {!loading && filtered.length === 0 ? (
            <div className="empty">
              No ambulances found.
              <div className="emptySub">Try clearing search or switching tabs.</div>
            </div>
          ) : null}
        </div>
      </main>

      {/* ✅ View Details Modal */}
      {openItem ? (
        <div className="modalBack" onClick={() => setOpenItem(null)}>
          <div className="modal fancy" onClick={(e) => e.stopPropagation()}>
            <div className="mHead">
              <div>
                <div className="mTitle">
                  Patient Name - {(openItem.patientName || openItem.name || "Patient")}
                </div>
                <div className="mSub">
                  <b>{prettyStatus(openItem.status)}</b> <span className="sep">•</span> <b>{U(openItem.severity) === "CRITICAL" ? "CRITICAL" : "NORMAL"}</b>
                </div>
              </div>

              <div className="mHeadRight">
                <button className="btn ghost" onClick={() => setOpenItem(null)} type="button">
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
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
