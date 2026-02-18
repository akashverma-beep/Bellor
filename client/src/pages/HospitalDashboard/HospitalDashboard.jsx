// HospitalDashboard.jsx - Professional Edition (Consist Style)
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import { applyTheme, getStoredTheme, setStoredTheme } from "../../utils/theme";
import Sidebar from "../../components/common/Sidebar";
import DashboardHeader from "../../components/common/DashboardHeader";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  ComposedChart, Scatter
} from 'recharts';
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
import EditIcon from '@mui/icons-material/Edit';

const REFRESH_MS = 7000;
const U = (v) => String(v || "").toUpperCase();
const prettyStatus = (s) => String(s || "").replaceAll("_", " ");

export default function Dashboard() {
  const nav = useNavigate();
  const [me, setMe] = useState(null);
  const [now, setNow] = useState(new Date());
  const [theme, setTheme] = useState(() => getStoredTheme());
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
  const [dischargeConfirmItem, setDischargeConfirmItem] = useState(null);
  const [dischargeBusyId, setDischargeBusyId] = useState("");
  const [language, setLanguage] = useState(localStorage.getItem("dashboard-lang") || "EN");
  const [timeRange, setTimeRange] = useState("24h");
  const [showStats, setShowStats] = useState(true);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [selectedChart, setSelectedChart] = useState("area");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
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
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [doctorsError, setDoctorsError] = useState("");
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [patientDetails, setPatientDetails] = useState({
    loading: false,
    error: "",
    patient: null,
    vitals: [],
    reports: [],
  });
  const [doctorForm, setDoctorForm] = useState({
    name: "",
    mobile: "",
    email: "",
    department: "",
    specialization: "",
    qualification: "",
    experience_years: "",
    availability_days: "",
    availability_from: "",
    availability_to: "",
  });
  const [doctorEditError, setDoctorEditError] = useState("");
  const [doctorEditSaving, setDoctorEditSaving] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 1280px)");
    const syncViewport = () => setIsCompactViewport(mql.matches);
    syncViewport();
    mql.addEventListener("change", syncViewport);
    return () => mql.removeEventListener("change", syncViewport);
  }, []);

  useEffect(() => {
    setIsSidebarCollapsed(isCompactViewport);
    setIsMobileMenuOpen(isCompactViewport);
  }, [isCompactViewport]);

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
  };

  useEffect(() => {
    const normalized = setStoredTheme(theme);
    applyTheme(normalized);
  }, [theme]);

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
      const res = await api.get("/hospital/dashboard");

      setItems(Array.isArray(res.data?.incoming) ? res.data.incoming : []);
      setArrivedItems(Array.isArray(res.data?.arrived) ? res.data.arrived : []);
      setAdmittedItems(Array.isArray(res.data?.admitted) ? res.data.admitted : []);
      setDischargedItems(Array.isArray(res.data?.discharged) ? res.data.discharged : []);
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

  const fetchPatientDetails = useCallback(async (patientId) => {
    if (!patientId) {
      setPatientDetails({ loading: false, error: "", patient: null, vitals: [], reports: [] });
      return;
    }

    setPatientDetails({ loading: true, error: "", patient: null, vitals: [], reports: [] });
    try {
      const res = await api.get(`/doctor/patients/${patientId}/details`);
      setPatientDetails({
        loading: false,
        error: "",
        patient: res.data?.patient || null,
        vitals: res.data?.vitals || [],
        reports: res.data?.reports || [],
      });
    } catch (e) {
      setPatientDetails({
        loading: false,
        error: e?.response?.data?.message || "Failed to load patient details.",
        patient: null,
        vitals: [],
        reports: [],
      });
    }
  }, []);

  useEffect(() => {
    if (openItem?.patientId) {
      fetchPatientDetails(openItem.patientId);
    } else {
      setPatientDetails({ loading: false, error: "", patient: null, vitals: [], reports: [] });
    }
  }, [openItem?.patientId, fetchPatientDetails]);

  function handleSearchChange(event) {
    setQuery(event.target.value);
  }

  function onAddDoctor() {
    nav("/dashboard/add-doctor");
  }

  const loadDoctors = async () => {
    try {
      setDoctorsError("");
      setLoadingDoctors(true);
      const res = await api.get("/hospital/doctors");
      setDoctors(Array.isArray(res.data?.doctors) ? res.data.doctors : []);
    } catch (e) {
      if (e?.response?.status === 401) return hardLoginRedirect();
      setDoctorsError(e?.response?.data?.message || "Failed to load doctors.");
    } finally {
      setLoadingDoctors(false);
    }
  };

  const openEditDoctor = (doctor) => {
    if (!doctor) return;
    setDoctorEditError("");
    setEditingDoctor(doctor);
    setDoctorForm({
      name: doctor.name || "",
      mobile: doctor.phone || "",
      email: doctor.email || "",
      department: doctor.department || "",
      specialization: doctor.specialization || "",
      qualification: doctor.qualification || "",
      experience_years:
        doctor.experience_years == null ? "" : String(doctor.experience_years),
      availability_days: doctor.availability_days || "",
      availability_from: doctor.availability_from || "",
      availability_to: doctor.availability_to || "",
    });
  };

  const saveDoctorEdit = async () => {
    if (!editingDoctor?.id) return;
    try {
      setDoctorEditError("");
      setDoctorEditSaving(true);
      await api.patch(`/hospital/doctors/${editingDoctor.id}`, {
        ...doctorForm,
      });
      await loadDoctors();
      setEditingDoctor(null);
    } catch (e) {
      if (e?.response?.status === 401) return hardLoginRedirect();
      setDoctorEditError(e?.response?.data?.message || "Failed to update doctor.");
    } finally {
      setDoctorEditSaving(false);
    }
  };

  const selectedItems = useMemo(() => {
    if (viewMode === "DASHBOARD") return [];
    if (viewMode === "ARRIVED") return arrivedItems;
    if (viewMode === "ADMITTED") return admittedItems;
    if (viewMode === "DISCHARGED") return dischargedItems;
    return items;
  }, [viewMode, items, arrivedItems, admittedItems, dischargedItems]);

  const getDisplayStatus = useCallback((item) => {
    if (viewMode === "ARRIVED") return "ARRIVED";
    if (viewMode === "ADMITTED") return "ADMITTED";
    if (viewMode === "DISCHARGED") return "DISCHARGED";
    return U(item?.status);
  }, [viewMode]);

  const sorted = useMemo(() => {
    const list = [...selectedItems];
    const sevRank = (x) => (U(x.severity) === "CRITICAL" ? 0 : 1);
    const dist = (x) =>
      typeof x.distanceKm === "number" ? x.distanceKm : Number.POSITIVE_INFINITY;

    list.sort((a, b) => {
      const ta = a?.lastGps?.updatedAt ? new Date(a.lastGps.updatedAt).getTime() : 0;
      const tb = b?.lastGps?.updatedAt ? new Date(b.lastGps.updatedAt).getTime() : 0;
      const da = dist(a);
      const db = dist(b);
      const sa = sevRank(a);
      const sb = sevRank(b);

      if (appliedFilters.sort === "DISTANCE") {
        if (da !== db) return da - db;
        return tb - ta;
      }
      if (appliedFilters.sort === "SEVERITY") {
        if (sa !== sb) return sa - sb;
        return tb - ta;
      }
      // TIME (default)
      return tb - ta;
    });
    return list;
  }, [selectedItems, appliedFilters.sort]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const applySeverity = viewMode === "INCOMING";
    return sorted
      .filter((x) => (!applySeverity || tab === "ALL" ? true : U(x.severity) === tab))
      .filter((x) =>
        appliedFilters.severity === "ALL" ? true : U(x.severity) === appliedFilters.severity
      )
      .filter((x) =>
        appliedFilters.status === "ALL" ? true : getDisplayStatus(x) === appliedFilters.status
      )
      .filter((x) => {
        if (!q) return true;
        const hay = [
          x.patientName, x.name, x.driverName, x.vehicleNumber,
          x.vehicle, x.staffPhone, x.status, getDisplayStatus(x), x.ambulanceName, x.ambulanceType
        ].map((v) => String(v || "").toLowerCase()).join(" | ");
        return hay.includes(q);
      });
  }, [sorted, tab, query, viewMode, appliedFilters, getDisplayStatus]);

  const filteredDoctors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return doctors.filter((d) => {
      if (!q) return true;
      const hay = [
        d.name,
        d.phone,
        d.email,
        d.department,
        d.specialization,
        d.doctor_code,
      ]
        .map((v) => String(v || "").toLowerCase())
        .join(" | ");
      return hay.includes(q);
    });
  }, [doctors, query]);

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
          discharge_status: "ADMITTED",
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

  const askDischargeConfirmation = (item) => {
    setDischargeConfirmItem(item || null);
  };

  const confirmDischarge = async () => {
    if (!dischargeConfirmItem) return;
    const item = dischargeConfirmItem;
    setDischargeConfirmItem(null);
    await onDischargePatient(item);
  };

  const panelTitle = viewMode === "DASHBOARD" ? "Analytics Dashboard" :
    viewMode === "DOCTORS" ? "Hospital Doctors" :
    viewMode === "ARRIVED" ? "Arrived Patients" :
      viewMode === "ADMITTED" ? "Admitted Patients" :
        viewMode === "DISCHARGED" ? "Discharged Patients" :
          "Incoming Ambulances";

  const sidebarSubtitle = `${now.toLocaleDateString(undefined, {
    weekday: "short", year: "numeric", month: "short", day: "numeric"
  })} | ${now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;

  const sidebarActiveItem = viewMode === "DASHBOARD" ? "dashboard" :
    viewMode === "DOCTORS" ? "doctors" :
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
        { id: "doctors", label: "Doctors", short: "DR", icon: "People" },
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
    else if (id === "doctors") { setViewMode("DOCTORS"); setTab("ALL"); loadDoctors(); }
    else if (id === "add-doctor") { onAddDoctor(); }
    else if (id === "toggle-theme") { toggleTheme(); }
    else if (id === "logout") { logout(); }

    if (!isCompactViewport) setIsMobileMenuOpen(false);
  };

  const onChatClick = () => {
    window.alert(language === "HI" ? "Chat support jald aa raha hai." : "Chat support is coming soon.");
  };

  const showPatientData = viewMode !== "DASHBOARD" && viewMode !== "DOCTORS";
  const showDoctorsData = viewMode === "DOCTORS";
  const openItemIsCritical = U(openItem?.severity) === "CRITICAL";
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

  // Enhanced Stat Card Component
  const StatCard = ({ title, value, icon: Icon, trend, color, subtitle, onClick, details, joined = false }) => (
    <div
      className={`relative overflow-hidden transition-all cursor-pointer group ${
        joined
          ? `${isLight ? "bg-white" : "bg-slate-900"}`
          : `rounded-xl border ${
              isLight
                ? "bg-white border-slate-200 hover:border-slate-300 hover:shadow-md"
                : "bg-slate-800/90 border-slate-700 hover:border-slate-600 hover:shadow-md"
            }`
      }`}
      onMouseEnter={() => setHoveredCard(title)}
      onMouseLeave={() => setHoveredCard(null)}
      onClick={onClick}
    >
      <div className="relative p-4 lg:p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <p className={`text-xs lg:text-sm font-medium truncate ${
              isLight ? "text-slate-500" : "text-slate-400"
            }`}>{title}</p>
            <p className={`text-4xl lg:text-5xl font-semibold mt-1 ${
              isLight ? "text-slate-900" : "text-white"
            }`}>{value}</p>
          </div>
          <div className={`p-2 lg:p-3 rounded-lg transition-all ${
            isLight ? "bg-slate-100" : "bg-slate-700"
          }`}>
            <Icon sx={{ fontSize: 20, lg: 24, color: color }} />
          </div>
        </div>

      </div>
    </div>
  );

  return (
    <div className={`relative min-h-screen overflow-x-hidden ${
      isLight ? "bg-slate-50" : "bg-slate-950"
    }`}>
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
            title={hospitalName}
            subtitle={sidebarSubtitle}
            isLight={isLight}
            sections={sidebarSections}
            activeItem={sidebarActiveItem}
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
          } backdrop-blur-sm`}>
            <DashboardHeader
              isLight={isLight}
              language={language}
              onLanguageChange={onLanguageChange}
              onChatClick={onChatClick}
              onMenuClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              isMobileMenuOpen={isMobileMenuOpen}
              compactMode={isCompactViewport}
            />
          </div>

          <div className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6 space-y-6">
            {/* KPI Cards - Dashboard only */}
            {viewMode === "DASHBOARD" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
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
                  title="Arrived"
                  value={kpis.arrived}
                  icon={CheckCircleIcon}
                  trend={+8}
                  color="#10b981"
                  subtitle="Ready for admission"
                  onClick={() => setViewMode("ARRIVED")}
                />
                <StatCard
                  title="Admitted"
                  value={kpis.admitted}
                  icon={FavoriteIcon}
                  trend={-3}
                  color="#8b5cf6"
                  subtitle="Under treatment"
                  onClick={() => setViewMode("ADMITTED")}
                />
                <StatCard
                  title="Critical"
                  value={kpis.critical}
                  icon={WarningIcon}
                  trend={+5}
                  color="#ef4444"
                  subtitle="Require immediate attention"
                  onClick={() => { setViewMode("INCOMING"); setTab("CRITICAL"); }}
                />
              </div>
            )}

            {/* Analytics Section */}
            {viewMode === "DASHBOARD" && (
              <div className="space-y-6">
                {/* Chart Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h2 className={`text-lg font-semibold ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>Analytics Overview</h2>
                    <button
                      onClick={() => loadDashboardData(true)}
                      className={`p-2 rounded-lg transition-colors ${
                        isLight ? "text-slate-400 hover:bg-slate-100" : "text-slate-500 hover:bg-slate-800"
                      }`}
                    >
                      <RefreshIcon sx={{ fontSize: 16 }} />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={timeRange}
                      onChange={(e) => setTimeRange(e.target.value)}
                      className={`px-3 py-2 rounded-lg text-sm border ${
                        isLight
                          ? "bg-white border-slate-200 text-slate-900"
                          : "bg-slate-800 border-slate-700 text-white"
                      }`}
                    >
                      <option value="24h">Last 24 Hours</option>
                      <option value="7d">Last 7 Days</option>
                      <option value="30d">Last 30 Days</option>
                    </select>

                    <div className={`flex rounded-lg overflow-hidden border ${
                      isLight ? "border-slate-200" : "border-slate-700"
                    }`}>
                      <button
                        onClick={() => setSelectedChart("area")}
                        className={`px-3 py-2 text-xs font-medium transition-colors ${
                          selectedChart === "area"
                            ? isLight
                              ? "bg-slate-200 text-slate-900"
                              : "bg-slate-700 text-white"
                            : isLight
                              ? "bg-white text-slate-500 hover:bg-slate-50"
                              : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        }`}
                      >
                        Area
                      </button>
                      <button
                        onClick={() => setSelectedChart("line")}
                        className={`px-3 py-2 text-xs font-medium transition-colors ${
                          selectedChart === "line"
                            ? isLight
                              ? "bg-slate-200 text-slate-900"
                              : "bg-slate-700 text-white"
                            : isLight
                              ? "bg-white text-slate-500 hover:bg-slate-50"
                              : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        }`}
                      >
                        Line
                      </button>
                      <button
                        onClick={() => setSelectedChart("bar")}
                        className={`px-3 py-2 text-xs font-medium transition-colors ${
                          selectedChart === "bar"
                            ? isLight
                              ? "bg-slate-200 text-slate-900"
                              : "bg-slate-700 text-white"
                            : isLight
                              ? "bg-white text-slate-500 hover:bg-slate-50"
                              : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        }`}
                      >
                        Bar
                      </button>
                    </div>
                  </div>
                </div>

                {/* Main Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Main Chart */}
                  <div className={`rounded-xl border p-4 lg:p-5 ${
                    isLight ? "bg-white border-slate-200" : "bg-slate-800/90 border-slate-700"
                  }`}>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className={`font-medium text-sm ${
                        isLight ? "text-slate-900" : "text-white"
                      }`}>Emergency Trends</h3>
                      <div className="flex items-center gap-2">
                        <DownloadIcon sx={{ fontSize: 16, color: isLight ? "#94a3b8" : "#64748b", cursor: "pointer" }} />
                        <ShareIcon sx={{ fontSize: 16, color: isLight ? "#94a3b8" : "#64748b", cursor: "pointer" }} />
                      </div>
                    </div>

                    <ResponsiveContainer width="100%" height={250}>
                      {selectedChart === "area" ? (
                        <AreaChart data={hourlyData}>
                          <defs>
                            <linearGradient id="incomingGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1} />
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="criticalGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1} />
                              <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} />
                          <XAxis dataKey="hour" stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: 10 }} />
                          <YAxis stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: 10 }} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: isLight ? "white" : "#1e293b",
                              borderColor: isLight ? "#e2e8f0" : "#334155",
                              color: isLight ? "#0f172a" : "white",
                              fontSize: "12px"
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: "12px" }} />
                          <Area type="monotone" dataKey="incoming" stroke="#3b82f6" fill="url(#incomingGrad)" name="Incoming" />
                          <Area type="monotone" dataKey="critical" stroke="#ef4444" fill="url(#criticalGrad)" name="Critical" />
                        </AreaChart>
                      ) : selectedChart === "line" ? (
                        <LineChart data={hourlyData}>
                          <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} />
                          <XAxis dataKey="hour" stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: 10 }} />
                          <YAxis stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Legend />
                          <Line type="monotone" dataKey="incoming" stroke="#3b82f6" strokeWidth={2} />
                          <Line type="monotone" dataKey="critical" stroke="#ef4444" strokeWidth={2} />
                          <Line type="monotone" dataKey="responseTime" stroke="#10b981" strokeWidth={2} />
                        </LineChart>
                      ) : (
                        <BarChart data={hourlyData}>
                          <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} />
                          <XAxis dataKey="hour" stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: 10 }} />
                          <YAxis stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="incoming" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="critical" fill="#ef4444" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      )}
                    </ResponsiveContainer>
                  </div>

                  {/* Distribution Chart */}
                  <div className={`rounded-xl border p-4 lg:p-5 ${
                    isLight ? "bg-white border-slate-200" : "bg-slate-800/90 border-slate-700"
                  }`}>
                    <h3 className={`font-medium text-sm mb-4 ${
                      isLight ? "text-slate-900" : "text-white"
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Performance Radar */}
                  <div className={`rounded-xl border p-4 lg:p-5 ${
                    isLight ? "bg-white border-slate-200" : "bg-slate-800/90 border-slate-700"
                  }`}>
                    <h3 className={`font-medium text-sm mb-4 ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>Performance Metrics</h3>
                    <ResponsiveContainer width="100%" height={200}>
                      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                        <PolarGrid stroke={isLight ? "#cbd5e1" : "#475569"} />
                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} stroke={isLight ? "#64748b" : "#94a3b8"} />
                        <PolarRadiusAxis angle={30} domain={[0, 150]} tick={{ fontSize: 8 }} />
                        <Radar name="Current" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                        <Radar name="Target" dataKey="B" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                        <Legend wrapperStyle={{ fontSize: "10px" }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Department Occupancy */}
                  <div className={`rounded-xl border p-4 lg:p-5 ${
                    isLight ? "bg-white border-slate-200" : "bg-slate-800/90 border-slate-700"
                  }`}>
                    <h3 className={`font-medium text-sm mb-4 ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>Department Status</h3>
                    <div className="space-y-3">
                      {departmentData.map((dept, idx) => (
                        <div key={idx}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className={isLight ? "text-slate-600" : "text-slate-400"}>{dept.name}</span>
                            <span className="font-medium">{dept.occupancy}%</span>
                          </div>
                          <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${dept.occupancy}%`, backgroundColor: dept.color }}
                            />
                          </div>
                          <div className="flex justify-between text-xs mt-1">
                            <span className={isLight ? "text-slate-500" : "text-slate-500"}>
                              <PeopleIcon sx={{ fontSize: 12 }} /> {dept.patients}
                            </span>
                            <span className={isLight ? "text-slate-500" : "text-slate-500"}>
                              <MedicalServicesIcon sx={{ fontSize: 12 }} /> {dept.staff}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className={`rounded-xl border p-4 lg:p-5 ${
                    isLight ? "bg-white border-slate-200" : "bg-slate-800/90 border-slate-700"
                  }`}>
                    <h3 className={`font-medium text-sm mb-4 ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>Quick Stats</h3>

                    <div className="grid grid-cols-2 gap-3">
                      <div className={`p-3 rounded-lg ${
                        isLight ? "bg-slate-50" : "bg-slate-700/50"
                      }`}>
                        <SpeedIcon sx={{ fontSize: 16, color: "#3b82f6", mb: 1 }} />
                        <p className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Avg Response</p>
                        <p className={`text-lg font-semibold ${
                          isLight ? "text-slate-900" : "text-white"
                        }`}>8.5 min</p>
                      </div>

                      <div className={`p-3 rounded-lg ${
                        isLight ? "bg-slate-50" : "bg-slate-700/50"
                      }`}>
                        <LocalHospitalIcon sx={{ fontSize: 16, color: "#10b981", mb: 1 }} />
                        <p className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Bed Occupancy</p>
                        <p className="text-lg font-semibold text-emerald-600">78%</p>
                      </div>

                      <div className={`p-3 rounded-lg ${
                        isLight ? "bg-slate-50" : "bg-slate-700/50"
                      }`}>
                        <PeopleIcon sx={{ fontSize: 16, color: "#8b5cf6", mb: 1 }} />
                        <p className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Staff Available</p>
                        <p className={`text-lg font-semibold ${
                          isLight ? "text-slate-900" : "text-white"
                        }`}>24</p>
                      </div>

                      <div className={`p-3 rounded-lg ${
                        isLight ? "bg-slate-50" : "bg-slate-700/50"
                      }`}>
                        <BedIcon sx={{ fontSize: 16, color: "#f97316", mb: 1 }} />
                        <p className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>ICU Available</p>
                        <p className={`text-lg font-semibold ${
                          isLight ? "text-slate-900" : "text-white"
                        }`}>8</p>
                      </div>
                    </div>

                    <button
                      className={`w-full mt-4 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors
                        bg-emerald-500 text-white hover:bg-emerald-600
                      `}
                    >
                      View Full Report
                    </button>
                  </div>
                </div>

                {/* Daily Overview Chart */}
                <div className={`rounded-xl border p-4 lg:p-5 ${
                  isLight ? "bg-white border-slate-200" : "bg-slate-800/90 border-slate-700"
                }`}>
                  <h3 className={`font-medium text-sm mb-4 ${
                    isLight ? "text-slate-900" : "text-white"
                  }`}>Weekly Overview</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <ComposedChart data={dailyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} />
                      <XAxis dataKey="day" stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: 10 }} />
                      <YAxis yAxisId="left" stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: 10 }} />
                      <YAxis yAxisId="right" orientation="right" stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: "10px" }} />
                      <Bar yAxisId="left" dataKey="patients" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={20} />
                      <Bar yAxisId="left" dataKey="emergencies" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} />
                      <Line yAxisId="right" type="monotone" dataKey="surgeries" stroke="#10b981" strokeWidth={2} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Doctors List */}
            {showDoctorsData && (
              <main className={`rounded-xl border shadow-sm overflow-hidden ${
                isLight ? "border-slate-200 bg-white" : "border-slate-700 bg-slate-800"
              }`}>
                <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b p-4 ${
                  isLight ? "border-slate-200" : "border-slate-700"
                }`}>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                      {panelTitle}
                    </h2>
                    <p className={`text-sm ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                      All registered doctors in your hospital
                    </p>
                  </div>
                  <div className="relative w-full sm:w-[320px]">
                    <input
                      className={`w-full rounded-lg border px-4 py-2 pl-9 text-sm outline-none transition-colors ${
                        isLight
                          ? "border-slate-200 bg-white text-slate-900 focus:border-slate-300"
                          : "border-slate-700 bg-slate-900 text-slate-100 focus:border-slate-500"
                      }`}
                      placeholder="Search doctors..."
                      value={query}
                      onChange={handleSearchChange}
                    />
                    <FilterListIcon sx={{
                      fontSize: 16,
                      color: isLight ? "#94a3b8" : "#64748b",
                      position: "absolute",
                      left: 10,
                      top: "50%",
                      transform: "translateY(-50%)"
                    }} />
                  </div>
                </div>

                <div className="p-4">
                  {loadingDoctors ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className={`h-20 rounded-lg border animate-pulse ${
                          isLight ? "border-slate-200 bg-slate-100" : "border-slate-700 bg-slate-700"
                        }`} />
                      ))}
                    </div>
                  ) : doctorsError ? (
                    <div className={`rounded-lg border p-4 text-sm ${
                      isLight ? "border-red-200 bg-red-50 text-red-700" : "border-red-800 bg-red-900/20 text-red-300"
                    }`}>
                      {doctorsError}
                    </div>
                  ) : filteredDoctors.length === 0 ? (
                    <div className={`rounded-lg border-2 border-dashed p-8 text-center ${
                      isLight ? "border-slate-300 bg-slate-50" : "border-slate-700 bg-slate-900/50"
                    }`}>
                      <ErrorIcon sx={{ fontSize: 40, opacity: 0.3, mb: 2 }} />
                      <p className={`text-base font-medium ${
                        isLight ? "text-slate-600" : "text-slate-400"
                      }`}>No doctors found</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px]">
                        <thead>
                          <tr className={`text-left text-xs uppercase ${
                            isLight ? "text-slate-500" : "text-slate-400"
                          }`}>
                            <th className="pb-3">Doctor</th>
                            <th className="pb-3">Department</th>
                            <th className="pb-3">Specialization</th>
                            <th className="pb-3">Contact</th>
                            <th className="pb-3">Experience</th>
                            <th className="pb-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {filteredDoctors.map((d) => (
                            <tr key={d.id} className={isLight ? "divide-slate-200" : "divide-slate-700"}>
                              <td className="py-3 pr-2">
                                <div className={`font-medium ${isLight ? "text-slate-900" : "text-white"}`}>{d.name || "Doctor"}</div>
                                <div className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                                  {d.qualification || "Qualification not set"}
                                </div>
                              </td>
                              <td className={`py-3 pr-2 text-sm ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                                {d.department || "—"}
                              </td>
                              <td className={`py-3 pr-2 text-sm ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                                {d.specialization || "—"}
                              </td>
                              <td className="py-3 pr-2">
                                <div className={`text-sm ${isLight ? "text-slate-700" : "text-slate-300"}`}>{d.phone || "—"}</div>
                                <div className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>{d.email || "—"}</div>
                              </td>
                              <td className={`py-3 pr-2 text-sm ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                                {d.experience_years == null ? "—" : `${d.experience_years} yrs`}
                              </td>
                              <td className="py-3 pr-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => openEditDoctor(d)}
                                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                                    isLight
                                      ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                      : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                                  }`}
                                >
                                  <EditIcon sx={{ fontSize: 14 }} />
                                  Edit
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </main>
            )}

            {/* Main Content Area - Patient List */}
            {showPatientData && (
              <main className={`rounded-xl border shadow-sm overflow-hidden ${
                isLight ? "border-slate-200 bg-white" : "border-slate-700 bg-slate-800"
              }`}>
                {/* Header */}
                <div className={`flex flex-col gap-3 border-b p-4 ${
                  isLight ? "border-slate-200" : "border-slate-700"
                }`}>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                        {panelTitle}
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
                          } ${!showPatientData ? "opacity-50 cursor-not-allowed" : ""}`}
                          placeholder="Search patients..."
                          value={query}
                          onChange={handleSearchChange}
                          disabled={!showPatientData}
                        />
                        <FilterListIcon sx={{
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
                      {filtered.map((x, idx) => {
                        const isCritical = U(x.severity) === "CRITICAL";
                        const status = getDisplayStatus(x);
                        const patientName = x.patientName || x.name || "Unknown Patient";
                        const vehicleNumber = x.vehicleNumber || x.vehicle || "N/A";
                        const driverName = x.driverName || "N/A";
                        const eta = fmtEta(x.etaSec);

                        return (
                          <div
                            key={x.id}
                            className={`group relative rounded-lg border p-4 transition-all hover:shadow-md cursor-pointer ${
                              isCritical
                                ? isLight
                                  ? "bg-gradient-to-r from-red-100/60 to-rose-100/40 border-red-200 hover:border-red-300"
                                  : "bg-gradient-to-r from-red-900/35 to-rose-900/25 border-red-700 hover:border-red-600"
                                : isLight
                                  ? "bg-gradient-to-r from-emerald-100/60 to-green-100/40 border-emerald-200 hover:border-emerald-300"
                                  : "bg-gradient-to-r from-emerald-900/35 to-green-900/25 border-emerald-700 hover:border-emerald-600"
                            }`}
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
                                    {prettyStatus(status)}
                                  </span>
                                  {typeof x.distanceKm === "number" && (
                                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                                      <LocationOnIcon sx={{ fontSize: 12, mr: 0.3 }} />
                                      {x.distanceKm.toFixed(1)} km
                                    </span>
                                  )}
                                  {eta && (
                                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                                      <AccessTimeIcon sx={{ fontSize: 12, mr: 0.3 }} />
                                      ETA {eta}
                                    </span>
                                  )}
                                </div>

                                <h3 className={`text-base font-semibold truncate ${
                                  isLight ? "text-slate-900" : "text-white"
                                }`}>
                                  {patientName}
                                </h3>

                                <div className="flex flex-wrap items-center gap-3 mt-2">
                                  <div className="flex items-center gap-1">
                                    <LocalShippingIcon sx={{ fontSize: 12, color: isLight ? "#64748b" : "#94a3b8" }} />
                                    <span className={`text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                                      {vehicleNumber}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <PersonIcon sx={{ fontSize: 12, color: isLight ? "#64748b" : "#94a3b8" }} />
                                    <span className={`text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                                      {driverName}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Actions */}
                              <div className="flex items-center gap-2 flex-wrap justify-end">
                                <button
                                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                                    isLight
                                      ? "bg-amber-200 text-slate-900 hover:bg-amber-300"
                                      : "bg-amber-300 text-slate-900 hover:bg-amber-400"
                                  }`}
                                  onClick={(e) => { e.stopPropagation(); setOpenItem(x); }}
                                >
                                  View Details
                                </button>

                                {status === "ON_WAY" && viewMode !== "ADMITTED" && (
                                  <button
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                                      isLight
                                        ? "bg-rose-200 text-slate-900 hover:bg-rose-300"
                                        : "bg-rose-300 text-slate-900 hover:bg-rose-400"
                                    }`}
                                    onClick={(e) => { e.stopPropagation(); openMapNewTab(x?.lastGps?.lat, x?.lastGps?.lng); }}
                                  >
                                    Live Location
                                  </button>
                                )}

                                {viewMode === "ADMITTED" ? (
                                  <button
                                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500 text-white hover:bg-amber-600 transition-colors disabled:opacity-50"
                                    onClick={(e) => { e.stopPropagation(); askDischargeConfirmation(x); }}
                                    disabled={dischargeBusyId === x.patientId}
                                  >
                                    {dischargeBusyId === x.patientId ? "..." : "Discharge"}
                                  </button>
                                ) : viewMode === "DISCHARGED" ? (
                                  <span className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-100 text-emerald-700">
                                    <CheckCircleIcon sx={{ fontSize: 14, mr: 0.5 }} />
                                    Done
                                  </span>
                                ) : (
                                  <button
                                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500 text-white hover:bg-emerald-600 transition-colors"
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
              </main>
            )}
          </div>
        </div>
      </div>

      {/* Edit Doctor Modal */}
      {editingDoctor && (
        <div
          className="fixed inset-0 z-[1050] flex items-center justify-center p-4 bg-black/40"
          onClick={() => setEditingDoctor(null)}
        >
          <div
            className={`w-full max-w-3xl rounded-xl border shadow-lg ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex items-center justify-between border-b p-4 ${
              isLight ? "border-slate-200" : "border-slate-700"
            }`}>
              <h3 className={`text-lg font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>
                Edit Doctor
              </h3>
              <button
                type="button"
                onClick={() => setEditingDoctor(null)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                }`}
              >
                Close
              </button>
            </div>
            <div className="p-4 space-y-4">
              {doctorEditError && (
                <div className={`rounded-lg border p-3 text-sm ${
                  isLight ? "border-red-200 bg-red-50 text-red-700" : "border-red-800 bg-red-900/20 text-red-300"
                }`}>
                  {doctorEditError}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Doctor name"
                  value={doctorForm.name}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, name: e.target.value }))}
                />
                <input
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Mobile (10 digits)"
                  value={doctorForm.mobile}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, mobile: e.target.value }))}
                />
                <input
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Email"
                  value={doctorForm.email}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, email: e.target.value }))}
                />
                <input
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Department"
                  value={doctorForm.department}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, department: e.target.value }))}
                />  
                <input
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Specialization"
                  value={doctorForm.specialization}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, specialization: e.target.value }))}
                />
                <input
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Qualification"
                  value={doctorForm.qualification}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, qualification: e.target.value }))}
                />
                <input
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Experience (years)"
                  value={doctorForm.experience_years}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, experience_years: e.target.value }))}
                />
                <input
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Availability days"
                  value={doctorForm.availability_days}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, availability_days: e.target.value }))}
                />
                <input
                  type="time"
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  value={doctorForm.availability_from}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, availability_from: e.target.value }))}
                />
                <input
                  type="time"
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  value={doctorForm.availability_to}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, availability_to: e.target.value }))}
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDoctor(null)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveDoctorEdit}
                  disabled={doctorEditSaving}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-60"
                >
                  {doctorEditSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Modal */}
      {openItem && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/40"
          onClick={() => setOpenItem(null)}
        >
          <div
            className={`max-h-[90vh] w-full lg:w-[min(1200px,96vw)] overflow-y-auto rounded-xl border shadow-lg ${
              openItemIsCritical
                ? isLight
                  ? "bg-gradient-to-br from-red-100/60 to-rose-100/40 border-red-200"
                  : "bg-gradient-to-br from-red-900/35 to-rose-900/25 border-red-700"
                : isLight
                  ? "bg-gradient-to-br from-emerald-100/60 to-green-100/40 border-emerald-200"
                  : "bg-gradient-to-br from-emerald-900/35 to-green-900/25 border-emerald-700"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={`sticky top-0 flex items-center justify-between gap-4 border-b p-4 backdrop-blur-sm z-10 ${
              openItemIsCritical
                ? isLight
                  ? "bg-red-100/70 border-red-200"
                  : "bg-red-900/40 border-red-700"
                : isLight
                  ? "bg-emerald-100/70 border-emerald-200"
                  : "bg-emerald-900/40 border-emerald-700"
            }`}>
              <div>
                <h2 className="text-xl font-semibold text-black">
                  {openItem.patientName || openItem.name || "Patient Details"}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <span className={`px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium`}>
                    {prettyStatus(openItem.status)}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full font-medium ${
                    U(openItem.severity) === "CRITICAL"
                      ? "bg-red-100 text-red-700"
                      : "bg-emerald-100 text-emerald-700"
                  }`}>
                    {U(openItem.severity)}
                  </span>
                </div>
              </div>
              <button
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-medium hover:bg-slate-200 transition-colors"
                onClick={() => setOpenItem(null)}
              >
                Close
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 lg:p-6">
              {/* Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                {[
                  { label: "Ambulance", value: openItem.ambulanceType || openItem.ambulanceName || "Ambulance", icon: <LocalShippingIcon /> },
                  { label: "Vehicle", value: openItem.vehicleNumber || openItem.vehicle || "N/A", icon: <LocalShippingIcon /> },
                  { label: "Driver", value: openItem.driverName || "N/A", icon: <PersonIcon /> },
                  { label: "Driver Phone", value: openItem.driverPhone || "N/A", icon: <PhoneIcon /> },
                  { label: "Doctor", value: patientDetails.patient?.doctor?.name || "Not assigned", icon: <MedicalServicesIcon /> },
                  { label: "Staff", value: openItem.staffName || "Staff", icon: <MedicalServicesIcon /> },
                  { label: "Staff Phone", value: openItem.staffPhone || "N/A", icon: <PhoneIcon /> },
                  { label: "Distance", value: typeof openItem.distanceKm === "number" ? `${openItem.distanceKm.toFixed(1)} km` : "N/A", icon: <LocationOnIcon /> },
                  { label: "ETA", value: fmtEta(openItem.etaSec) || "N/A", icon: <AccessTimeIcon /> },
                ].map((item, idx) => (
                  <div key={idx} className={`rounded-lg border p-3 ${
                    openItemIsCritical
                      ? isLight
                        ? "bg-red-50/70 border-red-200"
                        : "bg-red-900/25 border-red-700"
                      : isLight
                        ? "bg-emerald-50/70 border-emerald-200"
                        : "bg-emerald-900/25 border-emerald-700"
                  }`}>
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-black">
                        {React.cloneElement(item.icon, { sx: { fontSize: 14 } })}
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

              {/* Map */}
              <div className={`rounded-lg border overflow-hidden ${
                isLight ? "border-slate-200" : "border-slate-700"
              }`}>
                <div className={`p-3 border-b flex items-center justify-between ${
                  isLight ? "border-slate-200 bg-slate-50" : "border-slate-700 bg-slate-800"
                }`}>
                  <h3 className="font-medium flex items-center gap-2 text-sm text-black">
                    <LocationOnIcon sx={{ fontSize: 16, color: "#3b82f6" }} />
                    Live Location
                  </h3>
                  {openItem?.lastGps?.lat && openItem?.lastGps?.lng && (
                    <button
                      onClick={() => openMapNewTab(openItem.lastGps.lat, openItem.lastGps.lng)}
                      className="text-sm text-emerald-600 hover:underline"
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
                    <p className="text-sm text-slate-400">Location not available</p>
                  </div>
                )}
              </div>

              {/* Recent reports (if available) */}
              {viewMode === "ADMITTED" && (
                <div className={`mt-4 rounded-lg border p-4 ${
                  isLight ? "border-slate-200 bg-slate-50" : "border-slate-700 bg-slate-800"
                }`}>
                  <h3 className="font-medium mb-3 flex items-center gap-2 text-sm text-black">
                    <MonitorHeartIcon sx={{ fontSize: 16, color: "#3b82f6" }} />
                    Recent Reports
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
              )}
            </div>
          </div>
        </div>
      )}

      {/* Discharge Confirmation Modal */}
      {dischargeConfirmItem && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/40"
          onClick={() => setDischargeConfirmItem(null)}
        >
          <div
            className={`w-full max-w-sm rounded-xl border shadow-lg p-4 ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className={`text-base font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>
              Confirm Discharge
            </h3>
            <p className={`mt-2 text-sm ${isLight ? "text-slate-600" : "text-slate-300"}`}>
              Discharge {dischargeConfirmItem.patientName || dischargeConfirmItem.name || "this patient"}?
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isLight ? "bg-slate-100 text-slate-700 hover:bg-slate-200" : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                }`}
                onClick={() => setDischargeConfirmItem(null)}
              >
                Cancel
              </button>
              <button
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500 text-white hover:bg-amber-600 transition-colors"
                onClick={confirmDischarge}
              >
                Discharge
              </button>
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
                    { label: "On Way", value: "ON_WAY" },
                    { label: "Arrived", value: "ARRIVED" },
                    { label: "Admitted", value: "ADMITTED" },
                    { label: "Discharged", value: "DISCHARGED" },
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
      `}</style>
    </div>
  );
}
