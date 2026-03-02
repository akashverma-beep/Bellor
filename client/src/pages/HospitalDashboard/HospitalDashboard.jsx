// HospitalDashboard.jsx - Professional Edition with Enhanced Responsive Design
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import { createSocket } from "../../utils/socket";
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
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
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
const STATUS_FLOW_STEPS = [
  "PATIENT_ONBOARD",
  "ON_THE_WAY",
  "REACHED_HOSPITAL",
  "PATIENT_ADMITTED",
];

const normalizePatientStatus = (status) => {
  const s = U(status);
  if (!s) return "PATIENT_ONBOARD";
  if ([
    "PATIENT_ONBOARD",
    "ONBOARD",
    "ON_BOARDED",
    "PATIENT_ON_BOARD",
    "PATIENT_BOARDING",
  ].includes(s)) return "PATIENT_ONBOARD";
  if (["ON_WAY", "ON_THE_WAY", "EN_ROUTE", "ENROUTE"].includes(s)) return "ON_THE_WAY";
  if (["REACHED_HOSPITAL", "ARRIVED", "AT_HOSPITAL", "REACHED"].includes(s)) return "REACHED_HOSPITAL";
  if (["PATIENT_ADMITTED", "ADMITTED"].includes(s)) return "PATIENT_ADMITTED";
  return s;
};

const getStatusFlowIndex = (status) => {
  const normalized = normalizePatientStatus(status);
  const idx = STATUS_FLOW_STEPS.indexOf(normalized);
  return idx >= 0 ? idx : 0;
};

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
  
  // Enhanced responsive breakpoints
  const [screenSize, setScreenSize] = useState({
    isMobile: false,
    isTablet: false,
    isDesktop: true,
    isLargeDesktop: false
  });
  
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
  const [incomingPatientIds, setIncomingPatientIds] = useState([]);
  const [statusTransitionById, setStatusTransitionById] = useState({});
  const [exitingPatientById, setExitingPatientById] = useState({});
  const [, setRealtimeStatus] = useState("idle");
  const [, setRealtimeError] = useState("");
  const socketRef = useRef(null);
  const joinedTripIdsRef = useRef(new Set());
  const seenPatientIdsRef = useRef(new Set());
  const hasInitializedSeenRef = useRef(false);
  const previousViewModeRef = useRef(viewMode);
  const previousStatusByPatientRef = useRef(new Map());
  const hasInitializedStatusRef = useRef(false);
  const previousStatusViewModeRef = useRef(viewMode);
  const previousIncomingByIdRef = useRef(new Map());
  const previousIncomingVisibleOrderRef = useRef([]);
  const exitAnimationTimersRef = useRef(new Map());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Enhanced responsive detection
  useEffect(() => {
    const checkScreenSize = () => {
      const width = window.innerWidth;
      setScreenSize({
        isMobile: width < 640,
        isTablet: width >= 640 && width < 1024,
        isDesktop: width >= 1024 && width < 1440,
        isLargeDesktop: width >= 1440
      });
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  const clearSession = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch (_) {
      // ignore logout failures; cookie cleared best-effort
    }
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
        setError("Unable to refresh dashboard data.");
      }
    })();
  }, []);

  useEffect(() => {
    if (!me?.hospital_id) return;

    const socket = createSocket();
    socketRef.current = socket;
    setRealtimeStatus("connecting");

    const joinHospital = () => {
      socket.emit("join:hospital", { hospitalId: me.hospital_id });
    };

    const rejoinTrips = () => {
      joinedTripIdsRef.current.forEach((tripId) => {
        socket.emit("join:trip", { tripId });
      });
    };

    const handleConnect = () => {
      setRealtimeStatus("connected");
      setRealtimeError("");
      joinHospital();
      rejoinTrips();
    };

    const handleReconnect = () => {
      setRealtimeStatus("connected");
      setRealtimeError("");
      joinHospital();
      rejoinTrips();
    };

    const handleConnectError = (err) => {
      const msg = err?.data?.message || err?.message || "Realtime connection failed";
      setRealtimeStatus("auth_error");
      setRealtimeError(msg);
      if (err?.data?.code === "AUTH_FAILED") clearSession();
    };

    const handleDisconnect = () => {
      setRealtimeStatus("disconnected");
    };

    socket.on("connect", handleConnect);
    socket.on("reconnect", handleReconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("error", handleConnectError);
    socket.on("disconnect", handleDisconnect);

    if (socket.connected) handleConnect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("reconnect", handleReconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("error", handleConnectError);
      socket.off("disconnect", handleDisconnect);
      socket.disconnect();
      socketRef.current = null;
      joinedTripIdsRef.current.clear();
    };
  }, [me?.hospital_id, clearSession]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;

    const activeTrips = [
      ...(items || []),
      ...(arrivedItems || []),
      ...(admittedItems || []),
    ];

    activeTrips.forEach((trip) => {
      const tripId = trip?.id ?? trip?.tripId ?? trip?.trip_id;
      if (!tripId) return;
      const key = String(tripId);
      if (joinedTripIdsRef.current.has(key)) return;
      socket.emit("join:trip", { tripId: key });
      joinedTripIdsRef.current.add(key);
    });
  }, [items, arrivedItems, admittedItems]);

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

  const getPatientItemKey = useCallback((item) => {
    const primary = item?.id ?? item?.patientId;
    if (primary != null && primary !== "") return String(primary);

    return [
      item?.patientName || item?.name || "unknown",
      item?.vehicleNumber || item?.vehicle || "na",
      item?.driverName || "na",
    ].join("|");
  }, []);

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

      // Always show CRITICAL first, then others
      if (sa !== sb) return sa - sb;

      if (appliedFilters.sort === "DISTANCE") {
        if (da !== db) return da - db;
        return tb - ta;
      }
      if (appliedFilters.sort === "SEVERITY") {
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

  // Enhanced Chart Data with responsive sample sizes
  const generateHourlyData = () => {
    const hours = screenSize.isMobile ? 12 : 24;
    const data = [];
    for (let i = 0; i < hours; i++) {
      data.push({
        hour: screenSize.isMobile ? `${i*2}:00` : `${i}:00`,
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
    const days = screenSize.isMobile ? ['Mon', 'Wed', 'Fri'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map(day => ({
      day,
      patients: Math.floor(Math.random() * 30) + 20,
      emergencies: Math.floor(Math.random() * 10) + 5,
      surgeries: Math.floor(Math.random() * 8) + 2,
    }));
  };

  const generateVitalsData = () => {
    const vitals = [
      { name: 'Heart Rate', value: 85, unit: 'bpm', icon: <FavoriteBorderIcon sx={{ fontSize: 16 }} />, normal: '60-100', status: 'normal' },
      { name: 'BP Systolic', value: 120, unit: 'mmHg', icon: <MonitorHeartIcon sx={{ fontSize: 16 }} />, normal: '90-120', status: 'normal' },
      { name: 'BP Diastolic', value: 80, unit: 'mmHg', icon: <MonitorHeartIcon sx={{ fontSize: 16 }} />, normal: '60-80', status: 'normal' },
      { name: 'SpO2', value: 98, unit: '%', icon: <AirIcon sx={{ fontSize: 16 }} />, normal: '95-100', status: 'normal' },
      { name: 'Temperature', value: 37.2, unit: '°C', icon: <ThermostatIcon sx={{ fontSize: 16 }} />, normal: '36.5-37.5', status: 'normal' },
      { name: 'Respiratory', value: 16, unit: '/min', icon: <OpacityIcon sx={{ fontSize: 16 }} />, normal: '12-20', status: 'normal' }
    ];
    return screenSize.isMobile ? vitals.slice(0, 4) : vitals;
  };

  const generateDepartmentData = () => {
    const depts = [
      { name: 'Emergency', occupancy: 85, patients: 24, staff: 12, color: '#ef4444' },
      { name: 'ICU', occupancy: 92, patients: 18, staff: 24, color: '#f97316' },
      { name: 'Cardiology', occupancy: 70, patients: 32, staff: 18, color: '#3b82f6' },
      { name: 'Pediatrics', occupancy: 65, patients: 28, staff: 15, color: '#10b981' },
      { name: 'Orthopedics', occupancy: 55, patients: 20, staff: 10, color: '#8b5cf6' },
    ];
    return screenSize.isMobile ? depts.slice(0, 3) : depts;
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
  ].filter(item => item.value > 0); // Remove zero values for better visualization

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
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric"
  })} | ${now.toLocaleTimeString(undefined, {
    hour: "2-digit", 
    minute: "2-digit",
    hour12: true
  })}`;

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
        { id: "all", label: screenSize.isMobile ? "All Ambulances" : "All Ambulances", short: "AL", icon: "Layers" },
        { id: "critical", label: "Critical", short: "CR", icon: "Warning" },
        { id: "normal", label: "Normal", short: "NR", icon: "Timeline" },
      ],
    },
    {
      title: "Navigation",
      items: [
        { id: "dashboard", label: screenSize.isMobile ? "Analytics" : "Analytics", short: "DB", icon: "Dashboard" },
        { id: "arrived", label: screenSize.isMobile ? "Arrived Patients" : "Arrived Patients", short: "AR", icon: "People" },
        { id: "admitted", label: screenSize.isMobile ? "Admitted Patients" : "Admitted Patients", short: "AD", icon: "Favorite" },
        { id: "discharged", label: screenSize.isMobile ? "Discharged Patients" : "Discharged Patients", short: "DC", icon: "CheckCircle" },
      ],
    },
    {
      title: "Quick Actions",
      items: [
        { id: "doctors", label: "Doctors", short: "DR", icon: "People" },
        { id: "add-doctor", label: "Add Doctor", short: "+", icon: "PersonAdd" },
        { id: "logout", label: "Log out", short: "LO", icon: "Logout" },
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
    else if (id === "logout") { logout(); }

    if (screenSize.isMobile) setIsMobileMenuOpen(false);
  };

  const onChatClick = () => {
    window.alert(language === "HI" ? "Chat support jald aa raha hai." : "Chat support is coming soon.");
  };

  const showPatientData = viewMode !== "DASHBOARD" && viewMode !== "DOCTORS";
  const showDoctorsData = viewMode === "DOCTORS";

  useEffect(() => {
    if (!showPatientData || loading) return;

    const currentIds = selectedItems
      .map(getPatientItemKey)
      .filter(Boolean);

    if (viewMode !== previousViewModeRef.current) {
      previousViewModeRef.current = viewMode;
      seenPatientIdsRef.current = new Set(currentIds);
      hasInitializedSeenRef.current = true;
      setIncomingPatientIds([]);
      return;
    }

    if (!hasInitializedSeenRef.current) {
      seenPatientIdsRef.current = new Set(currentIds);
      hasInitializedSeenRef.current = true;
      return;
    }

    const newIds = currentIds.filter((id) => !seenPatientIdsRef.current.has(id));
    if (!newIds.length) return;

    setIncomingPatientIds((prev) => Array.from(new Set([...prev, ...newIds])));
    newIds.forEach((id) => seenPatientIdsRef.current.add(id));

    const timer = setTimeout(() => {
      setIncomingPatientIds((prev) => prev.filter((id) => !newIds.includes(id)));
    }, 1700);

    return () => clearTimeout(timer);
  }, [selectedItems, viewMode, showPatientData, loading, getPatientItemKey]);

  useEffect(() => {
    if (!showPatientData || loading) return;

    const currentStatusById = new Map(
      selectedItems
        .map((item) => {
          const key = getPatientItemKey(item);
          if (!key) return null;
          return [key, normalizePatientStatus(getDisplayStatus(item))];
        })
        .filter(Boolean)
    );

    if (viewMode !== previousStatusViewModeRef.current) {
      previousStatusViewModeRef.current = viewMode;
      previousStatusByPatientRef.current = currentStatusById;
      hasInitializedStatusRef.current = true;
      setStatusTransitionById({});
      return;
    }

    if (!hasInitializedStatusRef.current) {
      previousStatusByPatientRef.current = currentStatusById;
      hasInitializedStatusRef.current = true;
      return;
    }

    const previousStatusById = previousStatusByPatientRef.current;
    const changed = [];

    currentStatusById.forEach((nextStatus, key) => {
      const prevStatus = previousStatusById.get(key);
      if (prevStatus && prevStatus !== nextStatus) {
        changed.push({ key, from: prevStatus, to: nextStatus });
      }
    });

    previousStatusByPatientRef.current = currentStatusById;
    if (!changed.length) return;

    setStatusTransitionById((prev) => {
      const next = { ...prev };
      changed.forEach(({ key, from, to }) => {
        next[key] = { from, to };
      });
      return next;
    });

    const timer = setTimeout(() => {
      setStatusTransitionById((prev) => {
        const next = { ...prev };
        changed.forEach(({ key }) => delete next[key]);
        return next;
      });
    }, 2300);

    return () => clearTimeout(timer);
  }, [
    selectedItems,
    viewMode,
    showPatientData,
    loading,
    getPatientItemKey,
    getDisplayStatus,
  ]);

  useEffect(() => {
    if (!showPatientData || loading) return;

    if (viewMode !== "INCOMING") {
      previousIncomingByIdRef.current = new Map();
      previousIncomingVisibleOrderRef.current = [];
      setExitingPatientById((prev) => (Object.keys(prev).length ? {} : prev));
      exitAnimationTimersRef.current.forEach((timerId) => clearTimeout(timerId));
      exitAnimationTimersRef.current.clear();
      return;
    }

    const currentIncomingById = new Map(
      selectedItems
        .map((item) => {
          const key = getPatientItemKey(item);
          if (!key) return null;
          return [key, item];
        })
        .filter(Boolean)
    );
    const currentVisibleIncomingOrder = filtered
      .map((item) => getPatientItemKey(item))
      .filter(Boolean);

    const removed = [];
    previousIncomingByIdRef.current.forEach((item, key) => {
      if (!currentIncomingById.has(key)) {
        removed.push([key, item]);
      }
    });

    const visibleRemoved = removed
      .map(([key, item]) => ({
        key,
        item,
        exitIndex: previousIncomingVisibleOrderRef.current.indexOf(key),
      }))
      .filter((entry) => entry.exitIndex >= 0);

    if (visibleRemoved.length) {
      setExitingPatientById((prev) => {
        const next = { ...prev };
        visibleRemoved.forEach(({ key, item, exitIndex }) => {
          next[key] = {
            ...item,
            status: "PATIENT_ADMITTED",
            __exitIndex: exitIndex,
          };
        });
        return next;
      });

      visibleRemoved.forEach(({ key }) => {
        const existingTimer = exitAnimationTimersRef.current.get(key);
        if (existingTimer) clearTimeout(existingTimer);

        const timer = setTimeout(() => {
          setExitingPatientById((prev) => {
            if (!prev[key]) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
          });
          exitAnimationTimersRef.current.delete(key);
        }, 720);

        exitAnimationTimersRef.current.set(key, timer);
      });
    }

    previousIncomingByIdRef.current = currentIncomingById;
    previousIncomingVisibleOrderRef.current = currentVisibleIncomingOrder;
  }, [selectedItems, filtered, viewMode, showPatientData, loading, getPatientItemKey]);

  useEffect(
    () => () => {
      exitAnimationTimersRef.current.forEach((timerId) => clearTimeout(timerId));
      exitAnimationTimersRef.current.clear();
    },
    []
  );

  const openItemIsCritical = U(openItem?.severity) === "CRITICAL";
  const chipBaseCls = (selected) => `px-2 sm:px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
    selected
      ? isLight
        ? "bg-[#1a87d8] text-white border-[#1a87d8]"
        : "bg-blue-600 text-white border-blue-600"
      : isLight
        ? "bg-white/85 text-slate-600 border-[#c8dbef] hover:bg-[#eef6ff]"
        : "bg-slate-800 text-slate-300 border-slate-600 hover:bg-slate-700/80"
  }`;
  const activeFilterCount =
    (appliedFilters.severity !== "ALL" ? 1 : 0) +
    (appliedFilters.status !== "ALL" ? 1 : 0) +
    (appliedFilters.sort !== "TIME" ? 1 : 0);
  const exitingIncomingCards = useMemo(() => {
    if (viewMode !== "INCOMING") return [];
    const activeKeys = new Set(filtered.map((item) => getPatientItemKey(item)).filter(Boolean));

    return Object.entries(exitingPatientById)
      .filter(([key]) => !activeKeys.has(key))
      .map(([key, item]) => ({
        ...item,
        __isExiting: true,
        __patientCardKey: key,
      }));
  }, [viewMode, filtered, exitingPatientById, getPatientItemKey]);

  const patientCardsToRender = useMemo(() => {
    if (!showPatientData) return [];
    if (viewMode !== "INCOMING") return filtered;
    const mergedCards = [...filtered];
    const orderedExiting = [...exitingIncomingCards].sort(
      (a, b) => (a.__exitIndex ?? Number.MAX_SAFE_INTEGER) - (b.__exitIndex ?? Number.MAX_SAFE_INTEGER)
    );

    orderedExiting.forEach((item) => {
      const index = Math.max(0, Math.min(item.__exitIndex ?? mergedCards.length, mergedCards.length));
      mergedCards.splice(index, 0, item);
    });

    return mergedCards;
  }, [showPatientData, viewMode, filtered, exitingIncomingCards]);

  // Responsive column counts
  const getGridCols = () => {
    if (screenSize.isLargeDesktop) return "lg:grid-cols-4";
    if (screenSize.isDesktop) return "lg:grid-cols-4";
    if (screenSize.isTablet) return "md:grid-cols-2";
    return "grid-cols-1";
  };

  const getChartLayout = () => {
    if (screenSize.isMobile) return "vertical";
    return "horizontal";
  };

  // Enhanced Stat Card Component with responsive design
  const StatCard = ({ title, value, icon: Icon, trend, color, subtitle, onClick, details, joined = false }) => (
    <div
      className={`hospital-stat-card relative overflow-hidden transition-all cursor-pointer group ${
        joined
          ? `${isLight ? "bg-white/70 border border-[#cfe2f4]" : "bg-slate-900"}`
          : `rounded-lg sm:rounded-xl border ${
              isLight
                ? "bg-white/80 border-[#cfe2f4] hover:border-[#b8d4ec] hover:shadow-md"
                : "bg-slate-800/90 border-slate-700 hover:border-slate-600 hover:shadow-md"
            }`
      }`}
      onMouseEnter={() => setHoveredCard(title)}
      onMouseLeave={() => setHoveredCard(null)}
      onClick={onClick}
    >
      <div className="relative p-3 sm:p-4 lg:p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <p className={`text-xs sm:text-sm font-medium truncate ${
              isLight ? "text-slate-600" : "text-slate-400"
            }`}>{title}</p>
            <p className={`text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-semibold mt-1 ${
              isLight ? "text-slate-900" : "text-white"
            }`}>{value}</p>
            {subtitle && (
              <p className={`text-xs mt-1 hidden sm:block ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                {subtitle}
              </p>
            )}
          </div>
          <div className={`p-2 sm:p-2.5 lg:p-3 rounded-lg transition-all ${
            isLight ? "bg-[#e8f2fb]" : "bg-slate-700"
          }`}>
            <Icon sx={{ fontSize: screenSize.isMobile ? 16 : 20, color: color }} />
          </div>
        </div>

        {details && hoveredCard === title && (
          <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/5 to-transparent">
            <div className="flex gap-3 text-xs">
              {details.map((d, i) => (
                <div key={i}>
                  <span className="text-slate-500">{d.label}:</span>
                  <span className="ml-1 font-medium">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  useEffect(() => {
    const updateThemeFromNewDoctorDashboard = () => {
      const newDoctorTheme = localStorage.getItem("dashboard-theme") || "dark";
      setTheme(newDoctorTheme);
    };

    window.addEventListener("storage", updateThemeFromNewDoctorDashboard);

    return () => {
      window.removeEventListener("storage", updateThemeFromNewDoctorDashboard);
    };
  }, []);

  return (
    <div className={`hospital-dashboard-root ${isLight ? "hospital-theme-light" : "hospital-theme-dark"} relative h-screen flex flex-col overflow-x-hidden ${
      isLight ? "bg-blue-100" : "bg-slate-950"
    }`}>
      <div className={`hospital-topbar relative z-30 ${
        isLight ? "bg-blue-50/90" : "bg-slate-950/90"
      } backdrop-blur-sm border-b ${isLight ? "border-blue-200" : "border-slate-800"}`}>
        <DashboardHeader
          isLight={isLight}
          language={language}
          onLanguageChange={onLanguageChange}
          onChatClick={onChatClick}
          onMenuClick={() => {
            if (screenSize.isMobile || screenSize.isTablet) {
              setIsMobileMenuOpen((prev) => !prev);
            } else {
              setIsSidebarCollapsed((prev) => !prev);
            }
          }}
          onToggleTheme={toggleTheme}
          isMobileMenuOpen={isMobileMenuOpen}
          showMenuButton={screenSize.isMobile || screenSize.isTablet}
          showBrand
          highlightBrandTitle
          brandTitle={hospitalName}
          brandSubtitle={sidebarSubtitle}
          brandTitleTruncate
          compactMode={screenSize.isMobile}
          accountMenuItems={[
            {
              id: "profile",
              label: "My Profile",
              icon: <PersonIcon sx={{ fontSize: 18 }} />,
              onClick: () => window.alert("My Profile is coming soon."),
            },
          ]}
        />
      </div>

      {/* Main Content */}
      <div className="hospital-main-shell relative z-10 flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className={`
          fixed lg:relative left-0 z-30 transform transition-transform duration-300 ease-in-out
          top-16 sm:top-[84px] bottom-0 lg:top-auto lg:bottom-auto
          w-[88vw] max-w-[360px] sm:w-[72vw] sm:max-w-[340px] md:w-[58vw] md:max-w-[320px] lg:w-auto lg:max-w-none
          ${
            screenSize.isMobile || screenSize.isTablet
              ? (isMobileMenuOpen ? "translate-x-0" : "-translate-x-full")
              : "translate-x-0"
          }
        `}>
          <Sidebar
            title={hospitalName}
            subtitle={sidebarSubtitle}
            isLight={isLight}
            sections={sidebarSections}
            activeItem={sidebarActiveItem}
            onSelect={onSidebarSelect}
            showBrandRow={false}
            showFeatureSection
            featureTitle="Feature"
            collapsed={screenSize.isMobile ? false : isSidebarCollapsed}
            onToggleCollapse={() => {
              if (screenSize.isMobile || screenSize.isTablet) {
                setIsMobileMenuOpen((prev) => !prev);
              } else {
                setIsSidebarCollapsed((prev) => !prev);
              }
            }}
            compactMode={screenSize.isMobile}
          />
        </div>

        {/* Mobile/Tablet Menu Overlay */}
        {(screenSize.isMobile || screenSize.isTablet) && isMobileMenuOpen && (
          <div
            className="fixed inset-x-0 bottom-0 top-16 sm:top-[84px] bg-black/50 z-20"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-2 sm:p-3 md:p-4 lg:p-6 space-y-4 sm:space-y-6">
            {/* KPI Cards - Dashboard only with responsive grid */}
            {viewMode === "DASHBOARD" && (
              <div className={`grid ${getGridCols()} gap-2 sm:gap-3 md:gap-4`}>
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

            {/* Analytics Section with responsive layouts */}
            {viewMode === "DASHBOARD" && (
              <div className="space-y-4 sm:space-y-6">
                {/* Chart Controls - Responsive */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h2 className={`text-base sm:text-lg font-semibold ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>
                      {screenSize.isMobile ? "Analytics" : "Analytics Overview"}
                    </h2>
                    <button
                      onClick={() => loadDashboardData(true)}
                      className={`p-1.5 sm:p-2 rounded-lg transition-colors ${
                        isLight ? "text-slate-500 hover:bg-blue-100" : "text-slate-500 hover:bg-slate-800"
                      }`}
                    >
                      <RefreshIcon sx={{ fontSize: screenSize.isMobile ? 14 : 16 }} />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={timeRange}
                      onChange={(e) => setTimeRange(e.target.value)}
                      className={`px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm border ${
                        isLight
                          ? "bg-white border-blue-200 text-slate-900"
                          : "bg-slate-800 border-slate-700 text-white"
                      }`}
                    >
                      <option value="24h">{screenSize.isMobile ? '24H' : 'Last 24 Hours'}</option>
                      <option value="7d">{screenSize.isMobile ? '7D' : 'Last 7 Days'}</option>
                      <option value="30d">{screenSize.isMobile ? '30D' : 'Last 30 Days'}</option>
                    </select>

                    <div className={`flex rounded-lg overflow-hidden border ${
                      isLight ? "border-blue-200" : "border-slate-700"
                    }`}>
                      <button
                        onClick={() => setSelectedChart("area")}
                        className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs font-medium transition-colors ${
                          selectedChart === "area"
                            ? isLight
                              ? "bg-blue-200 text-slate-900"
                              : "bg-slate-700 text-white"
                            : isLight
                              ? "bg-white text-slate-500 hover:bg-blue-50"
                              : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        }`}
                      >
                        {screenSize.isMobile ? 'A' : 'Area'}
                      </button>
                      <button
                        onClick={() => setSelectedChart("line")}
                        className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs font-medium transition-colors ${
                          selectedChart === "line"
                            ? isLight
                              ? "bg-blue-200 text-slate-900"
                              : "bg-slate-700 text-white"
                            : isLight
                              ? "bg-white text-slate-500 hover:bg-blue-50"
                              : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        }`}
                      >
                        {screenSize.isMobile ? 'L' : 'Line'}
                      </button>
                      <button
                        onClick={() => setSelectedChart("bar")}
                        className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs font-medium transition-colors ${
                          selectedChart === "bar"
                            ? isLight
                              ? "bg-blue-200 text-slate-900"
                              : "bg-slate-700 text-white"
                            : isLight
                              ? "bg-white text-slate-500 hover:bg-blue-50"
                              : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        }`}
                      >
                        {screenSize.isMobile ? 'B' : 'Bar'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Main Charts Row - Responsive */}
                <div className={`grid ${screenSize.isMobile ? 'grid-cols-1' : 'lg:grid-cols-2'} gap-4 sm:gap-6`}>
                  {/* Main Chart */}
                  <div className={`hospital-surface-panel rounded-lg sm:rounded-xl border p-3 sm:p-4 lg:p-5 ${
                    isLight ? "bg-white border-blue-200" : "bg-slate-800/90 border-slate-700"
                  }`}>
                    <div className="flex items-center justify-between mb-3 sm:mb-4">
                      <h3 className={`font-medium text-xs sm:text-sm ${
                        isLight ? "text-slate-900" : "text-white"
                      }`}>
                        {screenSize.isMobile ? 'Trends' : 'Emergency Trends'}
                      </h3>
                      <div className="flex items-center gap-1 sm:gap-2">
                        <DownloadIcon sx={{ fontSize: screenSize.isMobile ? 14 : 16, color: isLight ? "#94a3b8" : "#64748b", cursor: "pointer" }} />
                        <ShareIcon sx={{ fontSize: screenSize.isMobile ? 14 : 16, color: isLight ? "#94a3b8" : "#64748b", cursor: "pointer" }} />
                      </div>
                    </div>

                    <ResponsiveContainer width="100%" height={screenSize.isMobile ? 180 : 250}>
                      {selectedChart === "area" ? (
                        <AreaChart data={hourlyData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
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
                          <XAxis 
                            dataKey="hour" 
                            stroke={isLight ? "#64748b" : "#94a3b8"} 
                            tick={{ fontSize: screenSize.isMobile ? 8 : 10 }}
                            interval={screenSize.isMobile ? 3 : 2}
                          />
                          <YAxis 
                            stroke={isLight ? "#64748b" : "#94a3b8"} 
                            tick={{ fontSize: screenSize.isMobile ? 8 : 10 }}
                            width={screenSize.isMobile ? 25 : 30}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: isLight ? "white" : "#1e293b",
                              borderColor: isLight ? "#e2e8f0" : "#334155",
                              color: isLight ? "#0f172a" : "white",
                              fontSize: screenSize.isMobile ? "10px" : "12px",
                              padding: screenSize.isMobile ? "4px" : "8px"
                            }}
                          />
                          {!screenSize.isMobile && <Legend wrapperStyle={{ fontSize: "10px" }} />}
                          <Area type="monotone" dataKey="incoming" stroke="#3b82f6" fill="url(#incomingGrad)" name="Incoming" />
                          <Area type="monotone" dataKey="critical" stroke="#ef4444" fill="url(#criticalGrad)" name="Critical" />
                        </AreaChart>
                      ) : selectedChart === "line" ? (
                        <LineChart data={hourlyData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} />
                          <XAxis dataKey="hour" stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: screenSize.isMobile ? 8 : 10 }} />
                          <YAxis stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: screenSize.isMobile ? 8 : 10 }} />
                          <Tooltip />
                          {!screenSize.isMobile && <Legend />}
                          <Line type="monotone" dataKey="incoming" stroke="#3b82f6" strokeWidth={2} />
                          <Line type="monotone" dataKey="critical" stroke="#ef4444" strokeWidth={2} />
                          <Line type="monotone" dataKey="responseTime" stroke="#10b981" strokeWidth={2} />
                        </LineChart>
                      ) : (
                        <BarChart data={hourlyData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} />
                          <XAxis dataKey="hour" stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: screenSize.isMobile ? 8 : 10 }} />
                          <YAxis stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: screenSize.isMobile ? 8 : 10 }} />
                          <Tooltip />
                          {!screenSize.isMobile && <Legend />}
                          <Bar dataKey="incoming" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={screenSize.isMobile ? 6 : 12} />
                          <Bar dataKey="critical" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={screenSize.isMobile ? 6 : 12} />
                        </BarChart>
                      )}
                    </ResponsiveContainer>
                  </div>

                  {/* Distribution Chart - Hide on smallest mobile if needed */}
                  {(!screenSize.isMobile || screenSize.isTablet) && (
                    <div className={`hospital-surface-panel rounded-lg sm:rounded-xl border p-3 sm:p-4 lg:p-5 ${
                      isLight ? "bg-white border-blue-200" : "bg-slate-800/90 border-slate-700"
                    }`}>
                      <h3 className={`font-medium text-xs sm:text-sm mb-3 sm:mb-4 ${
                        isLight ? "text-slate-900" : "text-white"
                      }`}>
                        {screenSize.isMobile ? 'Distribution' : 'Current Distribution'}
                      </h3>
                      <ResponsiveContainer width="100%" height={screenSize.isMobile ? 150 : 250}>
                        <PieChart>
                          <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={screenSize.isMobile ? 30 : 50}
                            outerRadius={screenSize.isMobile ? 50 : 70}
                            paddingAngle={5}
                            dataKey="value"
                            label={screenSize.isDesktop ? ({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%` : false}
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
                  )}
                </div>

                {/* Second Row - Responsive columns */}
                <div className={`grid ${
                  screenSize.isMobile 
                    ? 'grid-cols-1' 
                    : screenSize.isTablet 
                      ? 'grid-cols-2' 
                      : 'lg:grid-cols-3'
                } gap-4 sm:gap-6`}>
                  
                  {/* Performance Radar - Hide on small mobile */}
                  {(!screenSize.isMobile || screenSize.isTablet) && (
                    <div className={`hospital-surface-panel rounded-lg sm:rounded-xl border p-3 sm:p-4 lg:p-5 ${
                      isLight ? "bg-white border-blue-200" : "bg-slate-800/90 border-slate-700"
                    }`}>
                      <h3 className={`font-medium text-xs sm:text-sm mb-3 sm:mb-4 ${
                        isLight ? "text-slate-900" : "text-white"
                      }`}>Performance</h3>
                      <ResponsiveContainer width="100%" height={screenSize.isMobile ? 150 : 200}>
                        <RadarChart cx="50%" cy="50%" outerRadius={screenSize.isMobile ? "60%" : "70%"} data={radarData}>
                          <PolarGrid stroke={isLight ? "#cbd5e1" : "#475569"} />
                          <PolarAngleAxis dataKey="subject" tick={{ fontSize: screenSize.isMobile ? 8 : 10 }} stroke={isLight ? "#64748b" : "#94a3b8"} />
                          <PolarRadiusAxis angle={30} domain={[0, 150]} tick={{ fontSize: screenSize.isMobile ? 6 : 8 }} />
                          <Radar name="Current" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                          <Radar name="Target" dataKey="B" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                          {!screenSize.isMobile && <Legend wrapperStyle={{ fontSize: "8px" }} />}
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {/* Department Occupancy - Always show */}
                  <div className={`hospital-surface-panel rounded-lg sm:rounded-xl border p-3 sm:p-4 lg:p-5 ${
                    isLight ? "bg-white border-blue-200" : "bg-slate-800/90 border-slate-700"
                  }`}>
                    <h3 className={`font-medium text-xs sm:text-sm mb-3 sm:mb-4 ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>
                      {screenSize.isMobile ? 'Dept Status' : 'Department Status'}
                    </h3>
                    <div className="space-y-2 sm:space-y-3">
                      {departmentData.map((dept, idx) => (
                        <div key={idx}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className={`${isLight ? "text-slate-600" : "text-slate-400"} ${screenSize.isMobile ? 'text-[10px]' : ''}`}>
                              {screenSize.isMobile ? dept.name.substring(0, 4) : dept.name}
                            </span>
                            <span className="font-medium text-xs">{dept.occupancy}%</span>
                          </div>
                          <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${dept.occupancy}%`, backgroundColor: dept.color }}
                            />
                          </div>
                          {!screenSize.isMobile && (
                            <div className="flex justify-between text-xs mt-1">
                              <span className={isLight ? "text-slate-500" : "text-slate-500"}>
                                <PeopleIcon sx={{ fontSize: 12 }} /> {dept.patients}
                              </span>
                              <span className={isLight ? "text-slate-500" : "text-slate-500"}>
                                <MedicalServicesIcon sx={{ fontSize: 12 }} /> {dept.staff}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quick Stats - Always show */}
                  <div className={`hospital-surface-panel rounded-lg sm:rounded-xl border p-3 sm:p-4 lg:p-5 ${
                    isLight ? "bg-white border-blue-200" : "bg-slate-800/90 border-slate-700"
                  }`}>
                    <h3 className={`font-medium text-xs sm:text-sm mb-3 sm:mb-4 ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>
                      {screenSize.isMobile ? 'Stats' : 'Quick Stats'}
                    </h3>

                    <div className={`grid ${screenSize.isMobile ? 'grid-cols-2' : 'grid-cols-2'} gap-2 sm:gap-3`}>
                      <div className={`p-2 sm:p-3 rounded-lg ${
                        isLight ? "bg-blue-100" : "bg-slate-700/50"
                      }`}>
                        <SpeedIcon sx={{ fontSize: screenSize.isMobile ? 14 : 16, color: "#3b82f6", mb: 0.5 }} />
                        <p className={`text-[10px] sm:text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>Response</p>
                        <p className={`text-sm sm:text-base font-semibold ${
                          isLight ? "text-slate-900" : "text-white"
                        }`}>8.5m</p>
                      </div>

                      <div className={`p-2 sm:p-3 rounded-lg ${
                        isLight ? "bg-blue-100" : "bg-slate-700/50"
                      }`}>
                        <LocalHospitalIcon sx={{ fontSize: screenSize.isMobile ? 14 : 16, color: "#10b981", mb: 0.5 }} />
                        <p className={`text-[10px] sm:text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>Beds</p>
                        <p className="text-sm sm:text-base font-semibold text-emerald-600">78%</p>
                      </div>

                      <div className={`p-2 sm:p-3 rounded-lg ${
                        isLight ? "bg-blue-100" : "bg-slate-700/50"
                      }`}>
                        <PeopleIcon sx={{ fontSize: screenSize.isMobile ? 14 : 16, color: "#8b5cf6", mb: 0.5 }} />
                        <p className={`text-[10px] sm:text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>Staff</p>
                        <p className={`text-sm sm:text-base font-semibold ${
                          isLight ? "text-slate-900" : "text-white"
                        }`}>24</p>
                      </div>

                      <div className={`p-2 sm:p-3 rounded-lg ${
                        isLight ? "bg-blue-100" : "bg-slate-700/50"
                      }`}>
                        <BedIcon sx={{ fontSize: screenSize.isMobile ? 14 : 16, color: "#f97316", mb: 0.5 }} />
                        <p className={`text-[10px] sm:text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>ICU</p>
                        <p className={`text-sm sm:text-base font-semibold ${
                          isLight ? "text-slate-900" : "text-white"
                        }`}>8</p>
                      </div>
                    </div>

                    <button
                      className={`hospital-primary-btn w-full mt-3 sm:mt-4 py-2 sm:py-2.5 px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-medium transition-colors
                        bg-blue-500 text-white hover:bg-blue-600
                      `}
                    >
                      {screenSize.isMobile ? 'Report' : 'View Full Report'}
                    </button>
                  </div>
                </div>

                {/* Daily Overview Chart - Hide on small mobile if needed */}
                {(!screenSize.isMobile || screenSize.isTablet) && (
                  <div className={`hospital-surface-panel rounded-lg sm:rounded-xl border p-3 sm:p-4 lg:p-5 ${
                    isLight ? "bg-white border-blue-200" : "bg-slate-800/90 border-slate-700"
                  }`}>
                    <h3 className={`font-medium text-xs sm:text-sm mb-3 sm:mb-4 ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>
                      {screenSize.isMobile ? 'Weekly' : 'Weekly Overview'}
                    </h3>
                    <ResponsiveContainer width="100%" height={screenSize.isMobile ? 150 : 200}>
                      <ComposedChart data={dailyData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "#334155"} />
                        <XAxis dataKey="day" stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: screenSize.isMobile ? 8 : 10 }} />
                        <YAxis yAxisId="left" stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: screenSize.isMobile ? 8 : 10 }} width={screenSize.isMobile ? 25 : 30} />
                        <YAxis yAxisId="right" orientation="right" stroke={isLight ? "#64748b" : "#94a3b8"} tick={{ fontSize: screenSize.isMobile ? 8 : 10 }} width={screenSize.isMobile ? 25 : 30} />
                        <Tooltip />
                        <Bar yAxisId="left" dataKey="patients" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={screenSize.isMobile ? 8 : 20} />
                        <Bar yAxisId="left" dataKey="emergencies" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={screenSize.isMobile ? 8 : 20} />
                        <Line yAxisId="right" type="monotone" dataKey="surgeries" stroke="#10b981" strokeWidth={2} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}

            {/* Doctors List */}
            {showDoctorsData && (
              <main className={`hospital-surface-main rounded-xl border shadow-sm overflow-hidden ${
                isLight ? "border-blue-200 bg-white" : "border-slate-700 bg-slate-800"
              }`}>
                <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b p-4 ${
                  isLight ? "border-blue-200" : "border-slate-700"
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
                      className={`hospital-input w-full rounded-lg border px-4 py-2 pl-9 text-sm outline-none transition-colors ${
                        isLight
                          ? "border-blue-200 bg-white text-slate-900 focus:border-blue-300"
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
                          isLight ? "border-blue-200 bg-blue-100" : "border-slate-700 bg-slate-700"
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
                      isLight ? "border-blue-300 bg-blue-50" : "border-slate-700 bg-slate-900/50"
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
                            <tr key={d.id} className={isLight ? "divide-blue-200" : "divide-slate-700"}>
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
                                  className={`hospital-soft-btn inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                                    isLight
                                      ? "bg-blue-100 text-slate-700 hover:bg-blue-200"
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
              <main className={`hospital-surface-main rounded-lg sm:rounded-xl border shadow-sm overflow-hidden ${
                isLight ? "border-blue-200 bg-white" : "border-slate-700 bg-slate-800"
              }`}>
                {/* Header - Responsive */}
                <div className={`border-b p-3 sm:p-4 ${
                  isLight
                    ? "border-blue-200 bg-gradient-to-r from-[#edf6ff] via-[#f7fbff] to-[#e9f3ff]"
                    : "border-slate-700 bg-gradient-to-r from-slate-900/95 via-slate-800/90 to-slate-900/95"
                }`}>
                  <div
                    className={`rounded-2xl border px-3 sm:px-4 py-2.5 sm:py-3 backdrop-blur-sm ${
                      isLight
                        ? "border-blue-200/85 bg-white/84 shadow-[0_10px_24px_rgba(37,99,235,0.10)]"
                        : "border-slate-600/80 bg-slate-900/50 shadow-[0_10px_28px_rgba(2,6,23,0.45)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 sm:gap-4 flex-nowrap overflow-x-auto">
                      <div className="flex items-center gap-2.5 min-w-0 shrink-0">
                        <div className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
                          isLight
                            ? "border-blue-200 bg-white text-blue-700 shadow-sm"
                            : "border-slate-600 bg-slate-800 text-blue-300"
                        }`}>
                          <LocalShippingIcon sx={{ fontSize: 17 }} />
                        </div>
                        <div className="min-w-0">
                          <h2 className={`text-sm sm:text-base lg:text-lg font-semibold truncate ${
                            isLight ? "text-slate-900" : "text-white"
                          }`}>
                            {panelTitle}
                          </h2>
                          <p className={`hidden sm:block text-[11px] ${
                            isLight ? "text-slate-600" : "text-slate-300"
                          }`}>
                            Live incoming patients
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                        <div className={`inline-flex items-center gap-2 rounded-xl border px-2.5 sm:px-3 py-1.5 sm:py-2 ${
                          isLight
                            ? "border-blue-200 bg-blue-50/95 text-slate-800 shadow-[0_8px_16px_rgba(37,99,235,0.15)]"
                            : "border-slate-600 bg-slate-800 text-slate-100 shadow-[0_8px_16px_rgba(2,6,23,0.45)]"
                        }`}>
                          <span className={`inline-flex h-2 w-2 rounded-full animate-pulse ${isLight ? "bg-blue-500" : "bg-sky-400"}`} />
                          <span className={`text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide ${
                            isLight ? "text-slate-600" : "text-slate-300"
                          }`}>
                            PATIENTS
                          </span>
                          <span className={`inline-flex items-center justify-center min-w-[28px] h-6 px-1.5 rounded-lg text-sm sm:text-base font-bold leading-none ${
                            isLight ? "bg-blue-600 text-white" : "bg-sky-600 text-white"
                          }`}>
                            {String(filtered.length).padStart(2, "0")}
                          </span>
                        </div>

                        <div className="relative w-[190px] sm:w-[260px] lg:w-[320px]">
                          <input
                            className={`hospital-input w-full rounded-xl border px-3 sm:px-4 py-2 sm:py-2.5 pl-9 sm:pl-10 text-xs sm:text-sm outline-none transition-colors ${
                              isLight
                                ? "border-blue-200 bg-white text-slate-900 focus:border-blue-300 shadow-[0_4px_12px_rgba(15,23,42,0.06)]"
                                : "border-slate-700 bg-slate-900 text-slate-100 focus:border-slate-500"
                            } ${!showPatientData ? "opacity-50 cursor-not-allowed" : ""}`}
                            placeholder={screenSize.isMobile ? "Search..." : "Search patients..."}
                            value={query}
                            onChange={handleSearchChange}
                            disabled={!showPatientData}
                          />
                          <SearchRoundedIcon sx={{
                            fontSize: screenSize.isMobile ? 14 : 16,
                            color: isLight ? "#64748b" : "#94a3b8",
                            position: "absolute",
                            left: screenSize.isMobile ? 10 : 12,
                            top: "50%",
                            transform: "translateY(-50%)"
                          }} />
                        </div>

                        <button
                          onClick={() => {
                            setDraftFilters(appliedFilters);
                            setShowFilters(true);
                          }}
                          className={`hospital-soft-btn px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5 sm:gap-2 ${
                            activeFilterCount > 0
                              ? "bg-blue-600 text-white hover:bg-blue-700 shadow-[0_8px_16px_rgba(37,99,235,0.30)]"
                              : isLight
                                ? "bg-blue-100 text-slate-700 hover:bg-blue-200"
                                : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                          }`}
                        >
                          <FilterListIcon sx={{ fontSize: screenSize.isMobile ? 14 : 16 }} />
                          <span>Filters</span>
                          {activeFilterCount > 0 && (
                            <span
                              className={`inline-flex h-5 min-w-[22px] items-center justify-center rounded-full px-1 text-[10px] font-bold ring-1 shadow-sm ${
                                isLight
                                  ? "bg-white text-blue-700 ring-blue-100"
                                  : "bg-white text-sky-700 ring-slate-200"
                              }`}
                            >
                              {activeFilterCount}
                            </span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Patient List - Responsive */}
                <div className="p-2 sm:p-3 md:p-4">
                  {loading ? (
                    <div className="space-y-2 sm:space-y-3">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className={`h-16 sm:h-20 rounded-lg border animate-pulse ${
                          isLight ? "border-blue-200 bg-blue-100" : "border-slate-700 bg-slate-700"
                        }`} />
                      ))}
                    </div>
                  ) : patientCardsToRender.length === 0 ? (
                    <div className={`relative overflow-hidden rounded-2xl border p-6 sm:p-10 text-center ${
                      isLight
                        ? "border-blue-300/80 bg-gradient-to-br from-[#f4f8ff] via-[#edf5ff] to-[#e9f2ff] shadow-[0_14px_32px_rgba(37,99,235,0.12)]"
                        : "border-slate-700 bg-gradient-to-br from-slate-900/75 via-slate-800/70 to-slate-900/85 shadow-[0_14px_32px_rgba(2,6,23,0.45)]"
                    }`}>
                      <span className={`pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full blur-3xl ${
                        isLight ? "bg-blue-200/65" : "bg-blue-500/20"
                      }`} />
                      <span className={`pointer-events-none absolute -bottom-16 -right-16 h-44 w-44 rounded-full blur-3xl ${
                        isLight ? "bg-cyan-200/60" : "bg-cyan-500/15"
                      }`} />

                      <div className="relative">
                        <div className={`mx-auto mb-4 inline-flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-[22px] border backdrop-blur-sm ${
                          isLight
                            ? "border-blue-200 bg-white/90 text-blue-700 shadow-[0_14px_30px_rgba(37,99,235,0.22)]"
                            : "border-slate-600 bg-slate-800/90 text-blue-300 shadow-[0_14px_30px_rgba(2,6,23,0.55)]"
                        }`}>
                          <span className={`absolute inset-0 rounded-[22px] ${isLight ? "bg-blue-100/35" : "bg-sky-500/10"} animate-pulse`} />
                          <ErrorIcon sx={{ fontSize: screenSize.isMobile ? 32 : 40, opacity: 0.95, position: "relative", zIndex: 1 }} />
                        </div>

                        <p className={`text-lg sm:text-xl font-semibold tracking-[0.01em] ${
                          isLight ? "text-slate-800" : "text-slate-100"
                        }`}>
                          No patients found
                        </p>

                        <div className="mt-4 flex items-center justify-center gap-2">
                          <span className={`h-1.5 w-16 rounded-full ${isLight ? "bg-blue-300/80" : "bg-sky-500/40"}`} />
                          <span className={`h-1.5 w-7 rounded-full ${isLight ? "bg-cyan-300/80" : "bg-cyan-400/40"}`} />
                          <span className={`h-1.5 w-16 rounded-full ${isLight ? "bg-blue-300/80" : "bg-sky-500/40"}`} />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 sm:space-y-3">
                      {patientCardsToRender.map((x) => {
                        const isExiting = Boolean(x.__isExiting);
                        const patientCardKey = x.__patientCardKey || getPatientItemKey(x);
                        const isIncomingNow = incomingPatientIds.includes(patientCardKey);
                        const isCritical = U(x.severity) === "CRITICAL";
                        const status = isExiting ? "PATIENT_ADMITTED" : getDisplayStatus(x);
                        const normalizedStatus = normalizePatientStatus(status);
                        const statusStep = getStatusFlowIndex(normalizedStatus);
                        const statusProgress = ((statusStep + 1) / STATUS_FLOW_STEPS.length) * 100;
                        const statusFlowGradient = isCritical
                          ? isLight
                            ? "linear-gradient(90deg, #fb7185 0%, #f43f5e 52%, #be123c 100%)"
                            : "linear-gradient(90deg, #fb7185 0%, #f43f5e 55%, #9f1239 100%)"
                          : isLight
                            ? "linear-gradient(90deg, #34d399 0%, #10b981 50%, #047857 100%)"
                            : "linear-gradient(90deg, #34d399 0%, #10b981 55%, #059669 100%)";
                        const statusFlowGlow = isCritical
                          ? isLight
                            ? "rgba(244, 63, 94, 0.42)"
                            : "rgba(244, 63, 94, 0.50)"
                          : isLight
                            ? "rgba(16, 185, 129, 0.38)"
                            : "rgba(16, 185, 129, 0.48)";
                        const patientName = x.patientName || x.name || "Unknown Patient";
                        const vehicleNumber = x.vehicleNumber || x.vehicle || "N/A";
                        const driverName = x.driverName || "N/A";
                        const eta = fmtEta(x.etaSec);
                        const hasStatusTransition = Boolean(statusTransitionById[patientCardKey]);

                        return (
                          <div
                            key={patientCardKey}
                            className={`group relative patient-card ${isIncomingNow ? "patient-card-incoming" : ""} ${hasStatusTransition ? "patient-card-status-updated" : ""} ${isExiting ? "patient-card-exiting pointer-events-none" : "cursor-pointer"} ${isCritical ? "patient-card-critical" : "patient-card-normal"} rounded-lg border p-3 sm:p-4 transition-all hover:shadow-md ${
                              isCritical
                                ? isLight
                                  ? "bg-gradient-to-r from-[#fff6f8] via-[#fff1f4] to-[#ffeaf0] border-[#f5c2cf] hover:border-[#e79aae]"
                                  : "bg-gradient-to-r from-[#431826] via-[#4a1a2b] to-[#552035] border-[#8a3d58] hover:border-[#b05577]"
                                : isLight
                                  ? "bg-gradient-to-r from-[#f4fdf8] via-[#effcf6] to-[#e7f8f1] border-[#bde5d1] hover:border-[#8fd0b2]"
                                  : "bg-gradient-to-r from-[#163b30] via-[#194438] to-[#1f4f41] border-[#2f7b63] hover:border-[#3e9b7c]"
                            }`}
                          >
                            {isIncomingNow && <span className="patient-arrival-halo" aria-hidden="true" />}
                            <div className="patient-card-shell flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
                              {/* Patient Info */}
                              <div className="patient-card-info flex-1 min-w-0">
                                <div className="patient-card-top flex flex-wrap items-center gap-1.5 sm:gap-2.5 mb-2">
                                  <span className={`status-chip px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold ${isCritical ? "status-chip-critical" : "status-chip-normal"} ${hasStatusTransition ? "status-chip-updated" : ""} ${
                                    normalizedStatus === "PATIENT_ADMITTED"
                                      ? "status-chip-admitted"
                                      : normalizedStatus === "REACHED_HOSPITAL"
                                        ? "status-chip-reached"
                                        : normalizedStatus === "ON_THE_WAY"
                                          ? "status-chip-way"
                                          : "status-chip-onboard"
                                  }`}>
                                    {prettyStatus(status)}
                                  </span>
                                  {isIncomingNow && (
                                    <span className={`patient-arrival-pill px-2.5 sm:px-3 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold ${
                                      isLight
                                        ? "bg-blue-600 text-white border-blue-500"
                                        : "bg-sky-500 text-slate-950 border-sky-400"
                                    }`}>
                                      <span className="arrival-live-dot" />
                                      New Arrival
                                    </span>
                                  )}
                                  {typeof x.distanceKm === "number" && (
                                    <span className={`patient-top-pill px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-medium ${
                                      isLight ? "bg-slate-100 text-slate-700" : "bg-slate-700/70 text-slate-100"
                                    }`}>
                                      <LocationOnIcon sx={{ fontSize: screenSize.isMobile ? 10 : 12, mr: 0.2 }} />
                                      {x.distanceKm.toFixed(1)} km
                                    </span>
                                  )}
                                  {eta && !screenSize.isMobile && (
                                    <span className={`patient-top-pill px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                                      isLight ? "bg-slate-100 text-slate-700" : "bg-slate-700/70 text-slate-100"
                                    }`}>
                                      <AccessTimeIcon sx={{ fontSize: 12, mr: 0.3 }} />
                                      ETA {eta}
                                    </span>
                                  )}
                                </div>
                                <div className="mb-2">
                                  <div className={`status-flow-track ${hasStatusTransition ? "status-flow-track-updated" : ""}`}>
                                    <span
                                      className="status-flow-fill"
                                      style={{
                                        width: `${statusProgress}%`,
                                        background: statusFlowGradient,
                                        boxShadow: `0 0 14px ${statusFlowGlow}`,
                                      }}
                                    />
                                  </div>
                                </div>

                                <h3 className={`patient-title text-base sm:text-lg font-semibold truncate ${
                                  isLight ? "text-slate-900" : "text-white"
                                }`}>
                                  {patientName}
                                </h3>

                                <div className="patient-meta-row flex flex-wrap items-center gap-2.5 sm:gap-4 mt-1.5 sm:mt-2">
                                  <div className="patient-meta-item flex items-center gap-0.5 sm:gap-1.5">
                                    <LocalShippingIcon sx={{ fontSize: screenSize.isMobile ? 10 : 12, color: isLight ? "#64748b" : "#94a3b8" }} />
                                    <span className={`patient-meta-value text-[11px] sm:text-xs ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                                      {screenSize.isMobile ? vehicleNumber.substring(0, 6) + (vehicleNumber.length > 6 ? '...' : '') : vehicleNumber}
                                    </span>
                                  </div>
                                  <div className="patient-meta-item flex items-center gap-0.5 sm:gap-1.5">
                                    <PersonIcon sx={{ fontSize: screenSize.isMobile ? 10 : 12, color: isLight ? "#64748b" : "#94a3b8" }} />
                                    <span className={`patient-meta-value text-[11px] sm:text-xs ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                                      {screenSize.isMobile ? driverName.substring(0, 6) + (driverName.length > 6 ? '...' : '') : driverName}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Actions - Responsive */}
                              <div className="patient-card-actions flex items-center gap-1.5 sm:gap-2.5 flex-wrap justify-end mt-1 sm:mt-0">
                                <button
                                  className={`btn-glow btn-glow-amber px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors ${
                                    isLight
                                      ? "bg-amber-200 text-slate-900 hover:bg-amber-300"
                                      : "bg-amber-300 text-slate-900 hover:bg-amber-400"
                                  }`}
                                  onClick={(e) => { e.stopPropagation(); setOpenItem(x); }}
                                >
                                  {screenSize.isMobile ? 'View' : 'View Details'}
                                </button>

                                {status === "ON_WAY" && viewMode !== "ADMITTED" && (
                                  <button
                                    className={`btn-glow btn-glow-rose px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors ${
                                      isLight
                                        ? "bg-rose-200 text-slate-900 hover:bg-rose-300"
                                        : "bg-rose-300 text-slate-900 hover:bg-rose-400"
                                    }`}
                                    onClick={(e) => { e.stopPropagation(); openMapNewTab(x?.lastGps?.lat, x?.lastGps?.lng); }}
                                  >
                                    {screenSize.isMobile ? 'Map' : 'Live Location'}
                                  </button>
                                )}

                                {viewMode === "ADMITTED" ? (
                                  <button
                                    className="hospital-primary-btn px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold bg-amber-500 text-white hover:bg-amber-600 transition-colors disabled:opacity-50"
                                    onClick={(e) => { e.stopPropagation(); askDischargeConfirmation(x); }}
                                    disabled={dischargeBusyId === x.patientId}
                                  >
                                    {dischargeBusyId === x.patientId ? "..." : screenSize.isMobile ? 'DC' : 'Discharge'}
                                  </button>
                                ) : viewMode === "DISCHARGED" ? (
                                  <span className="patient-action-chip px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold bg-emerald-100 text-emerald-700">
                                    <CheckCircleIcon sx={{ fontSize: screenSize.isMobile ? 12 : 14, mr: 0.2 }} />
                                    {screenSize.isMobile ? 'Done' : 'Done'}
                                  </span>
                                ) : viewMode === "ARRIVED" ? (
                                  <button
                                    className="btn-glow btn-glow-green px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold bg-green-500 text-white hover:bg-green-600 transition-colors"
                                    onClick={(e) => { e.stopPropagation(); onStartAdmission(x); }}
                                  >
                                    {screenSize.isMobile ? 'Admit' : 'Admit'}
                                  </button>
                                ) : null}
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
            className={`hospital-modal-surface w-full max-w-3xl rounded-xl border shadow-lg ${
              isLight ? "bg-white border-blue-200" : "bg-slate-900 border-slate-700"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex items-center justify-between border-b p-4 ${
              isLight ? "border-blue-200" : "border-slate-700"
            }`}>
              <h3 className={`text-lg font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>
                Edit Doctor
              </h3>
              <button
                type="button"
                onClick={() => setEditingDoctor(null)}
                className={`hospital-soft-btn px-3 py-1.5 rounded-lg text-xs font-medium ${
                  isLight ? "bg-blue-100 text-slate-700 hover:bg-blue-200" : "bg-slate-700 text-slate-200 hover:bg-slate-600"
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
                  className={`hospital-input w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-blue-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Doctor name"
                  value={doctorForm.name}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, name: e.target.value }))}
                />
                <input
                  className={`hospital-input w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-blue-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Mobile (10 digits)"
                  value={doctorForm.mobile}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, mobile: e.target.value }))}
                />
                <input
                  className={`hospital-input w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-blue-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Email"
                  value={doctorForm.email}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, email: e.target.value }))}
                />
                <input
                  className={`hospital-input w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-blue-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Department"
                  value={doctorForm.department}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, department: e.target.value }))}
                />  
                <input
                  className={`hospital-input w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-blue-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Specialization"
                  value={doctorForm.specialization}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, specialization: e.target.value }))}
                />
                <input
                  className={`hospital-input w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-blue-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Qualification"
                  value={doctorForm.qualification}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, qualification: e.target.value }))}
                />
                <input
                  className={`hospital-input w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-blue-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Experience (years)"
                  value={doctorForm.experience_years}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, experience_years: e.target.value }))}
                />
                <input
                  className={`hospital-input w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-blue-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  placeholder="Availability days"
                  value={doctorForm.availability_days}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, availability_days: e.target.value }))}
                />
                <input
                  type="time"
                  className={`hospital-input w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-blue-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  value={doctorForm.availability_from}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, availability_from: e.target.value }))}
                />
                <input
                  type="time"
                  className={`hospital-input w-full rounded-lg border px-3 py-2 text-sm ${
                    isLight ? "border-blue-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"
                  }`}
                  value={doctorForm.availability_to}
                  onChange={(e) => setDoctorForm((p) => ({ ...p, availability_to: e.target.value }))}
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDoctor(null)}
                  className={`hospital-soft-btn px-3 py-1.5 rounded-lg text-xs font-medium ${
                    isLight ? "bg-blue-100 text-slate-700 hover:bg-blue-200" : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveDoctorEdit}
                  disabled={doctorEditSaving}
                  className="hospital-primary-btn px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-60"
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
          className="fixed inset-0 z-[1000] flex items-center justify-center p-2 sm:p-4 bg-black/40"
          onClick={() => setOpenItem(null)}
        >
          <div
            className={`max-h-[90vh] w-full ${
              screenSize.isMobile ? 'max-w-full' : 'lg:w-[min(1200px,96vw)]'
            } overflow-y-auto rounded-lg sm:rounded-xl border shadow-lg ${
              openItemIsCritical
                ? isLight
                  ? "bg-gradient-to-br from-red-100 to-rose-100 border-red-200"
                  : "bg-gradient-to-br from-red-900 to-rose-900 border-red-700"
                : isLight
                  ? "bg-gradient-to-br from-green-100 to-emerald-100 border-green-200"
                  : "bg-gradient-to-br from-emerald-900 to-green-900 border-emerald-700"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={`sticky top-0 flex items-center justify-between gap-4 border-b p-3 sm:p-4 backdrop-blur-sm z-10 ${
              openItemIsCritical
                ? isLight
                  ? "bg-red-100 border-red-200"
                  : "bg-red-900 border-red-700"
                : isLight
                  ? "bg-green-100 border-green-200"
                  : "bg-emerald-900 border-emerald-700"
            }`}>
              <div>
                <h2 className="text-base sm:text-xl font-semibold text-black">
                  {screenSize.isMobile 
                    ? (openItem.patientName || openItem.name || "Patient").substring(0, 20) + ((openItem.patientName || openItem.name || "").length > 20 ? '...' : '')
                    : openItem.patientName || openItem.name || "Patient Details"}
                </h2>
                <div className="mt-1 sm:mt-2 flex flex-wrap items-center gap-1 sm:gap-2 text-xs sm:text-sm">
                  <span className={`px-1.5 sm:px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium text-[10px] sm:text-xs`}>
                    {prettyStatus(openItem.status)}
                  </span>
                  <span className={`px-1.5 sm:px-2 py-0.5 rounded-full font-medium text-[10px] sm:text-xs ${
                    U(openItem.severity) === "CRITICAL"
                      ? "bg-red-100 text-red-700"
                      : "bg-green-100 text-green-700"
                  }`}>
                    {U(openItem.severity)}
                  </span>
                </div>
              </div>
              <button
                className="hospital-soft-btn px-2 sm:px-4 py-1 sm:py-2 rounded-lg bg-slate-100 text-slate-700 font-medium text-xs sm:text-sm hover:bg-slate-200 transition-colors"
                onClick={() => setOpenItem(null)}
              >
                Close
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-3 sm:p-4 lg:p-6">
              {/* Info Grid - Responsive */}
              <div className={`grid ${
                screenSize.isMobile 
                  ? 'grid-cols-1' 
                  : screenSize.isTablet 
                    ? 'grid-cols-2' 
                    : 'sm:grid-cols-2 lg:grid-cols-4'
              } gap-2 sm:gap-3 lg:gap-4 mb-4 sm:mb-6`}>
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
                ].slice(0, screenSize.isMobile ? 4 : 8).map((item, idx) => (
                  <div key={idx} className={`rounded-lg border p-2 sm:p-3 ${
                    openItemIsCritical
                      ? isLight
                        ? "bg-red-50 border-red-200"
                        : "bg-red-900 border-red-700"
                      : isLight
                        ? "bg-green-50 border-green-200"
                        : "bg-emerald-900 border-emerald-700"
                  }`}>
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-black">
                        {React.cloneElement(item.icon, { sx: { fontSize: screenSize.isMobile ? 12 : 14 } })}
                      </span>
                      <span className="text-[10px] sm:text-xs font-medium text-black">
                        {item.label}
                      </span>
                    </div>
                    <p className={`text-xs sm:text-sm font-medium truncate ${
                      isLight ? "text-slate-900" : "text-white"
                    }`}>
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Map - Responsive */}
              <div className={`rounded-lg border overflow-hidden ${
                isLight ? "border-blue-200" : "border-slate-700"
              }`}>
                <div className={`p-2 sm:p-3 border-b flex items-center justify-between ${
                  isLight ? "border-blue-200 bg-blue-50" : "border-slate-700 bg-slate-800"
                }`}>
                  <h3 className="font-medium flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-black">
                    <LocationOnIcon sx={{ fontSize: screenSize.isMobile ? 14 : 16, color: "#3b82f6" }} />
                    {screenSize.isMobile ? 'Location' : 'Live Location'}
                  </h3>
                  {openItem?.lastGps?.lat && openItem?.lastGps?.lng && (
                    <button
                      onClick={() => openMapNewTab(openItem.lastGps.lat, openItem.lastGps.lng)}
                      className="text-xs sm:text-sm text-blue-600 hover:underline"
                    >
                      {screenSize.isMobile ? 'Maps' : 'Open in Maps'}
                    </button>
                  )}
                </div>
                {openItem?.lastGps?.lat && openItem?.lastGps?.lng ? (
                  <iframe
                    title="map"
                    className={`w-full ${screenSize.isMobile ? 'h-48' : 'h-64 lg:h-96'}`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    src={`https://www.google.com/maps?q=${openItem.lastGps.lat},${openItem.lastGps.lng}&z=15&output=embed`}
                  />
                ) : (
                  <div className={`flex items-center justify-center bg-slate-100 dark:bg-slate-800 ${
                    screenSize.isMobile ? 'h-32' : 'h-48 lg:h-64'
                  }`}>
                    <p className="text-xs sm:text-sm text-slate-400">Location not available</p>
                  </div>
                )}
              </div>

              {/* Vital Signs - Responsive */}
              {viewMode === "ADMITTED" && (
                <div className={`mt-3 sm:mt-4 rounded-lg border p-3 sm:p-4 ${
                  isLight ? "border-blue-200 bg-blue-50" : "border-slate-700 bg-slate-800"
                }`}>
                  <h3 className="font-medium mb-2 sm:mb-3 flex items-center gap-1 sm:gap-2 text-xs sm:text-sm text-black">
                    <MonitorHeartIcon sx={{ fontSize: screenSize.isMobile ? 14 : 16, color: "#3b82f6" }} />
                    Vital Signs
                  </h3>
                  <div className={`grid ${
                    screenSize.isMobile ? 'grid-cols-2' : 'grid-cols-3 lg:grid-cols-6'
                  } gap-2 sm:gap-3`}>
                    {vitalsData.map((vital, idx) => (
                      <div key={idx} className="text-center">
                        <div className={`p-1 sm:p-2 rounded-lg ${
                          isLight ? "bg-white" : "bg-slate-700"
                        }`}>
                          <div className="text-xs sm:text-sm font-semibold">{vital.value}</div>
                          <div className="text-[8px] sm:text-xs text-slate-500">{vital.unit}</div>
                        </div>
                        <div className="text-[8px] sm:text-xs mt-0.5 sm:mt-1 truncate">{vital.name}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Discharge Confirmation Modal - Responsive */}
      {dischargeConfirmItem && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/40"
          onClick={() => setDischargeConfirmItem(null)}
        >
          <div
            className={`hospital-modal-surface w-full max-w-sm rounded-xl border shadow-lg p-3 sm:p-4 ${
              isLight ? "bg-white border-blue-200" : "bg-slate-900 border-slate-700"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className={`text-sm sm:text-base font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>
              Confirm Discharge
            </h3>
            <p className={`mt-2 text-xs sm:text-sm ${isLight ? "text-slate-600" : "text-slate-300"}`}>
              Discharge {dischargeConfirmItem.patientName || dischargeConfirmItem.name || "this patient"}?
            </p>
            <div className="mt-3 sm:mt-4 flex items-center justify-end gap-2">
              <button
                className={`hospital-soft-btn px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isLight ? "bg-blue-100 text-slate-700 hover:bg-blue-200" : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                }`}
                onClick={() => setDischargeConfirmItem(null)}
              >
                Cancel
              </button>
              <button
                className="hospital-primary-btn px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs font-medium bg-amber-500 text-white hover:bg-amber-600 transition-colors"
                onClick={confirmDischarge}
              >
                Discharge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters Popup - Responsive */}
      {showFilters && (
        <div
          className="fixed inset-0 z-[1090] flex items-center justify-center p-2 sm:p-4 bg-black/35"
          onClick={() => setShowFilters(false)}
        >
          <div
            className={`hospital-modal-surface w-full max-w-md max-h-[88vh] overflow-y-auto rounded-xl sm:rounded-2xl border shadow-xl p-3 sm:p-4 ${
              isLight ? "bg-white border-blue-200" : "bg-slate-900 border-slate-700"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className={`text-base sm:text-lg font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>
                  Filter Patients
                </h3>
                <p className={`text-xs mt-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                  Pick chips and apply
                </p>
              </div>
              <button
                type="button"
                className={`hospital-soft-btn px-2 py-1 rounded-lg text-xs font-medium ${
                  isLight ? "bg-blue-100 text-slate-600 hover:bg-blue-200" : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                }`}
                onClick={() => setShowFilters(false)}
              >
                Close
              </button>
            </div>

            <div className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
              <div>
                <p className={`text-xs font-semibold mb-1 sm:mb-2 ${isLight ? "text-slate-700" : "text-slate-200"}`}>Severity</p>
                <div className="flex flex-wrap gap-1 sm:gap-2">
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
                <p className={`text-xs font-semibold mb-1 sm:mb-2 ${isLight ? "text-slate-700" : "text-slate-200"}`}>Status</p>
                <div className="flex flex-wrap gap-1 sm:gap-2">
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
                      {screenSize.isMobile && opt.label === "On Way" ? "Way" : opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className={`text-xs font-semibold mb-1 sm:mb-2 ${isLight ? "text-slate-700" : "text-slate-200"}`}>Sort</p>
                <div className="flex flex-wrap gap-1 sm:gap-2">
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

            <div className="mt-4 sm:mt-5 flex items-center justify-between gap-2">
              <button
                type="button"
                className={`px-2 sm:px-3 py-1.5 rounded-lg text-xs font-medium ${
                  isLight ? "bg-amber-100 text-amber-700 hover:bg-amber-200" : "bg-amber-900/40 text-amber-200 hover:bg-amber-900/60"
                }`}
                onClick={() =>
                  setDraftFilters({ severity: "ALL", status: "ALL", sort: "TIME" })
                }
              >
                Clear All
              </button>
              <div className="flex items-center gap-1 sm:gap-2">
                <button
                  type="button"
                  className={`hospital-soft-btn px-2 sm:px-3 py-1.5 rounded-lg text-xs font-medium ${
                    isLight ? "bg-blue-100 text-slate-700 hover:bg-blue-200" : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                  }`}
                  onClick={() => setShowFilters(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={`hospital-primary-btn px-2 sm:px-3 py-1.5 rounded-lg text-xs font-medium ${
                    isLight ? "bg-blue-500 text-white hover:bg-blue-600" : "bg-emerald-600 text-white hover:bg-emerald-700"
                  }`}
                  onClick={() => {
                    setAppliedFilters(draftFilters);
                    setShowFilters(false);
                  }}
                >
                  Apply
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

        .hospital-dashboard-root {
          isolation: isolate;
        }

        .hospital-dashboard-root.hospital-theme-light {
          background:
            radial-gradient(circle at 14% 10%, rgba(169, 210, 243, 0.52) 0%, rgba(169, 210, 243, 0) 34%),
            radial-gradient(circle at 86% 12%, rgba(142, 195, 236, 0.34) 0%, rgba(142, 195, 236, 0) 36%),
            linear-gradient(135deg, #eaf5ff 0%, #d8edff 50%, #c7e3ff 100%);
        }

        .hospital-dashboard-root.hospital-theme-light::before {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(255, 255, 255, 0.2) 0%,
            rgba(255, 255, 255, 0) 52%,
            rgba(64, 121, 168, 0.08) 100%
          );
          pointer-events: none;
          z-index: 0;
        }

        .hospital-dashboard-root.hospital-theme-light::after {
          content: "";
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(255, 255, 255, 0.09) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.09) 1px, transparent 1px);
          background-size: 44px 44px;
          opacity: 0.2;
          mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 0.55) 0%, transparent 74%);
          -webkit-mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 0.55) 0%, transparent 74%);
          pointer-events: none;
          z-index: 0;
        }

        .hospital-main-shell {
          isolation: isolate;
        }

        .hospital-theme-light .hospital-topbar {
          background: linear-gradient(170deg, rgba(244, 250, 255, 0.78) 0%, rgba(228, 241, 253, 0.62) 100%) !important;
          border-bottom-color: rgba(190, 214, 235, 0.82) !important;
          box-shadow: 0 8px 20px rgba(88, 126, 160, 0.08);
          backdrop-filter: blur(14px) saturate(130%);
        }

        .hospital-theme-light .hospital-surface-panel,
        .hospital-theme-light .hospital-surface-main,
        .hospital-theme-light .hospital-modal-surface,
        .hospital-theme-light .hospital-stat-card {
          background: linear-gradient(
            165deg,
            rgba(255, 255, 255, 0.82) 0%,
            rgba(235, 245, 253, 0.7) 48%,
            rgba(217, 232, 246, 0.62) 100%
          ) !important;
          border-color: rgba(196, 218, 238, 0.9) !important;
          box-shadow: 0 14px 30px rgba(58, 98, 132, 0.12);
          backdrop-filter: blur(12px) saturate(128%);
        }

        .hospital-theme-light .hospital-stat-card:hover,
        .hospital-theme-light .hospital-surface-panel:hover {
          border-color: rgba(168, 201, 229, 0.95) !important;
          box-shadow: 0 18px 34px rgba(58, 98, 132, 0.16);
        }

        .hospital-theme-light .hospital-input {
          border-color: rgba(189, 212, 234, 0.9) !important;
          background: linear-gradient(
            155deg,
            rgba(255, 255, 255, 0.82) 0%,
            rgba(232, 243, 252, 0.68) 100%
          ) !important;
        }

        .hospital-theme-light .hospital-input:focus {
          border-color: #2f83c8 !important;
          box-shadow: 0 0 0 3px rgba(61, 141, 206, 0.18);
        }

        .hospital-theme-light .hospital-soft-btn {
          background: linear-gradient(
            150deg,
            rgba(233, 244, 253, 0.92) 0%,
            rgba(212, 230, 246, 0.86) 100%
          ) !important;
          color: #2a5f8a !important;
          border: 1px solid rgba(183, 208, 229, 0.78);
          box-shadow: 0 6px 14px rgba(87, 129, 166, 0.12);
        }

        .hospital-theme-light .hospital-soft-btn:hover {
          background: linear-gradient(
            150deg,
            rgba(220, 237, 251, 0.96) 0%,
            rgba(197, 220, 240, 0.92) 100%
          ) !important;
          color: #1f527d !important;
        }

        .hospital-theme-light .hospital-primary-btn {
          background: linear-gradient(135deg, #066dcf 0%, #1f8ddc 54%, #38a6e7 100%) !important;
          color: #ffffff !important;
          box-shadow: 0 10px 22px rgba(53, 140, 211, 0.32);
        }

        .hospital-theme-light .hospital-primary-btn:hover {
          background: linear-gradient(135deg, #0772d5 0%, #2397e4 52%, #43b1ee 100%) !important;
          box-shadow: 0 14px 26px rgba(53, 140, 211, 0.38);
        }

        .btn-glow {
          --btn-top: #ffffff;
          --btn-bottom: #ffffff;
          --btn-glow: rgba(59, 130, 246, 0.35);
          --btn-fg: #0f172a;

          background: linear-gradient(180deg, var(--btn-top), var(--btn-bottom)) !important;
          color: var(--btn-fg) !important;

          position: relative;
          overflow: hidden;
          isolation: isolate;
          transform: translateZ(0);

          box-shadow:
            0 10px 20px rgba(15, 23, 42, 0.10),
            0 0 0 1px rgba(15, 23, 42, 0.06) inset;
          transition:
            transform 160ms ease,
            box-shadow 160ms ease,
            filter 160ms ease;
        }

        .btn-glow::before {
          content: "";
          position: absolute;
          inset: -2px;
          z-index: -1;
          filter: blur(10px);
          opacity: 0.9;
          background:
            radial-gradient(80% 120% at 10% 0%, rgba(255, 255, 255, 0.65), rgba(255, 255, 255, 0) 60%),
            radial-gradient(70% 90% at 90% 100%, var(--btn-glow), rgba(255, 255, 255, 0) 65%);
        }
            
        .btn-glow::after {
          content: "";
          position: absolute;
          top: -45%;
          left: -70%;
          width: 60%;
          height: 190%;
          pointer-events: none;
          mix-blend-mode: soft-light;
          background: linear-gradient(
            90deg,
            rgba(255, 255, 255, 0),
            rgba(255, 255, 255, 0.55),
            rgba(255, 255, 255, 0)
          );
          transform: rotate(20deg) translateX(-140%);
          transition: transform 420ms ease;
        }

        .btn-glow:hover {
          transform: translateY(-1px);
          filter: saturate(1.05);
          box-shadow:
            0 14px 28px rgba(15, 23, 42, 0.14),
            0 0 0 1px rgba(255, 255, 255, 0.22) inset,
            0 0 18px var(--btn-glow);
        }

        .btn-glow:hover::after {
          transform: rotate(20deg) translateX(240%);
        }

        .btn-glow:active {
          transform: translateY(0px) scale(0.99);
          box-shadow:
            0 10px 18px rgba(15, 23, 42, 0.14),
            0 0 12px var(--btn-glow);
        }

        .btn-glow:focus-visible {
          outline: none;
          box-shadow:
            0 0 0 3px rgba(59, 130, 246, 0.25),
            0 14px 28px rgba(15, 23, 42, 0.14),
            0 0 18px var(--btn-glow);
        }

        .btn-glow-amber {
          --btn-top: ${isLight ? "#fde68a" : "#fcd34d"};
          --btn-bottom: ${isLight ? "#fbbf24" : "#f59e0b"};
          --btn-glow: ${isLight ? "rgba(245, 158, 11, 0.35)" : "rgba(245, 158, 11, 0.50)"};
          --btn-fg: #0f172a;
        }

        .btn-glow-rose {
          --btn-top: ${isLight ? "#fecdd3" : "#fda4af"};
          --btn-bottom: ${isLight ? "#fb7185" : "#f43f5e"};
          --btn-glow: ${isLight ? "rgba(244, 63, 94, 0.30)" : "rgba(244, 63, 94, 0.45)"};
          --btn-fg: #0f172a;
        }

        .btn-glow-green {
          --btn-top: ${isLight ? "#4ade80" : "#22c55e"};
          --btn-bottom: ${isLight ? "#22c55e" : "#16a34a"};
          --btn-glow: ${isLight ? "rgba(34, 197, 94, 0.35)" : "rgba(34, 197, 94, 0.55)"};
          --btn-fg: #ffffff;
        }

        @media (prefers-reduced-motion: reduce) {
          .btn-glow,
          .btn-glow::after {
            transition: none;
          }
          .btn-glow:hover,
          .btn-glow:active {
            transform: none;
          }
        }

        @keyframes cardSheen {
          0% {
            transform: translateX(-140%) rotate(12deg);
          }
          100% {
            transform: translateX(240%) rotate(12deg);
          }
        }

        @keyframes patientIncomingIn {
          0% {
            opacity: 0;
            transform: translateY(14px) scale(0.975);
            filter: saturate(0.95);
          }
          55% {
            opacity: 1;
            transform: translateY(-2px) scale(1.01);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: saturate(1);
          }
        }

        @keyframes patientIncomingGlow {
          0% {
            box-shadow:
              0 0 0 0 rgba(37, 99, 235, 0.30),
              0 0 0 1px rgba(255, 255, 255, 0.10) inset;
          }
          45% {
            box-shadow:
              0 0 0 10px rgba(37, 99, 235, 0),
              0 18px 36px rgba(15, 23, 42, 0.14),
              0 0 26px var(--card-glow);
          }
          100% {
            box-shadow:
              0 10px 24px rgba(15, 23, 42, 0.10),
              0 0 18px var(--card-glow);
          }
        }

        @keyframes arrivalPillBlink {
          0% {
            transform: translateY(0);
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.34);
          }
          50% {
            transform: translateY(-1px);
            box-shadow: 0 0 0 6px rgba(59, 130, 246, 0);
          }
          100% {
            transform: translateY(0);
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
          }
        }

        @keyframes arrivalDotPulse {
          0% {
            transform: scale(0.92);
            opacity: 0.75;
          }
          100% {
            transform: scale(1.08);
            opacity: 1;
          }
        }

        @keyframes arrivalHaloSpin {
          0% {
            transform: rotate(0deg) scale(0.98);
          }
          100% {
            transform: rotate(360deg) scale(1.03);
          }
        }

        @keyframes patientCardExitRight {
          0% {
            opacity: 1;
            transform: translateX(0) scale(1);
            filter: saturate(1);
          }
          55% {
            opacity: 0.78;
            transform: translateX(34%) scale(0.99);
          }
          100% {
            opacity: 0;
            transform: translateX(115%) scale(0.96);
            filter: saturate(0.86);
          }
        }

        @keyframes statusCardPulse {
          0% {
            transform: translateY(0) scale(1);
            box-shadow:
              0 0 0 0 rgba(37, 99, 235, 0),
              0 8px 18px rgba(15, 23, 42, 0.08);
          }
          40% {
            transform: translateY(-2px) scale(1.01);
            box-shadow:
              0 0 0 8px rgba(37, 99, 235, 0.14),
              0 16px 30px rgba(15, 23, 42, 0.16);
          }
          100% {
            transform: translateY(0) scale(1);
            box-shadow:
              0 10px 22px rgba(15, 23, 42, 0.10),
              0 0 18px var(--card-glow);
          }
        }

        @keyframes statusChipPop {
          0% {
            transform: scale(0.92);
            filter: saturate(0.9);
          }
          50% {
            transform: scale(1.06);
            filter: saturate(1.08);
          }
          100% {
            transform: scale(1);
            filter: saturate(1);
          }
        }

        @keyframes statusTrackSweep {
          0% {
            transform: translateX(-120%);
            opacity: 0.15;
          }
          55% {
            opacity: 0.85;
          }
          100% {
            transform: translateX(130%);
            opacity: 0;
          }
        }

        .patient-card {
          overflow: hidden;
          isolation: isolate;
          transform: translateZ(0);
          transition:
            transform 160ms ease,
            box-shadow 220ms ease,
            filter 220ms ease;
        }

        .patient-card > * {
          position: relative;
          z-index: 1;
        }

        .patient-card-shell {
          align-items: stretch;
        }

        .patient-card-info {
          min-width: 0;
        }

        .patient-card-top {
          align-items: center;
        }

        .patient-top-pill {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          letter-spacing: 0.01em;
          border: 1px solid ${isLight ? "rgba(148, 163, 184, 0.34)" : "rgba(148, 163, 184, 0.28)"};
        }

        .patient-title {
          letter-spacing: 0.01em;
          line-height: 1.25;
          text-shadow: ${isLight ? "0 1px 0 rgba(255, 255, 255, 0.55)" : "0 1px 0 rgba(15, 23, 42, 0.65)"};
        }

        .patient-meta-row {
          font-variant-numeric: tabular-nums;
        }

        .patient-meta-item {
          padding: 2px 0;
        }

        .patient-meta-value {
          font-weight: 600;
          letter-spacing: 0.01em;
        }

        .patient-card-actions {
          align-self: center;
        }

        .patient-card-actions .btn-glow,
        .patient-action-chip {
          letter-spacing: 0.02em;
          min-height: 34px;
          min-width: 96px;
          justify-content: center;
          box-shadow: 0 7px 16px rgba(15, 23, 42, 0.16);
        }

        .patient-card::before {
          content: "";
          position: absolute;
          top: -55%;
          left: -80%;
          width: 62%;
          height: 220%;
          pointer-events: none;
          z-index: 0;
          opacity: 0;
          background: linear-gradient(
            90deg,
            rgba(255, 255, 255, 0),
            rgba(255, 255, 255, 0.55),
            rgba(255, 255, 255, 0)
          );
          transform: translateX(-140%) rotate(12deg);
          transition: opacity 180ms ease;
          mix-blend-mode: soft-light;
        }

        .patient-card::after {
          content: "";
          position: absolute;
          inset: -2px;
          pointer-events: none;
          z-index: 0;
          opacity: 0.9;
          background:
            radial-gradient(80% 120% at 10% 0%, rgba(255, 255, 255, 0.55), rgba(255, 255, 255, 0) 62%),
            radial-gradient(72% 98% at 92% 102%, var(--card-soft), rgba(255, 255, 255, 0) 68%),
            linear-gradient(90deg, rgba(255, 255, 255, 0), var(--card-edge), rgba(255, 255, 255, 0));
          filter: blur(11px);
        }

        .patient-arrival-halo {
          position: absolute;
          inset: -24px;
          z-index: 0;
          pointer-events: none;
          opacity: 0.55;
          background:
            radial-gradient(42% 48% at 20% 18%, rgba(56, 189, 248, 0.34), rgba(56, 189, 248, 0)),
            radial-gradient(46% 52% at 78% 84%, rgba(59, 130, 246, 0.30), rgba(59, 130, 246, 0));
          filter: blur(24px);
          animation: arrivalHaloSpin 5.6s linear infinite;
        }

        .patient-card-critical {
          --card-glow: ${isLight ? "rgba(225, 29, 72, 0.24)" : "rgba(244, 63, 94, 0.34)"};
          --card-soft: ${isLight ? "rgba(251, 113, 133, 0.26)" : "rgba(251, 113, 133, 0.20)"};
          --card-edge: ${isLight ? "rgba(244, 63, 94, 0.16)" : "rgba(251, 113, 133, 0.14)"};
        }

        .patient-card-normal {
          --card-glow: ${isLight ? "rgba(5, 150, 105, 0.22)" : "rgba(16, 185, 129, 0.34)"};
          --card-soft: ${isLight ? "rgba(16, 185, 129, 0.24)" : "rgba(16, 185, 129, 0.20)"};
          --card-edge: ${isLight ? "rgba(5, 150, 105, 0.14)" : "rgba(52, 211, 153, 0.14)"};
        }

        .patient-card-incoming {
          animation:
            patientIncomingIn 520ms cubic-bezier(0.22, 1, 0.36, 1),
            patientIncomingGlow 1700ms ease-out;
          will-change: transform, opacity, box-shadow, filter;
          border-color: ${isLight ? "rgba(59, 130, 246, 0.52)" : "rgba(56, 189, 248, 0.58)"};
          box-shadow:
            0 20px 36px rgba(15, 23, 42, 0.14),
            0 0 0 1px ${isLight ? "rgba(147, 197, 253, 0.62)" : "rgba(125, 211, 252, 0.55)"} inset,
            0 0 34px ${isLight ? "rgba(59, 130, 246, 0.26)" : "rgba(56, 189, 248, 0.34)"};
        }

        .patient-card-incoming::before {
          opacity: 0.88;
          animation: cardSheen 950ms ease both;
        }

        .patient-card-incoming .status-chip {
          box-shadow: 0 0 0 2px ${isLight ? "rgba(147, 197, 253, 0.36)" : "rgba(125, 211, 252, 0.30)"};
        }

        .patient-card-status-updated {
          animation: statusCardPulse 850ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .patient-card-exiting {
          animation: patientCardExitRight 720ms cubic-bezier(0.4, 0, 0.2, 1) forwards;
          will-change: transform, opacity, filter;
        }

        .patient-card-exiting::before {
          animation: none;
          opacity: 0;
        }

        .status-chip {
          border: 1px solid transparent;
          transition: transform 220ms ease, box-shadow 220ms ease;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          font-variant-numeric: tabular-nums;
        }

        .status-chip-critical {
          background: ${isLight
            ? "linear-gradient(110deg, #ffe5eb 0%, #ffd6df 100%)"
            : "linear-gradient(110deg, rgba(225, 29, 72, 0.42) 0%, rgba(159, 18, 57, 0.46) 100%)"};
          color: ${isLight ? "#9f1239" : "#ffe4ea"};
          border-color: ${isLight ? "rgba(244, 63, 94, 0.28)" : "rgba(251, 113, 133, 0.40)"};
        }

        .status-chip-normal {
          background: ${isLight
            ? "linear-gradient(110deg, #dcfce7 0%, #c7f5dd 100%)"
            : "linear-gradient(110deg, rgba(6, 95, 70, 0.55) 0%, rgba(4, 120, 87, 0.52) 100%)"};
          color: ${isLight ? "#065f46" : "#dcfce7"};
          border-color: ${isLight ? "rgba(16, 185, 129, 0.26)" : "rgba(52, 211, 153, 0.36)"};
        }

        .patient-arrival-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border-width: 1px;
          border-style: solid;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          animation: arrivalPillBlink 1.6s ease-in-out infinite;
        }

        .arrival-live-dot {
          display: inline-block;
          width: 7px;
          height: 7px;
          border-radius: 999px;
          background: currentColor;
          box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.32);
          animation: arrivalDotPulse 850ms ease-in-out infinite alternate;
        }

        .status-chip-updated {
          animation: statusChipPop 720ms cubic-bezier(0.22, 1, 0.36, 1);
          box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.24);
        }

        .status-chip-onboard {
          border-color: ${isLight ? "rgba(59, 130, 246, 0.36)" : "rgba(125, 211, 252, 0.45)"};
        }

        .status-chip-way {
          border-color: ${isLight ? "rgba(245, 158, 11, 0.45)" : "rgba(251, 191, 36, 0.50)"};
        }

        .status-chip-reached {
          border-color: ${isLight ? "rgba(16, 185, 129, 0.45)" : "rgba(52, 211, 153, 0.50)"};
        }

        .status-chip-admitted {
          border-color: ${isLight ? "rgba(79, 70, 229, 0.45)" : "rgba(129, 140, 248, 0.55)"};
        }

        .status-flow-track {
          position: relative;
          height: 6px;
          width: 100%;
          border-radius: 999px;
          overflow: hidden;
          background: ${isLight ? "rgba(148, 163, 184, 0.28)" : "rgba(71, 85, 105, 0.60)"};
          box-shadow: inset 0 0 0 1px ${isLight ? "rgba(148, 163, 184, 0.18)" : "rgba(148, 163, 184, 0.20)"};
        }

        .status-flow-fill {
          display: block;
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #38bdf8 0%, #3b82f6 45%, #14b8a6 100%);
          box-shadow: 0 0 12px rgba(56, 189, 248, 0.40);
          transition: width 560ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .status-flow-track-updated::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.82) 48%, rgba(255, 255, 255, 0) 100%);
          animation: statusTrackSweep 940ms ease;
          pointer-events: none;
        }

        .patient-card:hover {
          transform: translateY(-2px);
          filter: saturate(1.04);
          box-shadow:
            0 18px 40px rgba(15, 23, 42, 0.12),
            0 0 0 1px rgba(255, 255, 255, 0.22) inset,
            0 0 26px var(--card-glow);
        }

        .patient-card:hover::before {
          opacity: 0.9;
          animation: cardSheen 900ms ease both;
        }

        .patient-card:active {
          transform: translateY(-1px) scale(0.995);
          box-shadow:
            0 14px 28px rgba(15, 23, 42, 0.12),
            0 0 18px var(--card-glow);
        }

        .patient-card:focus-within {
          box-shadow:
            0 0 0 3px rgba(59, 130, 246, 0.22),
            0 18px 40px rgba(15, 23, 42, 0.12),
            0 0 26px var(--card-glow);
        }

        @media (prefers-reduced-motion: reduce) {
          .patient-card {
            transition: none;
          }
          .patient-card-incoming {
            animation: none;
          }
          .patient-arrival-halo,
          .patient-arrival-pill,
          .arrival-live-dot {
            animation: none;
          }
          .patient-card-exiting {
            animation: none;
            opacity: 0;
          }
          .patient-card-status-updated,
          .status-chip-updated,
          .status-flow-track-updated::after {
            animation: none;
          }
          .status-flow-fill,
          .status-chip {
            transition: none;
          }
          .patient-card:hover,
          .patient-card:active {
            transform: none;
          }
          .patient-card-incoming::before,
          .patient-card:hover::before {
            animation: none;
            opacity: 0;
          }
        }

        /* Custom scrollbar for better UX */
        .overflow-y-auto::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }

        .overflow-y-auto::-webkit-scrollbar-track {
          background: ${isLight ? '#f1f5f9' : '#1e293b'};
        }

        .overflow-y-auto::-webkit-scrollbar-thumb {
          background: ${isLight ? '#cbd5e1' : '#475569'};
          border-radius: 3px;
        }

        .overflow-y-auto::-webkit-scrollbar-thumb:hover {
          background: ${isLight ? '#94a3b8' : '#64748b'};
        }

        /* Responsive text adjustments */
        @media (max-width: 640px) {
          .patient-card-actions .btn-glow,
          .patient-action-chip {
            min-width: 82px;
            min-height: 32px;
            letter-spacing: 0.01em;
          }
          .text-xs {
            font-size: 0.7rem;
          }
          .text-sm {
            font-size: 0.8rem;
          }
        }
      `}</style>
    </div>
  );
}
