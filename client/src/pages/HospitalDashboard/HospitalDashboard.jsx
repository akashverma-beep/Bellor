import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import Sidebar from "../../components/common/Sidebar";
import DashboardHeader from "../../components/common/DashboardHeader";
import himg1 from "../../assets/images/himg1.jpg";


const REFRESH_MS = 7000;
const U = (v) => String(v || "").toUpperCase();
const prettyStatus = (s) => String(s || "").replaceAll("_", " ");

export default function Dashboard() {
  const nav = useNavigate();

  const [me, setMe] = useState(null);
  const [now, setNow] = useState(new Date());
  const [theme, setTheme] = useState(localStorage.getItem("dashboard-theme") || "dark");

  const [items, setItems] = useState([]);
  const [arrivedItems, setArrivedItems] = useState([]);
  const [admittedItems, setAdmittedItems] = useState([]);
  const [dischargedItems, setDischargedItems] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("ALL");
  const [viewMode, setViewMode] = useState("DASHBOARD");
  const [openItem, setOpenItem] = useState(null);
  const [dischargeBusyId, setDischargeBusyId] = useState("");
  const [language, setLanguage] = useState(localStorage.getItem("dashboard-lang") || "EN");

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

  const onLanguageChange = (lang) => {
    setLanguage(lang);
    localStorage.setItem("dashboard-lang", lang);
  };

  const loadMe = async () => {
    const res = await api.get("/auth/me");
    setMe(res.data.user);
  };

  const loadDashboardData = async (silent = false) => {
    try {
      setError("");

      const [incomingRes, arrivedRes, admittedRes, dischargedRes] = await Promise.all([
        api.get("/hospital/incoming"),
        api.get("/hospital/arrived"),
        api.get("/hospital/admitted"),
        api.get("/hospital/discharged"),
      ]);

      setItems(Array.isArray(incomingRes.data?.items) ? incomingRes.data.items : []);
      setArrivedItems(Array.isArray(arrivedRes.data?.items) ? arrivedRes.data.items : []);
      setAdmittedItems(Array.isArray(admittedRes.data?.items) ? admittedRes.data.items : []);
      setDischargedItems(Array.isArray(dischargedRes.data?.items) ? dischargedRes.data.items : []);
    } catch (e) {
      if (e?.response?.status === 401) return hardLoginRedirect();
      setError(e?.response?.data?.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        await loadMe();
        await loadDashboardData(false);
      } catch {
        hardLoginRedirect();
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setInterval(() => loadDashboardData(true), REFRESH_MS);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSearchChange(event) {
    setQuery(event.target.value);
  }

  function onAddDoctor() {
    nav("/dashboard/add-doctor");
  }

  const selectedItems = useMemo(() => {
    if (viewMode === "DASHBOARD") return [];
    if (viewMode === "ARRIVED") return arrivedItems;
    if (viewMode === "ADMITTED") return admittedItems;
    if (viewMode === "DISCHARGED") return dischargedItems;
    return items;
  }, [viewMode, items, arrivedItems, admittedItems, dischargedItems]);

  const sorted = useMemo(() => {
    const list = [...selectedItems];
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
  }, [selectedItems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const applySeverity = viewMode === "INCOMING";

    return sorted
      .filter((x) => (!applySeverity || tab === "ALL" ? true : U(x.severity) === tab))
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
  }, [sorted, tab, query, viewMode]);

  const kpis = useMemo(() => {
    const totalActive = items.length + arrivedItems.length + admittedItems.length + dischargedItems.length;
    const critical = items.filter((x) => U(x.severity) === "CRITICAL").length;
    const normal = items.filter((x) => U(x.severity) === "NORMAL").length;
    const onWay = items.filter((x) => U(x.status) === "ON_WAY").length;
    return {
      totalActive,
      critical,
      normal,
      onWay,
      arrived: arrivedItems.length,
      admitted: admittedItems.length,
      discharged: dischargedItems.length,
    };
  }, [items, arrivedItems, admittedItems, dischargedItems]);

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

  const onStartAdmission = (item) => {
    const tripId = item?.id;
    if (!tripId) return;

    nav(`/admission/${tripId}`, {
      state: {
        theme,
        hospitalName,
        patient: {
          id: tripId,
          name: item.patientName || item.name || "",
          severity: U(item.severity),
          status: U(item.status),
          vehicle: item.vehicleNumber || item.vehicle || "",
          distanceKm:
            typeof item.distanceKm === "number" ? item.distanceKm.toFixed(1) : "",
          etaSec: item.etaSec || "",
          discharge_status: "HOSPITAL_REACHED",
        },
      },
    });
  };

  const onDischargePatient = async (item) => {
    const patientId = item?.patientId;
    if (!patientId) {
      alert("Patient is not linked correctly.");
      return;
    }

    if (!window.confirm("Discharge this patient?")) return;

    setDischargeBusyId(patientId);
    try {
      await api.patch(`/hospital/patients/${patientId}/discharge`);
      await loadDashboardData(true);
    } catch (e) {
      alert(e?.response?.data?.message || "Failed to discharge patient.");
    } finally {
      setDischargeBusyId("");
    }
  };

  const panelTitle =
    viewMode === "DASHBOARD"
      ? "Dashboard"
      : viewMode === "ARRIVED"
      ? "Arrived Patients"
      : viewMode === "ADMITTED"
        ? "Admitted Patients"
        : viewMode === "DISCHARGED"
          ? "Discharged Patients"
        : "Incoming Ambulances";

  const panelSubtitle =
    viewMode === "DASHBOARD"
      ? "Select an option from sidebar to load patient data."
      : viewMode === "ARRIVED"
      ? "Patients who reached hospital"
      : viewMode === "ADMITTED"
        ? "Current admitted patients"
        : viewMode === "DISCHARGED"
          ? "Patients discharged from hospital"
        : "Live hospital reception view";

  const isLight = theme === "light";
  const sidebarSubtitle = `${now.toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  })} | ${now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;
  const sidebarActiveItem =
    viewMode === "DASHBOARD"
      ? "dashboard"
      : viewMode === "ARRIVED"
      ? "arrived"
      : viewMode === "ADMITTED"
        ? "admitted"
        : viewMode === "DISCHARGED"
          ? "discharged"
        : tab === "ALL"
          ? "all"
        : tab === "CRITICAL"
          ? "critical"
        : tab === "NORMAL"
          ? "normal"
          : "all";

  const sidebarSections = [
    {
      title: "Navigation",
      items: [
        { id: "dashboard", label: "Dashboard", short: "DB" },
        { id: "arrived", label: "Arrived Patients", short: "AR" },
        { id: "admitted", label: "Admitted Patients", short: "AD" },
        { id: "discharged", label: "Discharged Patients", short: "DC" },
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
        { id: "add-doctor", label: "Add Doctor", short: "+" },
        { id: "toggle-theme", label: theme === "light" ? "Dark Mode" : "Light Mode", short: "TH" },
        { id: "logout", label: "Logout", short: "LO" },
      ],
    },
  ];

  const onSidebarSelect = (id) => {
    if (id === "dashboard") {
      setViewMode("DASHBOARD");
      setTab("ALL");
      return;
    }
    if (id === "arrived") {
      setViewMode("ARRIVED");
      setTab("ALL");
      return;
    }
    if (id === "admitted") {
      setViewMode("ADMITTED");
      setTab("ALL");
      return;
    }
    if (id === "discharged") {
      setViewMode("DISCHARGED");
      setTab("ALL");
      return;
    }
    if (id === "all") {
      setViewMode("INCOMING");
      setTab("ALL");
      return;
    }
    if (id === "critical") {
      setViewMode("INCOMING");
      setTab("CRITICAL");
      return;
    }
    if (id === "normal") {
      setViewMode("INCOMING");
      setTab("NORMAL");
      return;
    }
    if (id === "add-doctor") {
      onAddDoctor();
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

  const onChatClick = () => {
    window.alert(language === "HI" ? "Chat support jald aa raha hai." : "Chat support is coming soon.");
  };

  const showPatientData = viewMode !== "DASHBOARD";

  return (
    <div
      className={`relative h-screen overflow-hidden p-4 ${
        isLight
          ? "bg-slate-100 text-slate-900"
          : "bg-slate-950 text-slate-100"
      }`}
    >
      <div className={`relative z-10 flex h-full w-full overflow-hidden rounded-3xl border shadow-2xl backdrop-blur-xl ${
        isLight ? "border-slate-300 bg-slate-100" : "border-slate-700 bg-slate-900"
      }`}>
        <Sidebar
          title={hospitalName}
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
          <div className={`text-xs font-bold uppercase tracking-wide ${isLight ? "text-slate-600" : "text-slate-300"}`}>On Way + Onboard</div>
          <div className="mt-2 text-3xl font-extrabold">{items.length}</div>
        </div>
        <div className={`rounded-2xl border-l-4 border-red-500 p-5 shadow-xl ${isLight ? "border border-slate-300 bg-white" : "border border-slate-700 bg-slate-800"}`}>
          <div className={`text-xs font-bold uppercase tracking-wide ${isLight ? "text-slate-600" : "text-slate-300"}`}>Arrived</div>
          <div className="mt-2 text-3xl font-extrabold">{kpis.arrived}</div>
        </div>
        <div className={`rounded-2xl border-l-4 border-emerald-500 p-5 shadow-xl ${isLight ? "border border-slate-300 bg-white" : "border border-slate-700 bg-slate-800"}`}>
          <div className={`text-xs font-bold uppercase tracking-wide ${isLight ? "text-slate-600" : "text-slate-300"}`}>Admitted</div>
          <div className="mt-2 text-3xl font-extrabold">{kpis.admitted}</div>
        </div>
        <div className={`rounded-2xl border-l-4 border-slate-500 p-5 shadow-xl ${isLight ? "border border-slate-300 bg-white" : "border border-slate-700 bg-slate-800"}`}>
          <div className={`text-xs font-bold uppercase tracking-wide ${isLight ? "text-slate-600" : "text-slate-300"}`}>Critical Incoming</div>
          <div className="mt-2 text-3xl font-extrabold">{kpis.critical}</div>
        </div>
      </section>

      <main
        className={`overflow-auto rounded-2xl border shadow-2xl ${
          isLight ? "border-slate-300 bg-white" : "border-slate-700 bg-slate-800"
        }`}
      >
        <div className={`flex flex-col gap-5 border-b p-5 lg:flex-row lg:items-center lg:justify-between ${isLight ? "border-slate-900/10" : "border-white/10"}`}>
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
                placeholder="Search patient / driver / vehicle / staff..."
                value={query}
                onChange={handleSearchChange}
                type="search"
                aria-label="Search"
                disabled={!showPatientData}
              />
              <div className={`rounded-xl border px-4 py-3 text-sm font-bold ${isLight ? "border-slate-900/10 bg-slate-900/5 text-slate-700" : "border-white/10 bg-white/10 text-slate-200"}`}>
                {kpis.totalActive} Active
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
            <button className="rounded-xl border border-blue-600 bg-blue-600 px-4 py-2 text-sm font-bold text-white" onClick={() => loadDashboardData(false)} type="button">
              Retry
            </button>
          </div>
        ) : null}

        {!showPatientData ? (
          <div className="p-6">
            <div className={`min-h-[420px] rounded-2xl border-2 border-dashed ${isLight ? "border-slate-900/15 bg-white/50" : "border-white/15 bg-white/5"}`} />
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
            filtered.map((x, idx) => {
              const isCritical = U(x.severity) === "CRITICAL";
              const status = U(x.status);
              const isCriticalLight = isCritical && isLight;
              const cardTone = isCritical
                ? isLight
                  ? "border-red-700 bg-red-600"
                  : "border-red-700 bg-red-900"
                : isLight
                  ? "border-emerald-700 bg-emerald-600"
                  : "border-emerald-700 bg-emerald-900";
              const statusPillTone = isLight
                ? "border-slate-700 bg-slate-700 text-white"
                : "border-slate-300 bg-slate-300 text-slate-900";
              const distancePillTone = isLight
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-blue-300 bg-blue-300 text-slate-900";
              const etaPillTone = isLight
                ? "border-violet-700 bg-violet-700 text-white"
                : "border-violet-300 bg-violet-300 text-slate-900";
              const metaTone = isCriticalLight ? "text-red-100" : isLight ? "text-slate-700" : "text-slate-100";
              const strongTone = isCriticalLight ? "text-white" : isLight ? "text-slate-900" : "text-white";

              const patientName = x.patientName || x.name || "Unknown Patient";
              const vehicleNumber = x.vehicleNumber || x.vehicle || "N/A";
              const driverName = x.driverName || "N/A";
              const staffName = x.staffName || x.staff || "N/A";
              const staffPhone = x.staffPhone || "N/A";
              const ambType = x.ambulanceType || x.ambulanceName || "Ambulance";

              const lat = x?.lastGps?.lat;
              const lng = x?.lastGps?.lng;

              const eta = fmtEta(x.etaSec);

              return (
                <div
                  key={x.id}
                  className={`relative flex flex-col gap-4 rounded-2xl border p-5 shadow-xl md:flex-row md:items-center md:justify-between ${cardTone} ${isCriticalLight ? "text-white" : isLight ? "text-slate-900" : "text-slate-100"}`}
                  style={{ animationDelay: `${Math.min(idx * 40, 400)}ms` }}
                >
                  <div className="min-w-[320px] flex-1">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full border px-4 py-2 text-xs font-bold ${statusPillTone}`}>
                        {prettyStatus(x.status)}
                      </span>

                      {typeof x.distanceKm === "number" ? (
                        <span className={`rounded-full border px-4 py-2 text-xs font-bold ${distancePillTone}`}>
                          {x.distanceKm.toFixed(1)} km
                        </span>
                      ) : null}

                      {eta ? (
                        <span className={`rounded-full border px-4 py-2 text-xs font-bold ${etaPillTone}`}>
                          ETA {eta}
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <span className={`text-sm font-bold ${metaTone}`}>Patient Name</span>
                      <span>-</span>
                      <span className={`text-xl font-extrabold ${strongTone}`}>{patientName}</span>
                    </div>

                    <div className={`mt-2 flex flex-wrap gap-3 text-xs font-semibold ${metaTone}`}>
                      <span>Ambulance: <b className={strongTone}>{ambType}</b></span>
                      <span>Vehicle: <b className={strongTone}>{vehicleNumber}</b></span>
                      <span>Driver: <b className={strongTone}>{driverName}</b></span>
                      <span>Staff: <b className={strongTone}>{staffName}</b></span>
                      <span>Staff Phone: <b className={strongTone}>{staffPhone}</b></span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      className="rounded-xl border border-indigo-600 bg-indigo-600 px-4 py-2 text-sm font-bold text-white"
                      onClick={() => setOpenItem(x)}
                      type="button"
                    >
                      View Details
                    </button>

                    {status === "ON_WAY" && viewMode !== "ADMITTED" ? (
                      <button
                        className="rounded-full bg-orange-500 px-4 py-2 text-sm font-bold text-white"
                        onClick={() => openMapNewTab(lat, lng)}
                        type="button"
                      >
                        Live Map
                      </button>
                    ) : null}

                    {viewMode === "ADMITTED" ? (
                      <button
                        className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
                        onClick={() => onDischargePatient(x)}
                        type="button"
                        disabled={dischargeBusyId === x.patientId}
                      >
                        {dischargeBusyId === x.patientId ? "Discharging..." : "Discharge"}
                      </button>
                    ) : viewMode === "DISCHARGED" ? (
                      <span className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white">
                        Discharged
                      </span>
                    ) : (
                      <button
                        className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white"
                        onClick={() => onStartAdmission(x)}
                        type="button"
                      >
                        Start Admission
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {!loading && filtered.length === 0 ? (
            <div className={`rounded-2xl border-2 border-dashed p-10 text-center text-base font-bold ${isLight ? "border-slate-900/15 text-slate-600" : "border-white/15 text-slate-300"}`}>
              No patients found.
              <div className="mt-2 text-xs font-semibold">Try clearing search or switching tabs/page.</div>
            </div>
          ) : null}
        </div>
        )}
      </main>

      {openItem ? (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/75 p-5 backdrop-blur" onClick={() => setOpenItem(null)}>
          <div
            className={`max-h-[90vh] w-[min(1000px,96vw)] overflow-y-auto rounded-3xl border shadow-2xl ${
              isLight ? "border-slate-900/10 bg-white/95" : "border-white/10 bg-slate-900/90"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex items-center justify-between gap-4 border-b p-5 ${isLight ? "border-slate-900/10" : "border-white/10"}`}>
              <div>
                <div className="text-2xl font-extrabold">
                  Patient Name - {(openItem.patientName || openItem.name || "Patient")}
                </div>
                <div className={`mt-1 text-xs font-semibold ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                  <b>{prettyStatus(openItem.status)}</b> <span className="mx-2">|</span>
                  <b>{U(openItem.severity) === "CRITICAL" ? "CRITICAL" : "NORMAL"}</b>
                </div>
              </div>

              <div>
                <button className="rounded-xl border border-blue-600 bg-blue-600 px-4 py-2 text-sm font-bold text-white" onClick={() => setOpenItem(null)} type="button">
                  Close
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 xl:grid-cols-4">
              <div className={`rounded-2xl border p-5 ${isLight ? "border-slate-900/10 bg-white/80" : "border-white/10 bg-white/5"}`}>
                <div className={`text-xs font-bold uppercase ${isLight ? "text-slate-600" : "text-slate-300"}`}>Ambulance Type</div>
                <div className="mt-2 text-2xl font-extrabold">{openItem.ambulanceType || openItem.ambulanceName || "Ambulance"}</div>
                <div className={`mt-2 text-xs font-semibold ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                  Vehicle No: <b className={isLight ? "text-slate-900" : "text-slate-100"}>{openItem.vehicleNumber || openItem.vehicle || "N/A"}</b>
                </div>
              </div>

              <div className={`rounded-2xl border p-5 ${isLight ? "border-slate-900/10 bg-white/80" : "border-white/10 bg-white/5"}`}>
                <div className={`text-xs font-bold uppercase ${isLight ? "text-slate-600" : "text-slate-300"}`}>Driver</div>
                <div className="mt-2 text-2xl font-extrabold">{openItem.driverName || "N/A"}</div>
                <div className={`mt-2 text-xs font-semibold ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                  Driver Phone: <b className={isLight ? "text-slate-900" : "text-slate-100"}>{openItem.driverPhone || "N/A"}</b>
                </div>
              </div>

              <div className={`rounded-2xl border p-5 ${isLight ? "border-slate-900/10 bg-white/80" : "border-white/10 bg-white/5"}`}>
                <div className={`text-xs font-bold uppercase ${isLight ? "text-slate-600" : "text-slate-300"}`}>Ambulance Staff</div>
                <div className="mt-2 text-2xl font-extrabold">{openItem.staffName || "Ambulance Staff"}</div>
                <div className={`mt-2 text-xs font-semibold ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                  Staff Phone: <b className={isLight ? "text-slate-900" : "text-slate-100"}>{openItem.staffPhone || "N/A"}</b>
                </div>
              </div>

              <div className={`rounded-2xl border p-5 ${isLight ? "border-slate-900/10 bg-white/80" : "border-white/10 bg-white/5"}`}>
                <div className={`text-xs font-bold uppercase ${isLight ? "text-slate-600" : "text-slate-300"}`}>Distance / ETA</div>
                <div className="mt-2 text-2xl font-extrabold">
                  {typeof openItem.distanceKm === "number" ? `${openItem.distanceKm.toFixed(1)} km` : "N/A"}
                </div>
                <div className={`mt-2 text-xs font-semibold ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                  ETA: <b className={isLight ? "text-slate-900" : "text-slate-100"}>{fmtEta(openItem.etaSec) || "N/A"}</b>
                </div>
              </div>
            </div>

            <div className="p-5 pt-0">
              <div className={`pb-3 text-sm font-bold uppercase ${isLight ? "text-slate-600" : "text-slate-300"}`}>Live Location Preview</div>
              <iframe
                title="map"
                className="h-80 w-full overflow-hidden rounded-2xl border-0 shadow-xl"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={
                  openItem?.lastGps?.lat && openItem?.lastGps?.lng
                    ? `https://www.google.com/maps?q=${openItem.lastGps.lat},${openItem.lastGps.lng}&z=15&output=embed`
                    : "about:blank"
                }
              />
            </div>
          </div>
        </div>
      ) : null}
        </div>
      </div>
    </div>
  );
}