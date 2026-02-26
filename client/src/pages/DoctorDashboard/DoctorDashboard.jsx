// DoctorDashboard.jsx - Updated with proper icon mapping and removed navigation items
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import { applyTheme, getStoredTheme, setStoredTheme } from "../../utils/theme";
import Sidebar from "../../components/common/Sidebar";
import DashboardHeader from "../../components/common/DashboardHeader";
import himg1 from "../../assets/images/himg1.jpg";
import LayersIcon from '@mui/icons-material/Layers';
import TimelineIcon from '@mui/icons-material/Timeline';
import AssessmentIcon from '@mui/icons-material/Assessment';
import PeopleIcon from '@mui/icons-material/People';
import FavoriteIcon from '@mui/icons-material/Favorite';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import SearchIcon from '@mui/icons-material/Search';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import FilterListIcon from '@mui/icons-material/FilterList';
import WcIcon from '@mui/icons-material/Wc';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import AirIcon from '@mui/icons-material/Air';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import OpacityIcon from '@mui/icons-material/Opacity';
import ThermostatIcon from '@mui/icons-material/Thermostat';

// Recharts components
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line,
  AreaChart, Area, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ComposedChart, Scatter
} from 'recharts';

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

const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function formatElapsedMinutes(totalMinutes) {
  if (!Number.isFinite(totalMinutes) || totalMinutes < 0) return null;
  const mins = Math.floor(totalMinutes);
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours <= 0) return `${remMins} min ago`;
  return remMins === 0 ? `${hours} hr ago` : `${hours} hr ${remMins} min ago`;
}

function formatLastUpdated(lastUpdated, updatedAt) {
  if (typeof lastUpdated === "number") {
    const fromNumber = formatElapsedMinutes(lastUpdated);
    if (fromNumber) return fromNumber;
  }

  if (typeof lastUpdated === "string") {
    const m = lastUpdated.trim().match(/^(\d+)\s*min(?:ute)?s?\s*ago$/i);
    if (m) {
      const parsed = Number(m[1]);
      const fromString = formatElapsedMinutes(parsed);
      if (fromString) return fromString;
    }
    return lastUpdated;
  }

  if (updatedAt) {
    const ts = new Date(updatedAt).getTime();
    if (!Number.isNaN(ts)) {
      const diffMinutes = Math.max(0, Math.floor((Date.now() - ts) / 60000));
      const fromTimestamp = formatElapsedMinutes(diffMinutes);
      if (fromTimestamp) return fromTimestamp;
    }
  }

  return null;
}

function normalizePatientData(p) {
  if (!p) return null;

  const statusRaw = (p.status || p.severity || "").toUpperCase();
  const status = statusRaw || "UNKNOWN";
  const severity = p.severity || (status === "CRITICAL" ? "CRITICAL" : "NORMAL");
  const gender = p.gender ? p.gender.toUpperCase() : null;
  const updatedAt = p.updatedAt || p.updated_at || null;
  const lastUpdated = formatLastUpdated(p.lastUpdated, updatedAt);

  return {
    ...p,
    status,
    severity,
    gender,
    note: p.note || p.symptoms || p.diagnosis || null,
    lastUpdated,
    updatedAt,
  };
}

function deriveWeeklyData(patients = []) {
  const base = weekDays.map((day) => ({
    day,
    admissions: 0,
    discharges: 0,
    critical: 0,
  }));

  patients.forEach((p) => {
    const ts = p.updatedAt || p.updated_at;
    const d = ts ? new Date(ts) : null;
    if (!d || Number.isNaN(d.getTime())) return;

    const idx = (d.getDay() + 6) % 7; // convert Sun=0 to index 6, Mon=0
    const isCritical = (p.status || p.severity) === "CRITICAL";

    base[idx].admissions += 1;
    base[idx].critical += isCritical ? 1 : 0;
    base[idx].discharges += isCritical ? 0 : 1;
  });

  return base;
}

function deriveMonthlyData(patients = []) {
  const now = new Date();
  const buckets = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      month: d.toLocaleString(undefined, { month: "short" }),
      patients: 0,
    });
  }

  patients.forEach((p) => {
    const ts = p.updatedAt || p.updated_at;
    const d = ts ? new Date(ts) : null;
    if (!d || Number.isNaN(d.getTime())) return;

    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const bucket = buckets.find((b) => b.key === key);
    if (bucket) bucket.patients += 1;
  });

  return buckets;
}

function deriveAgeDistribution(patients = []) {
  const buckets = [
    { range: "0-18", min: 0, max: 18, color: "#60a5fa", count: 0 },
    { range: "19-30", min: 19, max: 30, color: "#34d399", count: 0 },
    { range: "31-45", min: 31, max: 45, color: "#fbbf24", count: 0 },
    { range: "46-60", min: 46, max: 60, color: "#f87171", count: 0 },
    { range: "60+", min: 61, max: Infinity, color: "#c084fc", count: 0 },
  ];

  patients.forEach((p) => {
    const ageNum = Number(p.age);
    if (Number.isNaN(ageNum)) return;
    const bucket = buckets.find((b) => ageNum >= b.min && ageNum <= b.max);
    if (bucket) bucket.count += 1;
  });

  return buckets;
}

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [now, setNow] = useState(new Date());
  const [theme, setTheme] = useState(() => getStoredTheme());
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [viewMode, setViewMode] = useState("ALL"); // ALL, CRITICAL, NORMAL, ANALYTICS
  const [timeRange, setTimeRange] = useState("week"); // day, week, month
  const [isCompactViewport, setIsCompactViewport] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [draftFilters, setDraftFilters] = useState({
    severity: "ALL",
    status: "ALL",
    sort: "TIME",
  });
  const [appliedFilters, setAppliedFilters] = useState({
    severity: "ALL",
    status: "ALL",
    sort: "TIME",
  });
  const [hoveredCard, setHoveredCard] = useState(null);
  const [selectedChart, setSelectedChart] = useState("area");
  const [patientDetails, setPatientDetails] = useState({
    loading: false,
    error: "",
    vitals: [],
    medicines: [],
    reports: [],
  });

  // Viewport detection
  useEffect(() => {
    const mql = window.matchMedia("(max-width: 1280px)");
    const syncViewport = () => setIsCompactViewport(mql.matches);
    syncViewport();
    mql.addEventListener("change", syncViewport);
    return () => mql.removeEventListener("change", syncViewport);
  }, []);

  // Auto collapse sidebar on compact viewport
  useEffect(() => {
    setIsSidebarCollapsed(isCompactViewport);
    setIsMobileMenuOpen(isCompactViewport);
  }, [isCompactViewport]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const clearSession = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch (_) {}
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  }, []);

  const hardLoginRedirect = () => clearSession();
  const logout = () => clearSession();

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
  };

  useEffect(() => {
    const normalized = setStoredTheme(theme);
    applyTheme(normalized);
  }, [theme]);

  const loadMe = async () => {
    try {
      const res = await api.get("/auth/me");
      setMe(res.data.user);
    } catch (err) {
      if (err?.response?.status === 401) {
        hardLoginRedirect();
      }
    }
  };

  const loadPatients = async () => {
    try {
      setError("");
      const res = await api.get("/doctor/patients");
      const list = Array.isArray(res.data?.patients) ? res.data.patients : [];
      setPatients(list.map((p) => normalizePatientData(p)).filter(Boolean));
    } catch (err) {
      if (err?.response?.status === 401) {
        hardLoginRedirect();
        return;
      }
      setError(err?.response?.data?.message || "Failed to load patients.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        await loadMe();
        await loadPatients();
      } catch {
        setError("Unable to refresh dashboard data.");
      }
    })();
  }, []);

  const displayPatients = patients;
  
  const total = displayPatients.length;
  const critical = useMemo(
    () => displayPatients.filter((p) => p.status === "CRITICAL" || p.severity === "CRITICAL").length,
    [displayPatients]
  );
  const stable = useMemo(
    () => displayPatients.filter((p) => p.status !== "CRITICAL" && p.severity !== "CRITICAL").length,
    [displayPatients]
  );

  // Chart data derived from backend patients
  const pieData = useMemo(
    () => [
      { name: 'Critical', value: critical, color: '#ef4444' },
      { name: 'Stable', value: stable, color: '#10b981' },
    ],
    [critical, stable]
  );

  const genderData = useMemo(
    () => [
      { name: 'Male', value: displayPatients.filter(p => p.gender === 'MALE').length, color: '#3b82f6' },
      { name: 'Female', value: displayPatients.filter(p => p.gender === 'FEMALE').length, color: '#ec4899' },
      { name: 'Other / NA', value: displayPatients.filter(p => !['MALE','FEMALE'].includes(p.gender || '')).length, color: '#94a3b8' },
    ],
    [displayPatients]
  );

  const weeklyData = useMemo(() => deriveWeeklyData(displayPatients), [displayPatients]);

  const monthlyData = useMemo(() => deriveMonthlyData(displayPatients), [displayPatients]);

  const ageDistribution = useMemo(() => deriveAgeDistribution(displayPatients), [displayPatients]);

  const radarData = useMemo(() => {
    const baseTotal = Math.max(displayPatients.length, 1);
    const critScore = Math.min(150, Math.round((critical / baseTotal) * 150));
    const stableScore = Math.min(150, Math.round((stable / baseTotal) * 150));
    return [
      { subject: 'Response Time', A: critScore, B: 120, fullMark: 150 },
      { subject: 'Patient Care', A: stableScore, B: 130, fullMark: 150 },
      { subject: 'Facilities', A: 90, B: 130, fullMark: 150 },
      { subject: 'Staff Efficiency', A: 100, B: 120, fullMark: 150 },
      { subject: 'Equipment', A: 95, B: 120, fullMark: 150 },
      { subject: 'Satisfaction', A: Math.max(60, stableScore - 10), B: 110, fullMark: 150 },
    ];
  }, [displayPatients, critical, stable]);

// Enhanced chart data
  const latestVitals = patientDetails.vitals?.[0] || null;
  const vitalsData = useMemo(() => {
    const formatVal = (v, suffix = "") => {
      if (v === null || v === undefined || v === "") return "—";
      return suffix ? `${v}${suffix}` : v;
    };

    const bp = latestVitals?.bp_systolic && latestVitals?.bp_diastolic
      ? `${latestVitals.bp_systolic}/${latestVitals.bp_diastolic}`
      : "—";

    return [
      { name: 'Heart Rate', value: formatVal(latestVitals?.pulse), unit: 'bpm' },
      { name: 'BP', value: bp, unit: 'mmHg' },
      { name: 'SpO2', value: formatVal(latestVitals?.spo2), unit: '%' },
      { name: 'Temperature', value: formatVal(latestVitals?.temperature_c), unit: '°C' },
      { name: 'Respiratory', value: formatVal(latestVitals?.respiratory_rate), unit: '/min' },
      { name: 'Blood Glucose', value: formatVal(latestVitals?.blood_glucose), unit: 'mg/dL' },
    ];
  }, [latestVitals]);

  const totalAnim = useCountUp(total);
  const criticalAnim = useCountUp(critical);
  const stableAnim = useCountUp(stable);

  // Get display status function
  const getDisplayStatus = useCallback((patient) => {
    return patient.status || "UNKNOWN";
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    let filteredByView = displayPatients;
    if (viewMode === "CRITICAL") {
      filteredByView = displayPatients.filter((p) => p.status === "CRITICAL" || p.severity === "CRITICAL");
    } else if (viewMode === "NORMAL") {
      filteredByView = displayPatients.filter((p) => p.status !== "CRITICAL" && p.severity !== "CRITICAL");
    } else if (viewMode === "ANALYTICS") {
      return [];
    }

    return filteredByView
      .filter((p) => {
        if (filter === "CRITICAL") return p.status === "CRITICAL" || p.severity === "CRITICAL";
        if (filter === "STABLE") return p.status !== "CRITICAL" && p.severity !== "CRITICAL";
        return true;
      })
      .filter((p) => {
        if (appliedFilters.severity === "ALL") return true;
        return (p.severity || p.status) === appliedFilters.severity;
      })
      .filter((p) => {
        if (!q) return true;
        return (
          p.name?.toLowerCase().includes(q) ||
          p.note?.toLowerCase().includes(q) ||
          p.diagnosis?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aCritical = a.status === "CRITICAL" || a.severity === "CRITICAL";
        const bCritical = b.status === "CRITICAL" || b.severity === "CRITICAL";
        if (aCritical === bCritical) return 0;
        return aCritical ? -1 : 1;
      });
  }, [displayPatients, query, filter, viewMode, appliedFilters]);

  const openPatient = async (p) => {
    if (!p?.id) return;
    setSelectedPatient(p);
    setPatientDetails({
      loading: true,
      error: "",
      vitals: [],
      medicines: [],
      reports: [],
    });

    try {
      const res = await api.get(`/doctor/patients/${p.id}/details`);
      const refreshedPatient = res?.data?.patient ? normalizePatientData(res.data.patient) : p;

      setSelectedPatient(refreshedPatient);
      setPatientDetails({
        loading: false,
        error: "",
        vitals: res?.data?.vitals || [],
        medicines: res?.data?.medicines || [],
        reports: res?.data?.reports || [],
      });
    } catch (err) {
      if (err?.response?.status === 401) {
        setPatientDetails({
          loading: false,
          error: "Session needs refresh. You are still logged in until you click logout.",
          vitals: [],
          medicines: [],
          reports: [],
        });
        return;
      }
      setPatientDetails({
        loading: false,
        error: err?.response?.data?.message || "Failed to load patient details.",
        vitals: [],
        medicines: [],
        reports: [],
      });
    }
  };

  const navigateToPatientDetails = (patient) => {
    navigate(`/doctor/patient/${patient.id}`, { 
      state: { 
        patient: patient,
        from: 'dashboard'
      } 
    });
  };

  const hospitalName = me?.hospitalName || "Hospital";
  const doctorName = me?.name || "Doctor";
  const isLight = theme === "light";

  // Define icon components for sidebar
  const getIconComponent = (iconName) => {
    switch(iconName) {
      case "Layers":
        return <LayersIcon />;
      case "Warning":
        return <WarningIcon />;
      case "Timeline":
        return <TimelineIcon />;
      case "Assessment":
        return <AssessmentIcon />;
      case "Theme":
        return theme === "light" ? <DarkModeIcon /> : <LightModeIcon />;
      case "Logout":
        return <LogoutIcon />;
      default:
        return null;
    }
  };

  const sidebarSections = [
    {
      title: "CASES",
      items: [
        { id: "ALL", label: "All Cases", short: "AL", icon: getIconComponent("Layers") },
        { id: "CRITICAL", label: "Critical", short: "CR", icon: getIconComponent("Warning") },
        { id: "NORMAL", label: "Normal", short: "NR", icon: getIconComponent("Timeline") },
        { id: "ANALYTICS", label: "Analytics", short: "AN", icon: getIconComponent("Assessment") },
        { id: "logout", label: "Log out", short: "LO", icon: getIconComponent("Logout") },
      ],
    },
  ];

  const onSidebarSelect = (id) => {
    if (id === "ALL") setViewMode("ALL");
    else if (id === "CRITICAL") setViewMode("CRITICAL");
    else if (id === "NORMAL") setViewMode("NORMAL");
    else if (id === "ANALYTICS") setViewMode("ANALYTICS");
    else if (id === "logout") logout();
    
    if (!isCompactViewport) setIsMobileMenuOpen(false);
  };

  const onChatClick = () => {
    alert("Chat support is coming soon.");
  };

  const onLanguageChange = (lang) => {
    localStorage.setItem("dashboard-lang", lang);
  };

  const chartColors = {
    text: isLight ? '#334155' : '#e2e8f0',
    grid: isLight ? '#e2e8f0' : '#334155',
    tooltip: isLight ? '#ffffff' : '#1e293b',
  };

  const sidebarSubtitle = `${now.toLocaleDateString(undefined, {
    weekday: "short", year: "numeric", month: "short", day: "numeric"
  })} | ${now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;

  const effectiveSidebarCollapsed = isCompactViewport ? true : isSidebarCollapsed;

  const chipBaseCls = (selected) => `px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
    selected
      ? isLight
        ? "bg-emerald-500 text-white border-emerald-500"
        : "bg-emerald-600 text-white border-emerald-600"
      : isLight
        ? "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
        : "bg-slate-800 text-slate-300 border-slate-600 hover:bg-slate-700"
  }`;

  const panelTitle = viewMode === "ANALYTICS" ? "Analytics Dashboard" :
    viewMode === "CRITICAL" ? "Critical Cases" :
      viewMode === "NORMAL" ? "Normal Cases" :
        "All Cases";

  return (
    <div className={`relative min-h-screen overflow-x-hidden ${isLight ? "bg-slate-50" : "bg-slate-950"}`}>
      {/* Main Content */}
      <div className="relative z-10 flex h-screen overflow-hidden">
        {/* Sidebar */}
        <div className={`
          fixed lg:relative inset-y-0 left-0 z-30 transform transition-transform duration-300 ease-in-out
          ${
            isCompactViewport
              ? (isMobileMenuOpen ? "translate-x-0" : "-translate-x-full")
              : (isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0")
          }
        `}>
          <Sidebar
            title={doctorName}
            subtitle={sidebarSubtitle}
            logoSrc={himg1}
            isLight={isLight}
            sections={sidebarSections}
            activeItem={viewMode}
            onSelect={onSidebarSelect}
            collapsed={effectiveSidebarCollapsed}
            onToggleCollapse={() => {
              if (isCompactViewport) {
                setIsMobileMenuOpen((prev) => !prev);
              } else {
                setIsSidebarCollapsed((prev) => !prev);
              }
            }}
            compactMode={isCompactViewport}
          />
        </div>

        {/* Mobile Menu Overlay */}
        {!isCompactViewport && isMobileMenuOpen && (
          <div
            className="fixed inset-0 bg-black/20 z-20 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}

        {/* Main Content Area */}
        <div className={`flex-1 flex flex-col min-w-0 overflow-hidden ${isCompactViewport && isMobileMenuOpen ? "pl-[72px]" : ""}`}>
          <div className={`sticky top-0 z-20 ${
            isLight ? "bg-slate-50/90" : "bg-slate-950/90"
          } backdrop-blur-sm border-b ${isLight ? "border-slate-200" : "border-slate-800"}`}>
            <DashboardHeader
              isLight={isLight}
              language="EN"
              onLanguageChange={onLanguageChange}
              onChatClick={onChatClick}
              onMenuClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              onToggleTheme={toggleTheme}
              isMobileMenuOpen={isMobileMenuOpen}
              compactMode={isCompactViewport}
              accountMenuItems={[
                {
                  id: "profile",
                  label: "My Profile",
                  icon: <PersonIcon sx={{ fontSize: 18 }} />,
                  onClick: () => alert("My Profile is coming soon."),
                },
              ]}
              logoSrc={himg1}
            />
          </div>

          <div className="flex-1 overflow-y-auto p-4 lg:p-6">
            {viewMode === "ANALYTICS" ? (
              <div className="space-y-6">
                {/* Analytics Header */}
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className={`text-2xl font-bold ${isLight ? "text-slate-900" : "text-white"}`}>Analytics Dashboard</h1>
                    <p className={`text-sm mt-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>Overview of patient statistics and metrics</p>
                  </div>
                  
                  {/* Time Range Selector */}
                  <div className="flex gap-2">
                    {['day', 'week', 'month'].map((range) => (
                      <button
                        key={range}
                        onClick={() => setTimeRange(range)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          timeRange === range
                            ? 'bg-blue-500 text-white'
                            : isLight
                              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {range.charAt(0).toUpperCase() + range.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className={`rounded-lg border p-6 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"}`}>
                    <div className="flex items-center justify-between mb-3">
                      <p className={`text-sm font-medium ${isLight ? "text-slate-600" : "text-slate-400"}`}>Total Patients</p>
                      <PeopleIcon sx={{ color: isLight ? '#3b82f6' : '#60a5fa' }} />
                    </div>
                    <p className={`text-3xl font-bold ${isLight ? "text-slate-900" : "text-white"}`}>{totalAnim}</p>
                    <p className={`text-xs mt-2 flex items-center gap-1 ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                      <TrendingUpIcon sx={{ fontSize: 14, color: '#10b981' }} />
                      Under your care
                    </p>
                  </div>

                  <div className={`rounded-lg border p-6 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"}`}>
                    <div className="flex items-center justify-between mb-3">
                      <p className={`text-sm font-medium flex items-center gap-2 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                        Critical Cases
                      </p>
                      <WarningIcon sx={{ color: '#ef4444' }} />
                    </div>
                    <p className="text-3xl font-bold text-red-500">{criticalAnim}</p>
                    <p className={`text-xs mt-2 flex items-center gap-1 ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                      <TrendingUpIcon sx={{ fontSize: 14, color: '#ef4444' }} />
                      Require immediate attention
                    </p>
                  </div>

                  <div className={`rounded-lg border p-6 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"}`}>
                    <div className="flex items-center justify-between mb-3">
                      <p className={`text-sm font-medium flex items-center gap-2 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                        Stable Cases
                      </p>
                      <CheckCircleIcon sx={{ color: '#10b981' }} />
                    </div>
                    <p className="text-3xl font-bold text-emerald-500">{stableAnim}</p>
                    <p className={`text-xs mt-2 flex items-center gap-1 ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                      <TrendingDownIcon sx={{ fontSize: 14, color: '#10b981' }} />
                      Routine monitoring
                    </p>
                  </div>
                </div>

                {/* Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Patient Distribution Pie Chart */}
                  <div className={`rounded-lg border p-6 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"}`}>
                    <h3 className={`text-lg font-semibold mb-4 ${isLight ? "text-slate-900" : "text-white"}`}>Patient Distribution</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            labelLine={false}
                          >
                            {pieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: chartColors.tooltip,
                              borderColor: isLight ? '#e2e8f0' : '#334155',
                              color: chartColors.text
                            }} 
                          />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Gender Distribution Pie Chart */}
                  <div className={`rounded-lg border p-6 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"}`}>
                    <h3 className={`text-lg font-semibold mb-4 ${isLight ? "text-slate-900" : "text-white"}`}>Gender Distribution</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={genderData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            labelLine={false}
                          >
                            {genderData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: chartColors.tooltip,
                              borderColor: isLight ? '#e2e8f0' : '#334155',
                              color: chartColors.text
                            }} 
                          />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Weekly Admissions Bar Chart */}
                  <div className={`rounded-lg border p-6 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"}`}>
                    <h3 className={`text-lg font-semibold mb-4 ${isLight ? "text-slate-900" : "text-white"}`}>Weekly Admissions</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={weeklyData}>
                          <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                          <XAxis dataKey="day" stroke={chartColors.text} />
                          <YAxis stroke={chartColors.text} />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: chartColors.tooltip,
                              borderColor: isLight ? '#e2e8f0' : '#334155',
                              color: chartColors.text
                            }} 
                          />
                          <Legend />
                          <Bar dataKey="admissions" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="discharges" fill="#10b981" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Critical Cases Trend Line Chart */}
                  <div className={`rounded-lg border p-6 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"}`}>
                    <h3 className={`text-lg font-semibold mb-4 ${isLight ? "text-slate-900" : "text-white"}`}>Critical Cases Trend</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={weeklyData}>
                          <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                          <XAxis dataKey="day" stroke={chartColors.text} />
                          <YAxis stroke={chartColors.text} />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: chartColors.tooltip,
                              borderColor: isLight ? '#e2e8f0' : '#334155',
                              color: chartColors.text
                            }} 
                          />
                          <Legend />
                          <Line type="monotone" dataKey="critical" stroke="#ef4444" strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Monthly Patients Area Chart */}
                  <div className={`rounded-lg border p-6 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"}`}>
                    <h3 className={`text-lg font-semibold mb-4 ${isLight ? "text-slate-900" : "text-white"}`}>Monthly Patient Volume</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={monthlyData}>
                          <defs>
                            <linearGradient id="patientsGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#8884d8" stopOpacity={0.1} />
                              <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                          <XAxis dataKey="month" stroke={chartColors.text} />
                          <YAxis stroke={chartColors.text} />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: chartColors.tooltip,
                              borderColor: isLight ? '#e2e8f0' : '#334155',
                              color: chartColors.text
                            }} 
                          />
                          <Legend />
                          <Area type="monotone" dataKey="patients" stroke="#8884d8" fill="url(#patientsGrad)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Age Distribution Bar Chart */}
                  <div className={`rounded-lg border p-6 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"}`}>
                    <h3 className={`text-lg font-semibold mb-4 ${isLight ? "text-slate-900" : "text-white"}`}>Age Distribution</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={ageDistribution}>
                          <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                          <XAxis dataKey="range" stroke={chartColors.text} />
                          <YAxis stroke={chartColors.text} />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: chartColors.tooltip,
                              borderColor: isLight ? '#e2e8f0' : '#334155',
                              color: chartColors.text
                            }} 
                          />
                          <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]}>
                            {ageDistribution.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Performance Radar Chart */}
                  <div className={`rounded-lg border p-6 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-800"}`}>
                    <h3 className={`text-lg font-semibold mb-4 ${isLight ? "text-slate-900" : "text-white"}`}>Performance Metrics</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                          <PolarGrid stroke={chartColors.grid} />
                          <PolarAngleAxis dataKey="subject" stroke={chartColors.text} tick={{ fontSize: 10 }} />
                          <PolarRadiusAxis angle={30} domain={[0, 150]} tick={{ fontSize: 8 }} stroke={chartColors.text} />
                          <Radar name="Current" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                          <Radar name="Target" dataKey="B" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                          <Legend wrapperStyle={{ fontSize: "10px" }} />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: chartColors.tooltip,
                              borderColor: isLight ? '#e2e8f0' : '#334155',
                              color: chartColors.text
                            }} 
                          />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Assigned Patients Section */}
                <main className={`rounded-xl border shadow-sm overflow-hidden ${
                  isLight ? "border-slate-200 bg-white" : "border-slate-700 bg-slate-800"
                }`}>
                  {/* Header with Title and Search */}
                  <div className={`flex flex-col gap-3 border-b p-4 ${
                    isLight ? "border-slate-200" : "border-slate-700"
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <h2 className={`text-2xl font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
                          Assigned Patients
                        </h2>
                      </div>

                      {/* Search and Filters */}
                      <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                        <div className="relative flex-1 sm:min-w-[260px]">
                          <input
                            className={`w-full rounded-lg border px-4 py-2 pl-9 text-sm outline-none transition-colors ${
                              isLight
                                ? "border-slate-200 bg-white text-slate-900 focus:border-slate-300"
                                : "border-slate-700 bg-slate-900 text-slate-100 focus:border-slate-500"
                            }`}
                            placeholder="Search patients..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                          />
                          <SearchIcon sx={{
                            fontSize: 16,
                            color: isLight ? "#94a3b8" : "#64748b",
                            position: "absolute",
                            left: 10,
                            top: "50%",
                            transform: "translateY(-50%)"
                          }} />
                        </div>

                        <button
                          onClick={() => {
                            setDraftFilters(appliedFilters);
                            setShowFilters(true);
                          }}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                            isLight
                              ? "bg-slate-100 text-slate-600 hover:bg-slate-200"
                              : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                          }`}
                        >
                          <FilterListIcon sx={{ fontSize: 16 }} />
                          Filters
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Patient List */}
                  <div className="p-4">
                    {loading ? (
                      <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                          <div key={i} className={`h-20 rounded-lg border animate-pulse ${
                            isLight ? "border-slate-200 bg-slate-100" : "border-slate-700 bg-slate-700"
                          }`} />
                        ))}
                      </div>
                    ) : error ? (
                      <div className={`rounded-lg border-2 border-dashed p-8 text-center ${
                        isLight ? "border-slate-300 bg-slate-50" : "border-slate-700 bg-slate-900/50"
                      }`}>
                        <ErrorIcon sx={{ fontSize: 40, opacity: 0.3, mb: 2 }} />
                        <p className="text-red-500">{error}</p>
                      </div>
                    ) : filtered.length === 0 ? (
                      <div className={`rounded-lg border-2 border-dashed p-8 text-center ${
                        isLight ? "border-slate-300 bg-slate-50" : "border-slate-700 bg-slate-900/50"
                      }`}>
                        <ErrorIcon sx={{ fontSize: 40, opacity: 0.3, mb: 2 }} />
                        <p className={`text-base font-medium ${
                          isLight ? "text-slate-600" : "text-slate-400"
                        }`}>No patients found</p>
                        <p className={`mt-2 text-sm ${
                          isLight ? "text-slate-500" : "text-slate-500"
                        }`}>Try adjusting your search or filters</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filtered.map((patient) => {
                          const isCritical = patient.status === "CRITICAL" || patient.severity === "CRITICAL";
                          const status = getDisplayStatus(patient);
                          const lastUpdated = patient.lastUpdated;

                          return (
                            <div
                              key={patient.id}
                              className={`group relative rounded-lg border p-4 transition-all hover:shadow-md cursor-pointer ${
                                isCritical
                                  ? isLight
                                    ? "bg-gradient-to-r from-red-100/60 to-rose-100/40 border-red-200 hover:border-red-300"
                                    : "bg-gradient-to-r from-red-900/35 to-rose-900/25 border-red-700 hover:border-red-600"
                                  : isLight
                                    ? "bg-gradient-to-r from-emerald-100/60 to-green-100/40 border-emerald-200 hover:border-emerald-300"
                                    : "bg-gradient-to-r from-emerald-900/35 to-green-900/25 border-emerald-700 hover:border-emerald-600"
                              }`}
                              onClick={() => openPatient(patient)}
                            >
                              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                                {/* Patient Info */}
                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                      isCritical
                                        ? "bg-red-100 text-red-700"
                                        : "bg-emerald-100 text-emerald-700"
                                    }`}>
                                      {status}
                                    </span>
                                    {patient.severity && (
                                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                        isCritical
                                          ? "bg-red-100 text-red-700"
                                          : "bg-emerald-100 text-emerald-700"
                                      }`}>
                                        {patient.severity}
                                      </span>
                                    )}
                                    {lastUpdated && (
                                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                                        <AccessTimeIcon sx={{ fontSize: 12, mr: 0.3 }} />
                                        Updated {lastUpdated}
                                      </span>
                                    )}
                                  </div>

                                  <h3 className={`text-base font-semibold truncate ${
                                    isLight ? "text-slate-900" : "text-white"
                                  }`}>
                                    {patient.name}
                                  </h3>

                                  <div className="flex flex-wrap items-center gap-3 mt-2">
                                    <div className="flex items-center gap-1">
                                      <WcIcon sx={{ fontSize: 12, color: isLight ? "#64748b" : "#94a3b8" }} />
                                      <span className={`text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                                        {patient.age ?? "—"} / {patient.gender || '—'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <AccessTimeIcon sx={{ fontSize: 12, color: isLight ? "#64748b" : "#94a3b8" }} />
                                      <span className={`text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                                        {patient.lastUpdated ? `Updated ${patient.lastUpdated}` : "Last update —"}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <LocalHospitalIcon sx={{ fontSize: 12, color: isLight ? "#64748b" : "#94a3b8" }} />
                                      <span className={`text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                                        {patient.diagnosis || patient.note || 'No clinical note yet'}
                                      </span>
                                    </div>
                                  </div>

                                  {patient.note && (
                                    <p className={`text-sm mt-2 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                                      <span className="font-medium">Note:</span> {patient.note}
                                    </p>
                                  )}
                                </div>

                                {/* Actions - Only Add Details and View Details */}
                                <div className="flex items-center gap-2 flex-wrap justify-end">
                                  <button
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                                      isLight
                                        ? "bg-emerald-500 text-white hover:bg-emerald-600"
                                        : "bg-emerald-600 text-white hover:bg-emerald-500"
                                    }`}
                                    onClick={(e) => { 
                                      e.stopPropagation(); 
                                      navigateToPatientDetails(patient);
                                    }}
                                  >
                                    Add Details
                                  </button>

                                  <button
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium text-white transition-colors ${
                                      patient.status === "CRITICAL"
                                        ? 'bg-red-500 hover:bg-red-600'
                                        : 'bg-blue-500 hover:bg-blue-600'
                                    }`}
                                    onClick={(e) => { e.stopPropagation(); openPatient(patient); }}
                                  >
                                    View Details
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </main>

                {/* Weather Info */}
                <div className="flex items-center justify-end gap-2 text-sm">
                  <ThermostatIcon sx={{ fontSize: 16, color: isLight ? '#64748b' : '#94a3b8' }} />
                  <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>31°C</span>
                  <span className={isLight ? 'text-slate-400' : 'text-slate-500'}>|</span>
                  <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>Sunny</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Patient Detail Modal */}
      {selectedPatient && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/40"
          onClick={() => setSelectedPatient(null)}
        >
          <div
            className={`max-h-[90vh] w-full lg:w-[min(800px,96vw)] overflow-y-auto rounded-xl border shadow-lg ${
              selectedPatient.status === "CRITICAL" || selectedPatient.severity === "CRITICAL"
                ? isLight
                  ? "bg-gradient-to-br from-red-100 to-rose-100 border-red-200"
                  : "bg-gradient-to-br from-red-900 to-rose-900 border-red-700"
                : isLight
                  ? "bg-gradient-to-br from-emerald-100 to-green-100 border-emerald-200"
                  : "bg-gradient-to-br from-emerald-900 to-green-900 border-emerald-700"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={`sticky top-0 flex items-center justify-between gap-4 border-b p-4 backdrop-blur-sm z-10 ${
              selectedPatient.status === "CRITICAL" || selectedPatient.severity === "CRITICAL"
                ? isLight
                  ? "bg-red-100 border-red-200"
                  : "bg-red-900 border-red-700"
                : isLight
                  ? "bg-emerald-100 border-emerald-200"
                  : "bg-emerald-900 border-emerald-700"
            }`}>
              <div>
                <h2 className="text-xl font-semibold text-black">
                  {selectedPatient.name}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <span className={`px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium`}>
                    {selectedPatient.status}
                  </span>
                  {selectedPatient.severity && (
                    <span className={`px-2 py-0.5 rounded-full font-medium ${
                      selectedPatient.severity === "CRITICAL"
                        ? "bg-red-100 text-red-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}>
                      {selectedPatient.severity}
                    </span>
                  )}
                </div>
              </div>
              <button
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-medium hover:bg-slate-200 transition-colors"
                onClick={() => setSelectedPatient(null)}
              >
                Close
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 lg:p-6">
              {patientDetails.loading && (
                <p className={`mb-4 text-sm ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                  Fetching latest details...
                </p>
              )}
              {patientDetails.error && (
                <p className="mb-4 text-sm text-red-500">{patientDetails.error}</p>
              )}
              {/* Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {[
                  { label: "Age / Gender", value: `${selectedPatient.age ?? '—'} / ${selectedPatient.gender || '—'}`, icon: <WcIcon />, iconColor: isLight ? "#0f766e" : "#2dd4bf" },
                  { label: "Blood Pressure", value: latestVitals?.bp_systolic && latestVitals?.bp_diastolic ? `${latestVitals.bp_systolic}/${latestVitals.bp_diastolic}` : "—", icon: <MonitorHeartIcon />, iconColor: isLight ? "#e11d48" : "#fb7185" },
                  { label: "SpO₂", value: latestVitals?.spo2 ?? selectedPatient.spo2 ?? '—', icon: <AirIcon />, iconColor: isLight ? "#0284c7" : "#38bdf8" },
                  { label: "Pulse", value: latestVitals?.pulse ?? '—', icon: <FavoriteIcon />, iconColor: isLight ? "#db2777" : "#f472b6" },
                  { label: "Temperature", value: latestVitals?.temperature_c ?? '—', icon: <ThermostatIcon />, iconColor: isLight ? "#f59e0b" : "#fbbf24" },
                  { label: "Resp. Rate", value: latestVitals?.respiratory_rate ?? '—', icon: <OpacityIcon />, iconColor: isLight ? "#7c3aed" : "#a78bfa" },
                  { label: "Last Updated", value: selectedPatient.lastUpdated || '—', icon: <AccessTimeIcon />, iconColor: isLight ? "#475569" : "#cbd5e1" },
                  { label: "Diagnosis", value: selectedPatient.diagnosis || selectedPatient.note || '—', icon: <LocalHospitalIcon />, iconColor: isLight ? "#059669" : "#34d399" },
                ].map((item, idx) => (
                  <div key={idx} className={`rounded-lg border p-3 ${
                    selectedPatient.status === "CRITICAL" || selectedPatient.severity === "CRITICAL"
                      ? isLight
                        ? "bg-red-50/70 border-red-200"
                        : "bg-red-900/25 border-red-700"
                      : isLight
                        ? "bg-emerald-50/70 border-emerald-200"
                        : "bg-emerald-900/25 border-emerald-700"
                  }`}>
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-black">
                        {React.cloneElement(item.icon, { sx: { fontSize: 14, color: item.iconColor } })}
                      </span>
                      <span className="text-xs font-medium text-black">
                        {item.label}
                      </span>
                    </div>
                    <p className={`text-sm font-medium truncate ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Note */}
              {selectedPatient.note && (
                <div className={`rounded-lg border p-4 mb-4 ${
                  isLight ? "border-slate-200 bg-slate-50" : "border-slate-700 bg-slate-800"
                }`}>
                  <p className={`text-sm ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                    <span className="font-medium">Note:</span> {selectedPatient.note}
                  </p>
                </div>
              )}

              {/* Recent reports */}
              <div className={`rounded-lg border p-4 ${
                isLight ? "border-slate-200 bg-slate-50" : "border-slate-700 bg-slate-800"
              }`}>
                <h3 className="font-medium mb-3 flex items-center gap-2 text-sm text-black">
                  <MonitorHeartIcon sx={{ fontSize: 16, color: "#3b82f6" }} />
                  Recent reports
                </h3>
                <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
                  {vitalsData.map((vital, idx) => (
                    <div key={idx} className="text-center">
                      <div className={`p-2 rounded-lg ${
                        isLight ? "bg-white" : "bg-slate-700"
                      }`}>
                        <div className="text-sm font-semibold">{vital.value}</div>
                        <div className="text-xs text-slate-500">{vital.unit}</div>
                      </div>
                      <div className="text-xs mt-1 truncate">{vital.name}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons in Modal */}
              <div className="flex items-center justify-end gap-2 mt-4">
                <button
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isLight
                      ? "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                  onClick={() => setSelectedPatient(null)}
                >
                  Close
                </button>
                <button
                  className={`px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors ${
                    isLight
                      ? "bg-emerald-500 hover:bg-emerald-600"
                      : "bg-emerald-600 hover:bg-emerald-500"
                  }`}
                  onClick={() => {
                    setSelectedPatient(null);
                    navigateToPatientDetails(selectedPatient);
                  }}
                >
                  Add Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters Popup */}
      {showFilters && (
        <div
          className="fixed inset-0 z-[1090] flex items-center justify-center p-4 bg-black/35"
          onClick={() => setShowFilters(false)}
        >
          <div
            className={`w-full max-w-md max-h-[88vh] overflow-y-auto rounded-2xl border shadow-xl p-4 ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className={`text-lg font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>
                  Filter Patients
                </h3>
                <p className={`text-xs mt-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                  Pick chips and apply
                </p>
              </div>
              <button
                type="button"
                className={`px-2 py-1 rounded-lg text-xs font-medium ${
                  isLight ? "bg-slate-100 text-slate-600 hover:bg-slate-200" : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                }`}
                onClick={() => setShowFilters(false)}
              >
                Close
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className={`text-xs font-semibold mb-2 ${isLight ? "text-slate-700" : "text-slate-200"}`}>Severity</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "All", value: "ALL" },
                    { label: "Critical", value: "CRITICAL" },
                    { label: "Normal", value: "NORMAL" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={chipBaseCls(draftFilters.severity === opt.value)}
                      onClick={() => setDraftFilters((prev) => ({ ...prev, severity: opt.value }))}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className={`text-xs font-semibold mb-2 ${isLight ? "text-slate-700" : "text-slate-200"}`}>Status</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "All", value: "ALL" },
                    { label: "Critical", value: "CRITICAL" },
                    { label: "Stable", value: "STABLE" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={chipBaseCls(draftFilters.status === opt.value)}
                      onClick={() => setDraftFilters((prev) => ({ ...prev, status: opt.value }))}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className={`text-xs font-semibold mb-2 ${isLight ? "text-slate-700" : "text-slate-200"}`}>Sort</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "Time", value: "TIME" },
                    { label: "Distance", value: "DISTANCE" },
                    { label: "Severity", value: "SEVERITY" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={chipBaseCls(draftFilters.sort === opt.value)}
                      onClick={() => setDraftFilters((prev) => ({ ...prev, sort: opt.value }))}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-2">
              <button
                type="button"
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  isLight ? "bg-amber-100 text-amber-700 hover:bg-amber-200" : "bg-amber-900/40 text-amber-200 hover:bg-amber-900/60"
                }`}
                onClick={() =>
                  setDraftFilters({ severity: "ALL", status: "ALL", sort: "TIME" })
                }
              >
                Clear All
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                  }`}
                  onClick={() => setShowFilters(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    isLight ? "bg-emerald-500 text-white hover:bg-emerald-600" : "bg-emerald-600 text-white hover:bg-emerald-700"
                  }`}
                  onClick={() => {
                    setAppliedFilters(draftFilters);
                    setShowFilters(false);
                  }}
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
