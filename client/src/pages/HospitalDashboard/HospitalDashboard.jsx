// HospitalDashboard.jsx - Professional Edition
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import Sidebar from "../../components/common/Sidebar";
import DashboardHeader from "../../components/common/DashboardHeader";
import himg1 from "../../assets/images/himg1.jpg";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  ComposedChart, Scatter
} from 'recharts';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import WarningIcon from '@mui/icons-material/Warning';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import FavoriteIcon from '@mui/icons-material/Favorite';
import PeopleIcon from '@mui/icons-material/People';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import GetAppIcon from '@mui/icons-material/GetApp';
import FilterListIcon from '@mui/icons-material/FilterList';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import StarIcon from '@mui/icons-material/Star';
import ShieldIcon from '@mui/icons-material/Shield';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import TrackChangesIcon from '@mui/icons-material/TrackChanges';
import BoltIcon from '@mui/icons-material/Bolt';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import OpacityIcon from '@mui/icons-material/Opacity';
import AirIcon from '@mui/icons-material/Air';
import ThermostatIcon from '@mui/icons-material/Thermostat';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import SpeedIcon from '@mui/icons-material/Speed';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import PersonIcon from '@mui/icons-material/Person';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import BedIcon from '@mui/icons-material/Bed';
import BiotechIcon from '@mui/icons-material/Biotech';
import ScienceIcon from '@mui/icons-material/Science';
import VaccinesIcon from '@mui/icons-material/Vaccines';
import BloodtypeIcon from '@mui/icons-material/Bloodtype';
import EmergencyIcon from '@mui/icons-material/Emergency';
import WeekendIcon from '@mui/icons-material/Weekend';
import RefreshIcon from '@mui/icons-material/Refresh';
import ShareIcon from '@mui/icons-material/Share';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';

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
  const [viewMode, setViewMode] = useState("INCOMING");
  const [openItem, setOpenItem] = useState(null);
  const [dischargeBusyId, setDischargeBusyId] = useState("");
  const [language, setLanguage] = useState(localStorage.getItem("dashboard-lang") || "EN");
  const [timeRange, setTimeRange] = useState("24h");
  const [showStats, setShowStats] = useState(true);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [selectedChart, setSelectedChart] = useState("area");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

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
  }, []);

  useEffect(() => {
    const t = setInterval(() => loadDashboardData(true), REFRESH_MS);
    return () => clearInterval(t);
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
          x.patientName, x.name, x.driverName, x.vehicleNumber,
          x.vehicle, x.staffPhone, x.status, x.ambulanceName, x.ambulanceType
        ].map((v) => String(v || "").toLowerCase()).join(" | ");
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

  // Enhanced Chart Data
  const generateHourlyData = () => {
    const hours = 24;
    const data = [];
    for (let i = 0; i < hours; i++) {
      data.push({
        hour: `${i}:00`,
        incoming: Math.floor(Math.random() * 8) + 2,
        critical: Math.floor(Math.random() * 4),
        normal: Math.floor(Math.random() * 6) + 1,
        responseTime: Math.floor(Math.random() * 15) + 5,
        satisfaction: Math.floor(Math.random() * 20) + 80,
      });
    }
    return data;
  };

  const generateDailyData = () => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map(day => ({
      day,
      patients: Math.floor(Math.random() * 30) + 20,
      emergencies: Math.floor(Math.random() * 10) + 5,
      surgeries: Math.floor(Math.random() * 8) + 2,
    }));
  };

  const generateVitalsData = () => {
    return [
      { name: 'Heart Rate', value: 85, unit: 'bpm', icon: <FavoriteBorderIcon sx={{ fontSize: 16 }} />, normal: '60-100', status: 'normal' },
      { name: 'BP Systolic', value: 120, unit: 'mmHg', icon: <MonitorHeartIcon sx={{ fontSize: 16 }} />, normal: '90-120', status: 'normal' },
      { name: 'BP Diastolic', value: 80, unit: 'mmHg', icon: <MonitorHeartIcon sx={{ fontSize: 16 }} />, normal: '60-80', status: 'normal' },
      { name: 'SpO2', value: 98, unit: '%', icon: <AirIcon sx={{ fontSize: 16 }} />, normal: '95-100', status: 'normal' },
      { name: 'Temperature', value: 37.2, unit: '°C', icon: <ThermostatIcon sx={{ fontSize: 16 }} />, normal: '36.5-37.5', status: 'normal' },
      { name: 'Respiratory', value: 16, unit: '/min', icon: <OpacityIcon sx={{ fontSize: 16 }} />, normal: '12-20', status: 'normal' }
    ];
  };

  const generateDepartmentData = () => {
    return [
      { name: 'Emergency', occupancy: 85, patients: 24, staff: 12, color: '#ef4444' },
      { name: 'ICU', occupancy: 92, patients: 18, staff: 24, color: '#f97316' },
      { name: 'Cardiology', occupancy: 70, patients: 32, staff: 18, color: '#3b82f6' },
      { name: 'Pediatrics', occupancy: 65, patients: 28, staff: 15, color: '#10b981' },
      { name: 'Orthopedics', occupancy: 55, patients: 20, staff: 10, color: '#8b5cf6' },
    ];
  };

  const hourlyData = generateHourlyData();
  const dailyData = generateDailyData();
  const vitalsData = generateVitalsData();
  const departmentData = generateDepartmentData();
  
  const pieData = [
    { name: 'Critical', value: kpis.critical, color: '#ef4444' },
    { name: 'Normal', value: kpis.normal, color: '#10b981' },
    { name: 'Arrived', value: kpis.arrived, color: '#3b82f6' },
    { name: 'Admitted', value: kpis.admitted, color: '#8b5cf6' }
  ];

  const radarData = [
    { subject: 'Response Time', A: 120, B: 110, fullMark: 150 },
    { subject: 'Patient Care', A: 98, B: 130, fullMark: 150 },
    { subject: 'Facilities', A: 86, B: 130, fullMark: 150 },
    { subject: 'Staff Efficiency', A: 99, B: 100, fullMark: 150 },
    { subject: 'Equipment', A: 85, B: 90, fullMark: 150 },
    { subject: 'Satisfaction', A: 65, B: 85, fullMark: 150 },
  ];

  const hospitalName = me?.hospitalName || "Hospital";
  const isLight = theme === "light";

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
          distanceKm: typeof item.distanceKm === "number" ? item.distanceKm.toFixed(1) : "",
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

  const panelTitle = viewMode === "DASHBOARD" ? "Analytics Dashboard" :
    viewMode === "ARRIVED" ? "Arrived Patients" :
    viewMode === "ADMITTED" ? "Admitted Patients" :
    viewMode === "DISCHARGED" ? "Discharged Patients" :
    "Incoming Ambulances";

  const sidebarSubtitle = `${now.toLocaleDateString(undefined, {
    weekday: "short", year: "numeric", month: "short", day: "numeric"
  })} | ${now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;

  const sidebarActiveItem = viewMode === "DASHBOARD" ? "dashboard" :
    viewMode === "ARRIVED" ? "arrived" :
    viewMode === "ADMITTED" ? "admitted" :
    viewMode === "DISCHARGED" ? "discharged" :
    tab === "ALL" ? "all" :
    tab === "CRITICAL" ? "critical" :
    tab === "NORMAL" ? "normal" : "all";

  const sidebarSections = [
    {
      title: "Severity",
      items: [
        { id: "all", label: "All Ambulances", short: "AL", icon: "Layers" },
        { id: "critical", label: "Critical", short: "CR", icon: "Warning" },
        { id: "normal", label: "Normal", short: "NR", icon: "Timeline" },
      ],
    },
    {
      title: "Navigation",
      items: [
        { id: "dashboard", label: "Analytics", short: "DB", icon: "Dashboard" },
        { id: "arrived", label: "Arrived Patients", short: "AR", icon: "People" },
        { id: "admitted", label: "Admitted Patients", short: "AD", icon: "Favorite" },
        { id: "discharged", label: "Discharged Patients", short: "DC", icon: "CheckCircle" },
      ],
    },
    {
      title: "Quick Actions",
      items: [
        { id: "add-doctor", label: "Add Doctor", short: "+", icon: "PersonAdd" },
        { id: "toggle-theme", label: theme === "light" ? "Dark Mode" : "Light Mode", short: "TH", icon: "Theme" },
        { id: "logout", label: "Logout", short: "LO", icon: "Logout" },
      ],
    },
  ];

  const onSidebarSelect = (id) => {
    if (id === "dashboard") { setViewMode("DASHBOARD"); setTab("ALL"); }
    else if (id === "arrived") { setViewMode("ARRIVED"); setTab("ALL"); }
    else if (id === "admitted") { setViewMode("ADMITTED"); setTab("ALL"); }
    else if (id === "discharged") { setViewMode("DISCHARGED"); setTab("ALL"); }
    else if (id === "all") { setViewMode("INCOMING"); setTab("ALL"); }
    else if (id === "critical") { setViewMode("INCOMING"); setTab("CRITICAL"); }
    else if (id === "normal") { setViewMode("INCOMING"); setTab("NORMAL"); }
    else if (id === "add-doctor") { onAddDoctor(); }
    else if (id === "toggle-theme") { toggleTheme(); }
    else if (id === "logout") { logout(); }
    
    setIsMobileMenuOpen(false);
  };

  const onChatClick = () => {
    window.alert(language === "HI" ? "Chat support jald aa raha hai." : "Chat support is coming soon.");
  };

  const showPatientData = viewMode !== "DASHBOARD";

  // Enhanced Stat Card Component
  const StatCard = ({ title, value, icon: Icon, trend, color, subtitle, onClick, details, joined = false }) => (
    <div
      className={`relative overflow-hidden transition-all duration-500 cursor-pointer group ${
        joined
          ? `${isLight ? "bg-white" : "bg-slate-900"}`
          : `rounded-2xl border ${
              isLight
                ? "bg-white/90 border-slate-200/50 hover:border-slate-300/50 hover:shadow-2xl hover:shadow-slate-200/50"
                : "bg-slate-800/90 border-slate-700/50 hover:border-slate-600/50 hover:shadow-2xl hover:shadow-slate-900/50"
            } ${hoveredCard === title ? "scale-105" : ""}`
      }`}
      onMouseEnter={() => setHoveredCard(title)}
      onMouseLeave={() => setHoveredCard(null)}
      onClick={onClick}
    >
      {/* Animated Background */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
        <div className="absolute top-0 right-0 w-64 h-64 -mr-32 -mt-32 rounded-full opacity-20 animate-pulse"
          style={{ background: `radial-gradient(circle, ${color} 0%, transparent 70%)` }}
        />
      </div>
      
      <div className="relative p-4 lg:p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <p className={`text-xs lg:text-sm font-medium truncate ${
              isLight ? 'text-slate-600' : 'text-slate-400'
            }`}>{title}</p>
            <p className={`text-2xl lg:text-3xl font-bold mt-1 lg:mt-2 ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}>{value}</p>
            {subtitle && (
              <p className={`text-[10px] lg:text-xs mt-1 lg:mt-2 truncate ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}>{subtitle}</p>
            )}
          </div>
          <div className={`p-2 lg:p-3 rounded-xl transition-all duration-300 group-hover:scale-110 group-hover:rotate-3`}
            style={{ backgroundColor: `${color}20` }}>
            <Icon sx={{ fontSize: 20, lg: 24, color: color }} />
          </div>
        </div>
        
        {trend && (
          <div className="flex items-center mt-2 lg:mt-4">
            {trend > 0 ? (
              <TrendingUpIcon sx={{ fontSize: 14, lg: 16, color: '#10b981', mr: 0.5 }} />
            ) : (
              <TrendingDownIcon sx={{ fontSize: 14, lg: 16, color: '#ef4444', mr: 0.5 }} />
            )}
            <span className={`text-[10px] lg:text-xs font-medium ${
              trend > 0 ? 'text-emerald-500' : 'text-red-500'
            }`}>
              {Math.abs(trend)}% vs last hour
            </span>
          </div>
        )}
        
        {details && (
          <div className="mt-2 lg:mt-3 grid grid-cols-2 gap-1 lg:gap-2">
            {details.map((detail, idx) => (
              <div key={idx} className={`text-[8px] lg:text-xs ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}>
                {detail.label}: <span className="font-bold">{detail.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className={`relative min-h-screen overflow-hidden ${
      isLight 
        ? 'bg-gradient-to-br from-slate-50 via-slate-100 to-slate-200' 
        : 'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950'
    }`}>
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob" />
        <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000" />
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex h-screen overflow-hidden">
        {/* Sidebar - Hidden on mobile by default, shown when menu is open */}
        <div className={`
          fixed lg:relative inset-y-0 left-0 z-30 transform transition-transform duration-300 ease-in-out
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <Sidebar
            title={hospitalName}
            subtitle={sidebarSubtitle}
            logoSrc={himg1}
            isLight={isLight}
            sections={sidebarSections}
            activeItem={sidebarActiveItem}
            onSelect={onSidebarSelect}
          />
        </div>

        {/* Mobile Menu Overlay */}
        {isMobileMenuOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-20 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden lg:pb-4">
          <div className={`sticky top-0 z-20 pb-3 lg:pb-4 ${isLight ? "bg-slate-100/90" : "bg-slate-900/90"} backdrop-blur-xl`}>
            <DashboardHeader
              isLight={isLight}
              language={language}
              onLanguageChange={onLanguageChange}
              onChatClick={onChatClick}
              onMenuClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              isMobileMenuOpen={isMobileMenuOpen}
            />
          </div>

          <div className="flex-1 overflow-y-auto">
            {/* KPI Cards - Dashboard only */}
            {viewMode === "DASHBOARD" && (
              <div className={`mb-4 lg:mb-8 rounded-2xl p-px ${isLight ? "bg-slate-200/80" : "bg-slate-700/80"}`}>
                <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-2xl">
                  <StatCard
                    joined
                    title="In Transit"
                    value={items.length}
                    icon={BoltIcon}
                    trend={+12}
                    color="#3b82f6"
                    subtitle={`${kpis.onWay} active`}
                    details={[
                      { label: 'Critical', value: kpis.critical },
                      { label: 'Normal', value: kpis.normal }
                    ]}
                    onClick={() => setViewMode("INCOMING")}
                  />
                  <StatCard
                    joined
                    title="Arrived"
                    value={kpis.arrived}
                    icon={CheckCircleIcon}
                    trend={+8}
                    color="#10b981"
                    subtitle="Ready for admission"
                    onClick={() => setViewMode("ARRIVED")}
                  />
                  <StatCard
                    joined
                    title="Admitted"
                    value={kpis.admitted}
                    icon={FavoriteIcon}
                    trend={-3}
                    color="#8b5cf6"
                    subtitle="Under treatment"
                    onClick={() => setViewMode("ADMITTED")}
                  />
                  <StatCard
                    joined
                    title="Critical"
                    value={kpis.critical}
                    icon={WarningIcon}
                    trend={+5}
                    color="#ef4444"
                    subtitle="Require immediate attention"
                    onClick={() => { setViewMode("INCOMING"); setTab("CRITICAL"); }}
                  />
                </div>
              </div>
            )}

          {/* Analytics Section */}
          {viewMode === "DASHBOARD" && (
            <div className="space-y-4 lg:space-y-6 mb-4 lg:mb-8">
              {/* Chart Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h2 className={`text-lg lg:text-xl font-bold ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}>Analytics Overview</h2>
                  <button
                    onClick={() => loadDashboardData(true)}
                    className={`p-2 rounded-xl transition-all duration-300 hover:rotate-180 ${
                      isLight ? 'hover:bg-slate-100' : 'hover:bg-slate-800'
                    }`}
                  >
                    <RefreshIcon sx={{ fontSize: 16, color: isLight ? '#64748b' : '#94a3b8' }} />
                  </button>
                </div>
                
                <div className="flex items-center gap-2">
                  <select
                    value={timeRange}
                    onChange={(e) => setTimeRange(e.target.value)}
                    className={`px-3 py-2 rounded-xl text-sm font-medium border ${
                      isLight 
                        ? 'bg-white border-slate-200 text-slate-900' 
                        : 'bg-slate-800 border-slate-700 text-white'
                    }`}
                  >
                    <option value="24h">Last 24 Hours</option>
                    <option value="7d">Last 7 Days</option>
                    <option value="30d">Last 30 Days</option>
                  </select>
                  
                  <div className={`flex rounded-xl overflow-hidden border ${
                    isLight ? 'border-slate-200' : 'border-slate-700'
                  }`}>
                    <button
                      onClick={() => setSelectedChart("area")}
                      className={`px-3 py-2 text-xs font-medium transition-all ${
                        selectedChart === "area"
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                          : isLight
                            ? 'bg-white text-slate-600 hover:bg-slate-50'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Area
                    </button>
                    <button
                      onClick={() => setSelectedChart("line")}
                      className={`px-3 py-2 text-xs font-medium transition-all ${
                        selectedChart === "line"
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                          : isLight
                            ? 'bg-white text-slate-600 hover:bg-slate-50'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Line
                    </button>
                    <button
                      onClick={() => setSelectedChart("bar")}
                      className={`px-3 py-2 text-xs font-medium transition-all ${
                        selectedChart === "bar"
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                          : isLight
                            ? 'bg-white text-slate-600 hover:bg-slate-50'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Bar
                    </button>
                  </div>
                </div>
              </div>

              {/* Main Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                {/* Main Chart */}
                <div className={`rounded-2xl border p-3 lg:p-6 ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
                }`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className={`font-bold text-sm lg:text-base ${
                      isLight ? 'text-slate-900' : 'text-white'
                    }`}>Emergency Trends</h3>
                    <div className="flex items-center gap-2">
                      <DownloadIcon sx={{ fontSize: 16, color: isLight ? '#94a3b8' : '#64748b', cursor: 'pointer' }} />
                      <ShareIcon sx={{ fontSize: 16, color: isLight ? '#94a3b8' : '#64748b', cursor: 'pointer' }} />
                    </div>
                  </div>
                  
                  <ResponsiveContainer width="100%" height={250}>
                    {selectedChart === "area" ? (
                      <AreaChart data={hourlyData}>
                        <defs>
                          <linearGradient id="incomingGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="criticalGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#334155'} />
                        <XAxis dataKey="hour" stroke={isLight ? '#64748b' : '#94a3b8'} tick={{ fontSize: 10 }} />
                        <YAxis stroke={isLight ? '#64748b' : '#94a3b8'} tick={{ fontSize: 10 }} />
                        <Tooltip 
                          contentStyle={{
                            backgroundColor: isLight ? 'white' : '#1e293b',
                            borderColor: isLight ? '#e2e8f0' : '#334155',
                            color: isLight ? '#0f172a' : 'white',
                            fontSize: '12px'
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Area type="monotone" dataKey="incoming" stroke="#3b82f6" fill="url(#incomingGrad)" name="Incoming" />
                        <Area type="monotone" dataKey="critical" stroke="#ef4444" fill="url(#criticalGrad)" name="Critical" />
                      </AreaChart>
                    ) : selectedChart === "line" ? (
                      <LineChart data={hourlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#334155'} />
                        <XAxis dataKey="hour" stroke={isLight ? '#64748b' : '#94a3b8'} tick={{ fontSize: 10 }} />
                        <YAxis stroke={isLight ? '#64748b' : '#94a3b8'} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="incoming" stroke="#3b82f6" strokeWidth={2} />
                        <Line type="monotone" dataKey="critical" stroke="#ef4444" strokeWidth={2} />
                        <Line type="monotone" dataKey="responseTime" stroke="#10b981" strokeWidth={2} />
                      </LineChart>
                    ) : (
                      <BarChart data={hourlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#334155'} />
                        <XAxis dataKey="hour" stroke={isLight ? '#64748b' : '#94a3b8'} tick={{ fontSize: 10 }} />
                        <YAxis stroke={isLight ? '#64748b' : '#94a3b8'} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="incoming" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="critical" fill="#ef4444" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>

                {/* Distribution Chart */}
                <div className={`rounded-2xl border p-3 lg:p-6 ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
                }`}>
                  <h3 className={`font-bold mb-4 text-sm lg:text-base ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}>Current Distribution</h3>
                  <ResponsiveContainer width="100%" height={250}>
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
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Second Row - Three Columns */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                {/* Performance Radar */}
                <div className={`rounded-2xl border p-3 lg:p-6 ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
                }`}>
                  <h3 className={`font-bold mb-4 text-sm lg:text-base ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}>Performance Metrics</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                      <PolarGrid stroke={isLight ? '#cbd5e1' : '#475569'} />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} stroke={isLight ? '#64748b' : '#94a3b8'} />
                      <PolarRadiusAxis angle={30} domain={[0, 150]} tick={{ fontSize: 8 }} />
                      <Radar name="Current" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} />
                      <Radar name="Target" dataKey="B" stroke="#10b981" fill="#10b981" fillOpacity={0.5} />
                      <Legend wrapperStyle={{ fontSize: '10px' }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>

                {/* Department Occupancy */}
                <div className={`rounded-2xl border p-3 lg:p-6 ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
                }`}>
                  <h3 className={`font-bold mb-4 text-sm lg:text-base ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}>Department Status</h3>
                  <div className="space-y-3">
                    {departmentData.map((dept, idx) => (
                      <div key={idx}>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>{dept.name}</span>
                          <span className="font-bold">{dept.occupancy}%</span>
                        </div>
                        <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div 
                            className="h-full rounded-full transition-all duration-500"
                            style={{ 
                              width: `${dept.occupancy}%`,
                              background: `linear-gradient(90deg, ${dept.color}, ${dept.color}dd)`
                            }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] mt-1">
                          <span className={isLight ? 'text-slate-500' : 'text-slate-500'}>
                            <PeopleIcon sx={{ fontSize: 10 }} /> {dept.patients}
                          </span>
                          <span className={isLight ? 'text-slate-500' : 'text-slate-500'}>
                            <MedicalServicesIcon sx={{ fontSize: 10 }} /> {dept.staff}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Stats */}
                <div className={`rounded-2xl border p-3 lg:p-6 ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
                }`}>
                  <h3 className={`font-bold mb-4 text-sm lg:text-base ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}>Quick Stats</h3>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className={`p-3 rounded-xl ${
                      isLight ? 'bg-slate-50' : 'bg-slate-700/50'
                    }`}>
                      <SpeedIcon sx={{ fontSize: 16, color: '#3b82f6', mb: 1 }} />
                      <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Avg Response</p>
                      <p className={`text-lg font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>8.5 min</p>
                    </div>
                    
                    <div className={`p-3 rounded-xl ${
                      isLight ? 'bg-slate-50' : 'bg-slate-700/50'
                    }`}>
                      <LocalHospitalIcon sx={{ fontSize: 16, color: '#10b981', mb: 1 }} />
                      <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Bed Occupancy</p>
                      <p className={`text-lg font-bold text-emerald-500`}>78%</p>
                    </div>
                    
                    <div className={`p-3 rounded-xl ${
                      isLight ? 'bg-slate-50' : 'bg-slate-700/50'
                    }`}>
                      <PeopleIcon sx={{ fontSize: 16, color: '#8b5cf6', mb: 1 }} />
                      <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Staff Available</p>
                      <p className={`text-lg font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>24</p>
                    </div>
                    
                    <div className={`p-3 rounded-xl ${
                      isLight ? 'bg-slate-50' : 'bg-slate-700/50'
                    }`}>
                      <BedIcon sx={{ fontSize: 16, color: '#f97316', mb: 1 }} />
                      <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>ICU Available</p>
                      <p className={`text-lg font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>8</p>
                    </div>
                  </div>

                  <button
                    className={`w-full mt-4 py-2.5 px-4 rounded-xl text-xs lg:text-sm font-bold transition-all duration-300
                      bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 text-white 
                      hover:shadow-lg hover:shadow-blue-500/30 hover:scale-[1.02] active:scale-[0.98]
                    `}
                  >
                    View Full Report
                  </button>
                </div>
              </div>

              {/* Daily Overview Chart */}
              <div className={`rounded-2xl border p-3 lg:p-6 ${
                isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
              }`}>
                <h3 className={`font-bold mb-4 text-sm lg:text-base ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}>Weekly Overview</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <ComposedChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#334155'} />
                    <XAxis dataKey="day" stroke={isLight ? '#64748b' : '#94a3b8'} tick={{ fontSize: 10 }} />
                    <YAxis yAxisId="left" stroke={isLight ? '#64748b' : '#94a3b8'} tick={{ fontSize: 10 }} />
                    <YAxis yAxisId="right" orientation="right" stroke={isLight ? '#64748b' : '#94a3b8'} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                    <Bar yAxisId="left" dataKey="patients" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={20} />
                    <Bar yAxisId="left" dataKey="emergencies" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} />
                    <Line yAxisId="right" type="monotone" dataKey="surgeries" stroke="#10b981" strokeWidth={2} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Main Content Area - Patient List */}
          <main className={`rounded-2xl border shadow-2xl overflow-hidden ${
            isLight ? 'border-slate-200 bg-white' : 'border-slate-700 bg-slate-800'
          }`}>
            {/* Header */}
            <div className={`flex flex-col gap-3 border-b p-3 lg:p-5 ${
              isLight ? 'border-slate-200' : 'border-slate-700'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="text-lg lg:text-xl font-extrabold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                    {panelTitle}
                  </h2>
                  <p className={`mt-1 text-[10px] lg:text-xs font-medium ${
                    isLight ? 'text-slate-600' : 'text-slate-400'
                  }`}>
                    {viewMode === "DASHBOARD" 
                      ? "Real-time analytics and performance metrics"
                      : `Live tracking · ${filtered.length} patients found`}
                  </p>
                </div>

                {/* Search and Filters */}
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:min-w-[300px]">
                    <input
                      className={`w-full rounded-xl border px-4 py-2.5 pl-9 text-xs lg:text-sm outline-none transition-all ${
                        isLight 
                          ? 'border-slate-200 bg-white text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20' 
                          : 'border-slate-700 bg-slate-900 text-slate-100 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20'
                      } ${!showPatientData ? 'opacity-50 cursor-not-allowed' : ''}`}
                      placeholder="Search patients..."
                      value={query}
                      onChange={handleSearchChange}
                      disabled={!showPatientData}
                    />
                    <FilterListIcon sx={{ 
                      fontSize: 16, 
                      color: isLight ? '#94a3b8' : '#64748b',
                      position: 'absolute',
                      left: 10,
                      top: '50%',
                      transform: 'translateY(-50%)'
                    }} />
                  </div>
                  
                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    className={`px-4 py-2.5 rounded-xl text-xs lg:text-sm font-medium transition-all flex items-center gap-2 ${
                      isLight
                        ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    }`}
                  >
                    <FilterListIcon sx={{ fontSize: 16 }} />
                    Filters
                  </button>
                </div>
              </div>

              {/* Advanced Filters */}
              {showFilters && (
                <div className={`p-3 rounded-xl border ${
                  isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-700/50 border-slate-600'
                }`}>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <select className={`px-3 py-1.5 rounded-lg text-xs border ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-800 border-slate-600 text-white'
                    }`}>
                      <option>All Severities</option>
                      <option>Critical</option>
                      <option>Normal</option>
                    </select>
                    <select className={`px-3 py-1.5 rounded-lg text-xs border ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-800 border-slate-600 text-white'
                    }`}>
                      <option>All Status</option>
                      <option>On Way</option>
                      <option>Arrived</option>
                      <option>Admitted</option>
                    </select>
                    <select className={`px-3 py-1.5 rounded-lg text-xs border ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-800 border-slate-600 text-white'
                    }`}>
                      <option>Sort by Time</option>
                      <option>Sort by Distance</option>
                      <option>Sort by Severity</option>
                    </select>
                    <button className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                      isLight ? 'bg-blue-500 text-white' : 'bg-blue-600 text-white'
                    }`}>
                      Apply Filters
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Patient List */}
            {showPatientData && (
              <div className="p-3 lg:p-4">
                {loading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className={`h-20 lg:h-24 rounded-2xl border animate-pulse ${
                        isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-700 bg-slate-700'
                      }`} />
                    ))}
                  </div>
                ) : filtered.length === 0 ? (
                  <div className={`rounded-2xl border-2 border-dashed p-8 lg:p-10 text-center ${
                    isLight ? 'border-slate-300 bg-slate-50' : 'border-slate-700 bg-slate-900/50'
                  }`}>
                    <ErrorIcon sx={{ fontSize: 40, lg: 48, opacity: 0.3, mb: 2 }} />
                    <p className={`text-base lg:text-lg font-bold ${
                      isLight ? 'text-slate-600' : 'text-slate-400'
                    }`}>No patients found</p>
                    <p className={`mt-2 text-xs lg:text-sm ${
                      isLight ? 'text-slate-500' : 'text-slate-500'
                    }`}>Try adjusting your search or filters</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filtered.map((x, idx) => {
                      const isCritical = U(x.severity) === "CRITICAL";
                      const status = U(x.status);
                      const patientName = x.patientName || x.name || "Unknown Patient";
                      const vehicleNumber = x.vehicleNumber || x.vehicle || "N/A";
                      const driverName = x.driverName || "N/A";
                      const eta = fmtEta(x.etaSec);

                      return (
                        <div
                          key={x.id}
                          className={`group relative rounded-2xl border p-3 lg:p-4 transition-all duration-300 
                            hover:shadow-xl hover:scale-[1.01] cursor-pointer
                            ${isCritical
                              ? isLight
                                ? 'bg-gradient-to-r from-red-50/50 to-orange-50/50 border-red-200 hover:border-red-300'
                                : 'bg-gradient-to-r from-red-900/20 to-red-800/20 border-red-800 hover:border-red-700'
                              : isLight
                                ? 'bg-gradient-to-r from-emerald-50/50 to-blue-50/50 border-emerald-200 hover:border-emerald-300'
                                : 'bg-gradient-to-r from-emerald-900/20 to-blue-900/20 border-emerald-800 hover:border-emerald-700'
                            }`}
                          style={{ animation: `slideIn 0.3s ease-out ${idx * 0.05}s both` }}
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                            {/* Patient Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-2">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] lg:text-xs font-bold ${
                                  isCritical
                                    ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white'
                                    : 'bg-gradient-to-r from-emerald-500 to-green-500 text-white'
                                }`}>
                                  {prettyStatus(x.status)}
                                </span>
                                {typeof x.distanceKm === "number" && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] lg:text-xs font-bold bg-gradient-to-r from-blue-500 to-purple-500 text-white">
                                    <LocationOnIcon sx={{ fontSize: 10, mr: 0.3 }} />
                                    {x.distanceKm.toFixed(1)} km
                                  </span>
                                )}
                                {eta && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] lg:text-xs font-bold bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                                    <AccessTimeIcon sx={{ fontSize: 10, mr: 0.3 }} />
                                    ETA {eta}
                                  </span>
                                )}
                              </div>
                              
                              <h3 className={`text-base lg:text-lg font-extrabold truncate ${
                                isCritical
                                  ? isLight ? 'text-red-900' : 'text-red-300'
                                  : isLight ? 'text-emerald-900' : 'text-emerald-300'
                              }`}>
                                {patientName}
                              </h3>
                              
                              <div className="flex flex-wrap items-center gap-3 mt-2">
                                <div className="flex items-center gap-1">
                                  <LocalShippingIcon sx={{ fontSize: 12, color: isLight ? '#64748b' : '#94a3b8' }} />
                                  <span className={`text-[10px] lg:text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                    {vehicleNumber}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <PersonIcon sx={{ fontSize: 12, color: isLight ? '#64748b' : '#94a3b8' }} />
                                  <span className={`text-[10px] lg:text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                    {driverName}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2 flex-wrap justify-end">
                              <button
                                className="px-3 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:shadow-lg hover:shadow-blue-500/30 transition-all"
                                onClick={(e) => { e.stopPropagation(); onStartAdmission(x); }}
                              >
                                View Details
                              </button>

                              <button
                                className="p-2 rounded-xl bg-white/20 backdrop-blur-sm border border-white/30 text-white hover:bg-white/30 transition-all"
                                onClick={(e) => { e.stopPropagation(); setOpenItem(x); }}
                              >
                                <VisibilityIcon sx={{ fontSize: 16 }} />
                              </button>

                              {status === "ON_WAY" && viewMode !== "ADMITTED" && (
                                <button
                                  className="p-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 text-white hover:shadow-lg hover:shadow-orange-500/30 transition-all"
                                  onClick={(e) => { e.stopPropagation(); openMapNewTab(x?.lastGps?.lat, x?.lastGps?.lng); }}
                                >
                                  <LocationOnIcon sx={{ fontSize: 16 }} />
                                </button>
                              )}

                              {viewMode === "ADMITTED" ? (
                                <button
                                  className="px-3 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:shadow-lg transition-all disabled:opacity-50"
                                  onClick={(e) => { e.stopPropagation(); onDischargePatient(x); }}
                                  disabled={dischargeBusyId === x.patientId}
                                >
                                  {dischargeBusyId === x.patientId ? '...' : 'Discharge'}
                                </button>
                              ) : viewMode === "DISCHARGED" ? (
                                <span className="px-3 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-green-500 text-white">
                                  <CheckCircleIcon sx={{ fontSize: 14, mr: 0.5 }} />
                                  Done
                                </span>
                              ) : (
                                <button
                                  className="px-3 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-green-500 text-white hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
                                  onClick={(e) => { e.stopPropagation(); onStartAdmission(x); }}
                                >
                                  Admit
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </main>
          </div>
        </div>
      </div>

      {/* Enhanced Modal */}
      {openItem && (
        <div 
          className="fixed inset-0 z-[1000] flex items-center justify-center p-2 lg:p-5 bg-black/60 backdrop-blur-sm"
          onClick={() => setOpenItem(null)}
        >
          <div
            className={`max-h-[90vh] w-full lg:w-[min(1200px,96vw)] overflow-y-auto rounded-2xl lg:rounded-3xl border shadow-2xl ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={`sticky top-0 flex items-center justify-between gap-4 border-b p-4 lg:p-6 backdrop-blur-xl z-10 ${
              isLight ? 'bg-white/80 border-slate-200' : 'bg-slate-900/80 border-slate-700'
            }`}>
              <div>
                <h2 className="text-xl lg:text-2xl font-extrabold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  {openItem.patientName || openItem.name || "Patient Details"}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2 lg:gap-3 text-xs lg:text-sm">
                  <span className={`px-2 lg:px-3 py-1 rounded-full bg-blue-500/20 text-blue-500 font-bold`}>
                    {prettyStatus(openItem.status)}
                  </span>
                  <span className={`px-2 lg:px-3 py-1 rounded-full font-bold ${
                    U(openItem.severity) === "CRITICAL"
                      ? 'bg-red-500/20 text-red-500'
                      : 'bg-emerald-500/20 text-emerald-500'
                  }`}>
                    {U(openItem.severity)}
                  </span>
                </div>
              </div>
              <button
                className="px-4 lg:px-6 py-2 rounded-xl bg-gradient-to-r from-slate-500 to-slate-600 text-white font-bold hover:shadow-lg transition-all text-sm lg:text-base"
                onClick={() => setOpenItem(null)}
              >
                Close
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 lg:p-6">
              {/* Info Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-4 lg:mb-6">
                {[
                  { label: 'Ambulance', value: openItem.ambulanceType || openItem.ambulanceName || "Ambulance", icon: <LocalShippingIcon /> },
                  { label: 'Vehicle', value: openItem.vehicleNumber || openItem.vehicle || "N/A", icon: <LocalShippingIcon /> },
                  { label: 'Driver', value: openItem.driverName || "N/A", icon: <PersonIcon /> },
                  { label: 'Driver Phone', value: openItem.driverPhone || "N/A", icon: <PhoneIcon /> },
                  { label: 'Staff', value: openItem.staffName || "Staff", icon: <MedicalServicesIcon /> },
                  { label: 'Staff Phone', value: openItem.staffPhone || "N/A", icon: <PhoneIcon /> },
                  { label: 'Distance', value: typeof openItem.distanceKm === "number" ? `${openItem.distanceKm.toFixed(1)} km` : "N/A", icon: <LocationOnIcon /> },
                  { label: 'ETA', value: fmtEta(openItem.etaSec) || "N/A", icon: <AccessTimeIcon /> },
                ].map((item, idx) => (
                  <div key={idx} className={`rounded-xl lg:rounded-2xl border p-3 lg:p-4 ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800 border-slate-700'
                  }`}>
                    <div className="flex items-center gap-1 lg:gap-2 mb-1 lg:mb-2">
                      <span className={isLight ? 'text-slate-500' : 'text-slate-400'}>
                        {React.cloneElement(item.icon, { sx: { fontSize: 14, lg: 16 } })}
                      </span>
                      <span className={`text-[10px] lg:text-xs font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        {item.label}
                      </span>
                    </div>
                    <p className={`text-sm lg:text-lg font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Map */}
              <div className={`rounded-xl lg:rounded-2xl border overflow-hidden ${
                isLight ? 'border-slate-200' : 'border-slate-700'
              }`}>
                <div className={`p-3 lg:p-4 border-b flex items-center justify-between ${
                  isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-700 bg-slate-800'
                }`}>
                  <h3 className="font-bold flex items-center gap-2 text-sm lg:text-base">
                    <LocationOnIcon sx={{ fontSize: 16, color: '#3b82f6' }} />
                    Live Location
                  </h3>
                  {openItem?.lastGps?.lat && openItem?.lastGps?.lng && (
                    <button
                      onClick={() => openMapNewTab(openItem.lastGps.lat, openItem.lastGps.lng)}
                      className="text-xs lg:text-sm text-blue-500 hover:underline"
                    >
                      Open in Maps
                    </button>
                  )}
                </div>
                {openItem?.lastGps?.lat && openItem?.lastGps?.lng ? (
                  <iframe
                    title="map"
                    className="h-64 lg:h-96 w-full"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    src={`https://www.google.com/maps?q=${openItem.lastGps.lat},${openItem.lastGps.lng}&z=15&output=embed`}
                  />
                ) : (
                  <div className="h-48 lg:h-64 flex items-center justify-center bg-slate-100 dark:bg-slate-800">
                    <p className="text-sm lg:text-base text-slate-400">Location not available</p>
                  </div>
                )}
              </div>

              {/* Vital Signs (if available) */}
              {viewMode === "ADMITTED" && (
                <div className={`mt-4 lg:mt-6 rounded-xl lg:rounded-2xl border p-3 lg:p-4 ${
                  isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-700 bg-slate-800'
                }`}>
                  <h3 className="font-bold mb-3 lg:mb-4 flex items-center gap-2 text-sm lg:text-base">
                    <MonitorHeartIcon sx={{ fontSize: 16, color: '#3b82f6' }} />
                    Vital Signs
                  </h3>
                  <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 lg:gap-3">
                    {vitalsData.map((vital, idx) => (
                      <div key={idx} className="text-center">
                        <div className={`p-2 rounded-lg ${
                          isLight ? 'bg-white' : 'bg-slate-700'
                        }`}>
                          <div className="text-xs lg:text-sm font-bold">{vital.value}</div>
                          <div className="text-[8px] lg:text-xs text-slate-500">{vital.unit}</div>
                        </div>
                        <div className="text-[8px] lg:text-xs mt-1 truncate">{vital.name}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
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
        
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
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
        
        .scrollbar-thin::-webkit-scrollbar {
          width: 4px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          border-radius: 20px;
        }
      `}</style>
    </div>
  );
}
