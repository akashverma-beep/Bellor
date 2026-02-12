import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import "./DoctorDashboard.css";

function useCountUp(value, duration = 600) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const from = 0;
    const to = value;

    let raf = 0;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return display;
}

export default function DoctorDashboard() {
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [openId, setOpenId] = useState(null);
  const [patients, setPatients] = useState([]);
  const [doctorName, setDoctorName] = useState("Doctor");
  const [hospitalName, setHospitalName] = useState("Hospital");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("bellor_theme");
    return saved === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    localStorage.setItem("bellor_theme", theme);
  }, [theme]);

  const loadPatients = async () => {
    try {
      setError("");
      const meRes = await api.get("/auth/me");
      setDoctorName(meRes.data?.user?.name || "Doctor");
      setHospitalName(meRes.data?.user?.hospitalName || "Hospital");
      const res = await api.get("/doctor/patients");
      console.log("Doctor patients response:", res.data);
      setPatients(Array.isArray(res.data?.patients) ? res.data.patients : []);
    } catch (err) {
      if (err?.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }
      setError(err?.response?.data?.message || "Failed to load patients.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = patients.length;
  const critical = patients.filter((p) => p.status === "CRITICAL").length;
  const stable = total - critical;

  const totalAnim = useCountUp(total);
  const criticalAnim = useCountUp(critical);
  const stableAnim = useCountUp(stable);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return patients
      .filter((p) => {
        if (filter === "CRITICAL") return p.status === "CRITICAL";
        if (filter === "STABLE") return p.status !== "CRITICAL";
        return true;
      })
      .filter((p) => {
        if (!q) return true;
        return p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
      });
  }, [patients, query, filter]);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const openPatient = (p) => {
    navigate(`/doctor/patient/${p.id}`, { state: { patient: p } });
  };

  const toggleExpand = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const toggleTheme = () => {
    setTheme((t) => (t === "light" ? "dark" : "light"));
  };

  return (
    <div className="doc2-page" data-theme={theme}>
      <header className="doc2-top">
        <div className="doc2-left">
          <div className="doc2-avatar" aria-hidden="true">
            <span>🩺</span>
          </div>

          <div className="doc2-meta">
            <div className="doc2-name">{doctorName}</div>

            <div className="doc2-sub">{hospitalName}</div>
          </div>
        </div>

        <div className="doc2-right">
          <div className="doc2-searchWrap">
            <span className="doc2-searchIcon" aria-hidden="true">⌕</span>
            <input
              className="doc2-search"
              placeholder="Search patient name / ID..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <button className="doc2-theme" onClick={toggleTheme} aria-label="Toggle theme">
            <span className="doc2-themeIcon" aria-hidden="true">
              {theme === "light" ? "🌙" : "☀️"}
            </span>
            <span className="doc2-themeText">{theme === "light" ? "Dark" : "Light"}</span>
          </button>

          <button className="doc2-logout" onClick={logout}>Logout</button>
        </div>
      </header>

      <section className="doc2-stats">
        <div className="doc2-stat">
          <div className="doc2-statTop">
            <span className="doc2-statLabel">Total Patients</span>
            <span className="doc2-statIcon" aria-hidden="true">👤</span>
          </div>
          <div className="doc2-statValue">{totalAnim}</div>
        </div>

        <div className="doc2-stat doc2-statCritical">
          <div className="doc2-statTop">
            <span className="doc2-statLabel">Critical</span>
            <span className="doc2-statIcon" aria-hidden="true">⛔</span>
          </div>
          <div className="doc2-statValue">{criticalAnim}</div>
        </div>

        <div className="doc2-stat doc2-statStable">
          <div className="doc2-statTop">
            <span className="doc2-statLabel">Stable</span>
            <span className="doc2-statIcon" aria-hidden="true">✅</span>
          </div>
          <div className="doc2-statValue">{stableAnim}</div>
        </div>
      </section>

      <section className="doc2-card">
        <div className="doc2-cardHead">
          <div>
            <div className="doc2-cardTitle">
              <span className="doc2-wave" aria-hidden="true">⌁</span>
              Assigned Patients
            </div>
            <div className="doc2-cardHint">
              Click a card to quick view. Use <b>View Details</b> for workflow (Vitals · Diagnosis · Prescription · Reports)
            </div>
          </div>

          <div className="doc2-tools">
            <div className="doc2-filters">
              <button className={`chip ${filter === "ALL" ? "chipActive" : ""}`} onClick={() => setFilter("ALL")}>All</button>
              <button className={`chip chipRed ${filter === "CRITICAL" ? "chipActive" : ""}`} onClick={() => setFilter("CRITICAL")}>Critical</button>
              <button className={`chip chipGreen ${filter === "STABLE" ? "chipActive" : ""}`} onClick={() => setFilter("STABLE")}>Stable</button>
            </div>

            <div className="doc2-count">{filtered.length} Showing</div>
          </div>
        </div>

        <div className="doc2-list">
          {filtered.map((p, idx) => {
            const isCritical = p.status === "CRITICAL";
            const expanded = openId === p.id;

            return (
              <div
                key={p.id}
                className={`doc2-row ${isCritical ? "rowCritical" : "rowStable"} ${expanded ? "rowOpen" : ""}`}
                style={{ animationDelay: `${idx * 60}ms` }}
                onClick={() => toggleExpand(p.id)}
                role="button"
                tabIndex={0}
              >
                <div className="rowStrip" aria-hidden="true" />

                <div className="rowMain">
                  <div className="rowTop">
                    <div className="rowNameWrap">
                      <div className="rowName">{p.name}</div>
                      <div className="rowMini">Updated: <b>{p.lastUpdated}</b></div>
                    </div>

                    <div className="rowBadges">
                      <span className={`pill ${isCritical ? "pillRed" : "pillGreen"}`}>{p.status}</span>
                      {/* <span className="pill pillBlue">ID: {p.id}</span> */}
                    </div>
                  </div>

                  <div className="rowGrid">
                    <div className="kv">
                      <div className="k">Age / Gender</div>
                      <div className="v">{p.age ?? "—"} / {p.gender ?? "—"}</div>
                    </div>
                    <div className="kv">
                      <div className="k">Ward - Bed</div>
                      <div className="v">{p.ward ?? "—"} • {p.bed ?? "—"}</div>
                    </div>
                    <div className="kv"><div className="k">BP</div><div className="v">{p.bp ?? "—"}</div></div>
                    <div className="kv"><div className="k">SPO2</div><div className="v">{p.spo2 ?? "—"}</div></div>
                  </div>

                  <div className="rowNote">{p.note ?? "—"}</div>

                  <div className={`rowExpand ${expanded ? "expandShow" : ""}`}>
                    <div className="expandGrid">
                      <div className="expandBox">
                        <div className="expandTitle">Quick Actions</div>
                        <div className="expandText">Add vitals, update diagnosis, upload report, and create prescription from patient workflow.</div>
                      </div>
                      <div className="expandBox">
                        <div className="expandTitle">Alerts</div>
                        <div className="expandText">{isCritical ? "Critical case – monitor SPO2 & BP closely." : "Stable case – routine checks & follow up."}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  className={`viewBtn ${isCritical ? "viewRed" : "viewBlue"}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    openPatient(p);
                  }}
                >
                  <span>View Details</span>
                  <span className="viewIcon" aria-hidden="true">→</span>
                </button>
              </div>
            );
          })}

          {loading ? <div className="doc2-empty">Loading patients...</div> : null}
          {error ? <div className="doc2-empty">{error}</div> : null}
          {!loading && !error && filtered.length === 0 ? (
            <div className="doc2-empty">No patients found.</div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
