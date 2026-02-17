// DoctorDashboard.jsx - Professional Edition
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";

// Material UI Icons
import SearchIcon from '@mui/icons-material/Search';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import WarningIcon from '@mui/icons-material/Warning';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PeopleIcon from '@mui/icons-material/People';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import FavoriteIcon from '@mui/icons-material/Favorite';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import AirIcon from '@mui/icons-material/Air';
import OpacityIcon from '@mui/icons-material/Opacity';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ErrorIcon from '@mui/icons-material/Error';
import VerifiedIcon from '@mui/icons-material/Verified';
import RefreshIcon from '@mui/icons-material/Refresh';
import FilterListIcon from '@mui/icons-material/FilterList';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import BedIcon from '@mui/icons-material/Bed';
import WcIcon from '@mui/icons-material/Wc';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';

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
  const [isPageLoaded, setIsPageLoaded] = useState(false);

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("bellor_theme");
    return saved === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    localStorage.setItem("bellor_theme", theme);
    document.body.className = theme;
    setIsPageLoaded(true);
  }, [theme]);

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
        return (
          p.name?.toLowerCase().includes(q) || 
          p.id?.toLowerCase().includes(q) ||
          p.ward?.toLowerCase().includes(q)
        );
      });
  }, [patients, query, filter]);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const openPatient = (p) => {
    navigate(`/doctor/patient/${p.id}`, { state: { patient: p, theme } });
  };

  const toggleExpand = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const toggleTheme = () => {
    setTheme((t) => (t === "light" ? "dark" : "light"));
  };

  const refreshData = () => {
    setLoading(true);
    loadPatients();
  };

  const isLight = theme === "light";

  return (
    <div className={`relative min-h-screen overflow-hidden ${
      isLight 
        ? 'bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100' 
        : 'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950'
    }`}>
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob" />
        <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000" />
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000" />
      </div>

      {/* Main Content */}
      <div className={`relative z-10 min-h-screen p-4 lg:p-6 transition-opacity duration-700 ${
        isPageLoaded ? "opacity-100" : "opacity-0"
      }`}>
        <div className="mx-auto max-w-[1600px]">
          {/* Header */}
          <div className="mb-6 lg:mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-md" />
                <div className="relative w-12 h-12 lg:w-14 lg:h-14 rounded-2xl bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center text-white text-xl lg:text-2xl font-bold">
                  👨‍⚕️
                </div>
              </div>
              <div>
                <h1 className="text-xl lg:text-2xl font-bold flex items-center gap-2">
                  <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    {doctorName}
                  </span>
                  <VerifiedIcon sx={{ fontSize: 18, color: '#3b82f6' }} />
                </h1>
                <p className={`text-xs lg:text-sm flex items-center gap-1 ${
                  isLight ? 'text-slate-600' : 'text-slate-400'
                }`}>
                  <LocalHospitalIcon sx={{ fontSize: 14 }} />
                  {hospitalName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={refreshData}
                className={`p-2.5 rounded-xl border transition-all duration-300 hover:rotate-180 ${
                  isLight 
                    ? 'border-slate-200 bg-white/90 text-slate-700 hover:bg-white' 
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <RefreshIcon sx={{ fontSize: 20 }} />
              </button>
              
              <button
                onClick={toggleTheme}
                className={`p-2.5 rounded-xl border transition-all duration-300 hover:scale-110 ${
                  isLight 
                    ? 'border-slate-200 bg-white/90 text-slate-700 hover:bg-white' 
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {theme === "light" ? <DarkModeIcon sx={{ fontSize: 20 }} /> : <LightModeIcon sx={{ fontSize: 20 }} />}
              </button>
              
              <button
                onClick={logout}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all duration-300 hover:-translate-y-0.5 ${
                  isLight 
                    ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100' 
                    : 'border-red-800 bg-red-900/30 text-red-400 hover:bg-red-900/50'
                }`}
              >
                <LogoutIcon sx={{ fontSize: 18 }} />
                <span className="hidden sm:inline text-sm font-bold">Logout</span>
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6 mb-6 lg:mb-8">
            {/* Total Patients */}
            <div className={`relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
            }`}>
              <div className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 rounded-full bg-blue-500/10" />
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-sm font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Total Patients
                  </span>
                  <PeopleIcon sx={{ fontSize: 24, color: '#3b82f6' }} />
                </div>
                <div className="text-3xl lg:text-4xl font-bold text-blue-500">{totalAnim}</div>
                <div className={`mt-2 text-xs ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                  Under your care
                </div>
              </div>
            </div>

            {/* Critical Patients */}
            <div className={`relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
            }`}>
              <div className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 rounded-full bg-red-500/10" />
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-sm font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Critical
                  </span>
                  <WarningIcon sx={{ fontSize: 24, color: '#ef4444' }} />
                </div>
                <div className="text-3xl lg:text-4xl font-bold text-red-500">{criticalAnim}</div>
                <div className={`mt-2 text-xs ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                  Require immediate attention
                </div>
              </div>
            </div>

            {/* Stable Patients */}
            <div className={`relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
            }`}>
              <div className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 rounded-full bg-emerald-500/10" />
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-sm font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Stable
                  </span>
                  <CheckCircleIcon sx={{ fontSize: 24, color: '#10b981' }} />
                </div>
                <div className="text-3xl lg:text-4xl font-bold text-emerald-500">{stableAnim}</div>
                <div className={`mt-2 text-xs ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                  Routine monitoring
                </div>
              </div>
            </div>
          </div>

          {/* Patient List Card */}
          <div className={`rounded-2xl border shadow-2xl backdrop-blur-xl overflow-hidden ${
            isLight ? 'bg-white/95 border-slate-200' : 'bg-slate-900/95 border-slate-700'
          }`}>
            {/* Card Header */}
            <div className={`p-4 lg:p-6 border-b ${
              isLight ? 'border-slate-200' : 'border-slate-700'
            }`}>
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <h2 className="text-lg lg:text-xl font-bold flex items-center gap-2">
                    <FavoriteIcon sx={{ fontSize: 24, color: '#ef4444' }} />
                    Assigned Patients
                  </h2>
                  <p className={`text-xs lg:text-sm mt-1 ${
                    isLight ? 'text-slate-600' : 'text-slate-400'
                  }`}>
                    Click on a patient card to expand quick view, or use View Details for full workflow
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  {/* Search */}
                  <div className="relative">
                    <input
                      className={`w-full sm:w-64 rounded-xl border px-4 py-2.5 pl-10 text-sm outline-none transition-all focus:ring-2 ${
                        isLight 
                          ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                          : 'border-slate-700 bg-slate-800/50 focus:border-blue-400 focus:ring-blue-400/20'
                      }`}
                      placeholder="Search patients..."
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                    <SearchIcon sx={{ 
                      fontSize: 16, 
                      color: isLight ? '#94a3b8' : '#64748b',
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)'
                    }} />
                  </div>

                  {/* Filters */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => setFilter("ALL")}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
                        filter === "ALL"
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                          : isLight
                            ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setFilter("CRITICAL")}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
                        filter === "CRITICAL"
                          ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white'
                          : isLight
                            ? 'bg-red-50 text-red-600 hover:bg-red-100'
                            : 'bg-red-900/30 text-red-400 hover:bg-red-900/50'
                      }`}
                    >
                      Critical
                    </button>
                    <button
                      onClick={() => setFilter("STABLE")}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
                        filter === "STABLE"
                          ? 'bg-gradient-to-r from-emerald-500 to-green-500 text-white'
                          : isLight
                            ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                            : 'bg-emerald-900/30 text-emerald-400 hover:bg-emerald-900/50'
                      }`}
                    >
                      Stable
                    </button>
                  </div>
                </div>
              </div>

              {/* Results count */}
              <div className={`mt-4 text-xs font-medium ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}>
                Showing {filtered.length} of {total} patients
              </div>
            </div>

            {/* Patient List */}
            <div className="p-4 lg:p-6 max-h-[600px] overflow-y-auto scrollbar-thin">
              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className={`h-24 rounded-xl animate-pulse ${
                      isLight ? 'bg-slate-100' : 'bg-slate-800'
                    }`} />
                  ))}
                </div>
              ) : error ? (
                <div className="p-8 text-center">
                  <ErrorIcon sx={{ fontSize: 48, color: '#ef4444', mb: 2, opacity: 0.5 }} />
                  <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>{error}</p>
                  <button
                    onClick={refreshData}
                    className="mt-4 px-6 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm font-bold"
                  >
                    Try Again
                  </button>
                </div>
              ) : filtered.length === 0 ? (
                <div className={`p-8 text-center rounded-xl border-2 border-dashed ${
                  isLight ? 'border-slate-200' : 'border-slate-700'
                }`}>
                  <PeopleIcon sx={{ fontSize: 48, color: isLight ? '#94a3b8' : '#475569', mb: 2 }} />
                  <p className={`text-sm font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    No patients found
                  </p>
                  <p className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                    Try adjusting your search or filters
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filtered.map((p, idx) => {
                    const isCritical = p.status === "CRITICAL";
                    const expanded = openId === p.id;

                    return (
                      <div
                        key={p.id}
                        className={`group relative rounded-xl border transition-all duration-300 hover:shadow-lg ${
                          expanded ? 'scale-[1.01]' : 'hover:scale-[1.01]'
                        } ${
                          isCritical
                            ? isLight
                              ? 'bg-gradient-to-r from-red-50/50 to-orange-50/50 border-red-200 hover:border-red-300'
                              : 'bg-gradient-to-r from-red-900/20 to-red-800/20 border-red-800 hover:border-red-700'
                            : isLight
                              ? 'bg-gradient-to-r from-emerald-50/50 to-blue-50/50 border-emerald-200 hover:border-emerald-300'
                              : 'bg-gradient-to-r from-emerald-900/20 to-blue-900/20 border-emerald-800 hover:border-emerald-700'
                        }`}
                        style={{ animation: `slideIn 0.3s ease-out ${idx * 0.05}s both` }}
                      >
                        {/* Status Strip */}
                        <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl ${
                          isCritical ? 'bg-gradient-to-b from-red-500 to-orange-500' : 'bg-gradient-to-b from-emerald-500 to-green-500'
                        }`} />

                        <div className="p-4 lg:p-5 pl-5">
                          {/* Main Row */}
                          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                            {/* Patient Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-2">
                                <span className={`text-lg lg:text-xl font-bold truncate ${
                                  isCritical
                                    ? isLight ? 'text-red-900' : 'text-red-300'
                                    : isLight ? 'text-emerald-900' : 'text-emerald-300'
                                }`}>
                                  {p.name}
                                </span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  isCritical
                                    ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white'
                                    : 'bg-gradient-to-r from-emerald-500 to-green-500 text-white'
                                }`}>
                                  {p.status}
                                </span>
                              </div>

                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
                                <div className="flex items-center gap-2">
                                  <WcIcon sx={{ fontSize: 14, color: isLight ? '#64748b' : '#94a3b8' }} />
                                  <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                    {p.age || '--'} / {p.gender || '--'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <BedIcon sx={{ fontSize: 14, color: isLight ? '#64748b' : '#94a3b8' }} />
                                  <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                    {p.ward || '--'} • {p.bed || '--'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <MonitorHeartIcon sx={{ fontSize: 14, color: isLight ? '#64748b' : '#94a3b8' }} />
                                  <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                    BP: {p.bp || '--'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <AirIcon sx={{ fontSize: 14, color: isLight ? '#64748b' : '#94a3b8' }} />
                                  <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                    SpO₂: {p.spo2 || '--'}
                                  </span>
                                </div>
                              </div>

                              {p.note && (
                                <div className={`mt-3 text-xs ${
                                  isLight ? 'text-slate-500' : 'text-slate-400'
                                }`}>
                                  <span className="font-bold">Note:</span> {p.note}
                                </div>
                              )}
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleExpand(p.id);
                                }}
                                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all duration-300 hover:-translate-y-0.5 ${
                                  isLight
                                    ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                }`}
                              >
                                {expanded ? 'Show Less' : 'Quick View'}
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openPatient(p);
                                }}
                                className={`flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
                                  isCritical
                                    ? 'bg-gradient-to-r from-red-500 to-orange-500 hover:shadow-red-500/30'
                                    : 'bg-gradient-to-r from-blue-500 to-purple-500 hover:shadow-blue-500/30'
                                }`}
                              >
                                View Details
                                <ArrowForwardIcon sx={{ fontSize: 14 }} />
                              </button>
                            </div>
                          </div>

                          {/* Expanded Section */}
                          {expanded && (
                            <div className="mt-4 pt-4 border-t animate-slideDown ${
                              isLight ? 'border-slate-200' : 'border-slate-700'
                            }">
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div className={`p-3 rounded-xl ${
                                  isLight ? 'bg-slate-50' : 'bg-slate-800/50'
                                }`}>
                                  <h4 className="text-xs font-bold mb-2 flex items-center gap-1">
                                    <MonitorHeartIcon sx={{ fontSize: 14, color: '#3b82f6' }} />
                                    Quick Actions
                                  </h4>
                                  <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                    Add vitals, update diagnosis, upload reports, and create prescriptions from the patient workflow.
                                  </p>
                                </div>
                                <div className={`p-3 rounded-xl ${
                                  isLight ? 'bg-slate-50' : 'bg-slate-800/50'
                                }`}>
                                  <h4 className="text-xs font-bold mb-2 flex items-center gap-1">
                                    <WarningIcon sx={{ fontSize: 14, color: isCritical ? '#ef4444' : '#10b981' }} />
                                    Clinical Alert
                                  </h4>
                                  <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                    {isCritical 
                                      ? 'Critical case – monitor vitals closely and prepare for immediate intervention.'
                                      : 'Stable case – routine monitoring and follow-up as scheduled.'}
                                  </p>
                                </div>
                              </div>
                              
                              {/* Last Updated */}
                              {p.lastUpdated && (
                                <div className={`mt-3 flex items-center gap-1 text-[10px] ${
                                  isLight ? 'text-slate-400' : 'text-slate-500'
                                }`}>
                                  <AccessTimeIcon sx={{ fontSize: 10 }} />
                                  Last updated: {p.lastUpdated}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-blob {
          animation: blob 7s infinite;
        }
        
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        
        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }
        
        .scrollbar-thin::-webkit-scrollbar {
          width: 4px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          border-radius: 20px;
          background: ${isLight ? '#cbd5e1' : '#475569'};
        }
      `}</style>
    </div>
  );
}