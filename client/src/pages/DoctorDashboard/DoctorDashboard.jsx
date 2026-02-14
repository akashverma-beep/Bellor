import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import Sidebar from "../../components/common/Sidebar";
import DashboardHeader from "../../components/common/DashboardHeader";
import himg1 from "../../assets/images/himg1.jpg";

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

const U = (v) => String(v || "").toUpperCase();
const severityOf = (p) => (U(p?.status) === "CRITICAL" ? "CRITICAL" : "NORMAL");

export default function DoctorDashboard() {
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState("DASHBOARD");
  const [openId, setOpenId] = useState(null);
  const [patients, setPatients] = useState([]);
  const [doctorName, setDoctorName] = useState("Doctor");
  const [hospitalName, setHospitalName] = useState("Hospital");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(new Date());
  const [language, setLanguage] = useState(localStorage.getItem("dashboard-lang") || "EN");

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("bellor_theme");
    return saved === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    localStorage.setItem("bellor_theme", theme);
  }, [theme]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const loadPatients = async () => {
    try {
      setError("");
      const meRes = await api.get("/auth/me");
      setDoctorName(meRes.data?.user?.name || "Doctor");
      setHospitalName(meRes.data?.user?.hospitalName || "Hospital");

      const res = await api.get("/doctor/patients");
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
  const critical = patients.filter((p) => severityOf(p) === "CRITICAL").length;
  const normal = total - critical;

  const totalAnim = useCountUp(total);
  const criticalAnim = useCountUp(critical);
  const normalAnim = useCountUp(normal);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return patients
      .filter((p) => {
        const sev = severityOf(p);
        if (filter === "CRITICAL") return sev === "CRITICAL";
        if (filter === "NORMAL") return sev === "NORMAL";
        return true;
      })
      .filter((p) => {
        if (!q) return true;
        const name = String(p?.name || "").toLowerCase();
        const pid = String(p?.id || "").toLowerCase();
        const ward = String(p?.ward || "").toLowerCase();
        return name.includes(q) || pid.includes(q) || ward.includes(q);
      })
      .sort((a, b) => {
        const ra = severityOf(a) === "CRITICAL" ? 0 : 1;
        const rb = severityOf(b) === "CRITICAL" ? 0 : 1;
        return ra - rb;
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

  const onAddPatient = () => {
    window.alert("Add patient workflow can be connected here.");
  };

  const onLanguageChange = (lang) => {
    setLanguage(lang);
    localStorage.setItem("dashboard-lang", lang);
  };

  const onChatClick = () => {
    window.alert(language === "HI" ? "Chat support jald aa raha hai." : "Chat support is coming soon.");
  };

  const sidebarSections = [
    {
      title: "Navigation",
      items: [
        { id: "dashboard", label: "Dashboard", short: "DB" },
        { id: "assigned", label: "Assigned Patients", short: "AP" },
      ],
    },
    {
      title: "Severity",
      items: [
        { id: "all", label: "All", short: "AL" },
        { id: "critical", label: "Critical", short: "CR" },
        { id: "normal", label: "Normal", short: "NR" },
      ],
    },
    {
      title: "Quick Actions",
      items: [
        { id: "add-patient", label: "Add Patients", short: "+" },
        { id: "toggle-theme", label: theme === "light" ? "Dark Mode" : "Light Mode", short: "TH" },
        { id: "logout", label: "Logout", short: "LO" },
      ],
    },
  ];

  const onSidebarSelect = (id) => {
    if (id === "dashboard") {
      setViewMode("DASHBOARD");
      setFilter("ALL");
      return;
    }
    if (id === "assigned") {
      setViewMode("PATIENTS");
      return;
    }
    if (id === "all") {
      setViewMode("PATIENTS");
      setFilter("ALL");
      return;
    }
    if (id === "critical") {
      setViewMode("PATIENTS");
      setFilter("CRITICAL");
      return;
    }
    if (id === "normal") {
      setViewMode("PATIENTS");
      setFilter("NORMAL");
      return;
    }
    if (id === "add-patient") {
      onAddPatient();
      return;
    }
    if (id === "toggle-theme") {
      toggleTheme();
      return;
    }
    if (id === "logout") {
      logout();
    }
  };

  const isLight = theme === "light";

  const sidebarSubtitle = `${hospitalName} | ${now.toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  })} | ${now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;

  const sidebarActiveItem =
    viewMode === "DASHBOARD"
      ? "dashboard"
      : filter === "ALL"
      ? "all"
      : filter === "CRITICAL"
      ? "critical"
      : "normal";

  const panelTitle = viewMode === "DASHBOARD" ? "Dashboard" : "Assigned Patients";
  const panelSubtitle =
    viewMode === "DASHBOARD"
      ? "Select a severity option from sidebar to load patient data."
      : "Live doctor workspace for triage and patient workflow.";

  const showPatientData = viewMode !== "DASHBOARD";

  return (
    <div className={`relative h-screen overflow-hidden p-4 ${isLight ? "bg-slate-100 text-slate-900" : "bg-slate-950 text-slate-100"}`}>
      <div
        className={`relative z-10 flex h-full w-full overflow-hidden rounded-3xl border shadow-2xl backdrop-blur-xl ${
          isLight ? "border-slate-300 bg-slate-100" : "border-slate-700 bg-slate-900"
        }`}
      >
        <Sidebar
          title={doctorName}
          subtitle={sidebarSubtitle}
          logoSrc={himg1}
          isLight={isLight}
          sections={sidebarSections}
          activeItem={sidebarActiveItem}
          onSelect={onSidebarSelect}
        />

        <div className="min-w-0 flex-1 overflow-y-auto p-4">
          <DashboardHeader
            isLight={isLight}
            language={language}
            onLanguageChange={onLanguageChange}
            onChatClick={onChatClick}
          />

          <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className={`rounded-2xl border-l-4 border-blue-600 p-5 shadow-xl ${isLight ? "border border-slate-300 bg-white" : "border border-slate-700 bg-slate-800"}`}>
              <div className={`text-xs font-bold uppercase tracking-wide ${isLight ? "text-slate-600" : "text-slate-300"}`}>Total Patients</div>
              <div className="mt-2 text-3xl font-extrabold">{totalAnim}</div>
            </div>
            <div className={`rounded-2xl border-l-4 border-red-500 p-5 shadow-xl ${isLight ? "border border-slate-300 bg-white" : "border border-slate-700 bg-slate-800"}`}>
              <div className={`text-xs font-bold uppercase tracking-wide ${isLight ? "text-slate-600" : "text-slate-300"}`}>Critical</div>
              <div className="mt-2 text-3xl font-extrabold">{criticalAnim}</div>
            </div>
            <div className={`rounded-2xl border-l-4 border-emerald-500 p-5 shadow-xl ${isLight ? "border border-slate-300 bg-white" : "border border-slate-700 bg-slate-800"}`}>
              <div className={`text-xs font-bold uppercase tracking-wide ${isLight ? "text-slate-600" : "text-slate-300"}`}>Normal</div>
              <div className="mt-2 text-3xl font-extrabold">{normalAnim}</div>
            </div>
            <div className={`rounded-2xl border-l-4 border-slate-500 p-5 shadow-xl ${isLight ? "border border-slate-300 bg-white" : "border border-slate-700 bg-slate-800"}`}>
              <div className={`text-xs font-bold uppercase tracking-wide ${isLight ? "text-slate-600" : "text-slate-300"}`}>Showing</div>
              <div className="mt-2 text-3xl font-extrabold">{filtered.length}</div>
            </div>
          </section>

          <main
            className={`overflow-auto rounded-2xl border shadow-2xl ${
              isLight ? "border-slate-300 bg-white" : "border-slate-700 bg-slate-800"
            }`}
          >
            <div
              className={`flex flex-col gap-5 border-b p-5 lg:flex-row lg:items-center lg:justify-between ${
                isLight ? "border-slate-900/10" : "border-white/10"
              }`}
            >
              <div>
                <div className="text-xl font-extrabold">{panelTitle}</div>
                <div className={`mt-1 text-xs font-semibold ${isLight ? "text-slate-600" : "text-slate-300"}`}>{panelSubtitle}</div>
              </div>

              <div className="w-full max-w-[620px]">
                <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    className={`w-full rounded-xl border px-4 py-3 text-sm font-semibold outline-none ${
                      isLight ? "border-slate-300 bg-white text-slate-900" : "border-slate-700 bg-slate-900 text-slate-100"
                    }`}
                    placeholder="Search patient / id / ward..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    type="search"
                    aria-label="Search"
                    disabled={!showPatientData}
                  />
                  <div className={`rounded-xl border px-4 py-3 text-sm font-bold ${isLight ? "border-slate-900/10 bg-slate-900/5 text-slate-700" : "border-white/10 bg-white/10 text-slate-200"}`}>
                    {total} Active
                  </div>
                </div>
              </div>
            </div>

            {showPatientData && error ? (
              <div className="m-4 flex items-center justify-between gap-4 rounded-2xl border border-red-400/30 bg-red-500/10 p-4">
                <div>
                  <div className="text-base font-bold">Error</div>
                  <div className={`mt-1 text-xs font-semibold ${isLight ? "text-slate-600" : "text-slate-300"}`}>{error}</div>
                </div>
                <button
                  className="rounded-xl border border-blue-600 bg-blue-600 px-4 py-2 text-sm font-bold text-white"
                  onClick={loadPatients}
                  type="button"
                >
                  Retry
                </button>
              </div>
            ) : null}

            {!showPatientData ? (
              <div className="p-6">
                <div
                  className={`min-h-[420px] rounded-2xl border-2 border-dashed ${
                    isLight ? "border-slate-900/15 bg-white/50" : "border-white/15 bg-white/5"
                  }`}
                />
              </div>
            ) : (
              <div className="flex flex-col gap-3 p-4">
                {loading ? (
                  <>
                    <div className={`h-24 rounded-2xl border ${isLight ? "border-slate-900/10 bg-slate-200/60" : "border-white/10 bg-white/10"}`} />
                    <div className={`h-24 rounded-2xl border ${isLight ? "border-slate-900/10 bg-slate-200/60" : "border-white/10 bg-white/10"}`} />
                    <div className={`h-24 rounded-2xl border ${isLight ? "border-slate-900/10 bg-slate-200/60" : "border-white/10 bg-white/10"}`} />
                  </>
                ) : null}

                {!loading &&
                  filtered.map((p, idx) => {
                    const isCritical = severityOf(p) === "CRITICAL";
                    const expanded = openId === p.id;
                    const cardTone = isCritical
                      ? isLight
                        ? "border-red-700 bg-red-600 text-white"
                        : "border-red-700 bg-red-900 text-slate-100"
                      : isLight
                      ? "border-emerald-700 bg-emerald-600 text-slate-900"
                      : "border-emerald-700 bg-emerald-900 text-slate-100";

                    return (
                      <div
                        key={p.id}
                        className={`rounded-2xl border p-4 shadow-xl ${cardTone}`}
                        style={{ animationDelay: `${Math.min(idx * 40, 400)}ms` }}
                      >
                        <div
                          className="cursor-pointer"
                          onClick={() => toggleExpand(p.id)}
                          role="button"
                          tabIndex={0}
                        >
                          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                            <div>
                              <div className="text-lg font-extrabold">{p.name || "Unknown Patient"}</div>
                              <div className="mt-1 text-xs font-semibold opacity-90">Updated: {p.lastUpdated || "N/A"}</div>
                            </div>
                            <span className="w-fit rounded-full border border-white/40 bg-white/20 px-3 py-1 text-xs font-bold">
                              {severityOf(p)}
                            </span>
                          </div>

                          <div className="mt-3 grid grid-cols-2 gap-3 text-xs font-semibold lg:grid-cols-4">
                            <div>
                              <div className="opacity-80">Age / Gender</div>
                              <div className="mt-1 text-sm font-extrabold">{p.age ?? "-"} / {p.gender ?? "-"}</div>
                            </div>
                            <div>
                              <div className="opacity-80">Ward - Bed</div>
                              <div className="mt-1 text-sm font-extrabold">{p.ward ?? "-"} - {p.bed ?? "-"}</div>
                            </div>
                            <div>
                              <div className="opacity-80">BP</div>
                              <div className="mt-1 text-sm font-extrabold">{p.bp ?? "-"}</div>
                            </div>
                            <div>
                              <div className="opacity-80">SPO2</div>
                              <div className="mt-1 text-sm font-extrabold">{p.spo2 ?? "-"}</div>
                            </div>
                          </div>

                          <div className="mt-3 text-sm font-semibold opacity-90">{p.note ?? "-"}</div>

                          {expanded ? (
                            <div className="mt-3 grid gap-3 md:grid-cols-2">
                              <div className="rounded-xl border border-white/25 bg-white/15 p-3">
                                <div className="font-black">Quick Actions</div>
                                <div className="mt-1 text-sm font-semibold opacity-90">
                                  Add vitals, update diagnosis, upload report, and create prescription from patient workflow.
                                </div>
                              </div>
                              <div className="rounded-xl border border-white/25 bg-white/15 p-3">
                                <div className="font-black">Alerts</div>
                                <div className="mt-1 text-sm font-semibold opacity-90">
                                  {isCritical
                                    ? "Critical case - monitor SPO2 and BP closely."
                                    : "Normal case - routine checks and follow up."}
                                </div>
                              </div>
                            </div>
                          ) : null}
                        </div>

                        <div className="mt-4 flex justify-end">
                          <button
                            className={`rounded-xl px-4 py-2 text-sm font-black text-white ${
                              isCritical ? "bg-red-800" : "bg-emerald-800"
                            }`}
                            onClick={() => openPatient(p)}
                          >
                            View Details
                          </button>
                        </div>
                      </div>
                    );
                  })}

                {!loading && filtered.length === 0 ? (
                  <div className={`rounded-2xl border-2 border-dashed p-10 text-center text-base font-bold ${isLight ? "border-slate-900/15 text-slate-600" : "border-white/15 text-slate-300"}`}>
                    No patients found.
                    <div className="mt-2 text-xs font-semibold">Try clearing search or switching severity filter.</div>
                  </div>
                ) : null}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
