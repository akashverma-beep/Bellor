// SuperAdminDashboard.jsx - Fixed Version
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "../../utils/api";
import Sidebar from "../../components/common/Sidebar";
import DashboardHeader from "../../components/common/DashboardHeader";
import himg1 from "../../assets/images/himg1.jpg";

// Material UI Icons
import DashboardIcon from '@mui/icons-material/Dashboard';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningIcon from '@mui/icons-material/Warning';
import ErrorIcon from '@mui/icons-material/Error';
import InfoIcon from '@mui/icons-material/Info';
import RefreshIcon from '@mui/icons-material/Refresh';
import CloseIcon from '@mui/icons-material/Close';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import BedIcon from '@mui/icons-material/Bed';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import PersonIcon from '@mui/icons-material/Person';
import SpeedIcon from '@mui/icons-material/Speed';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';

// Charts (recharts)
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";

const LS_THEME = "bellor_theme";

// ---------- helpers ----------
function uid(prefix = "ID") {
  return `${prefix}-${Math.random().toString(16).slice(2, 6)}-${Date.now()
    .toString(16)
    .slice(-4)}`.toUpperCase();
}

function clampStr(v) {
  return String(v ?? "").trim();
}

function prettyDate(ts) {
  try {
    const d = new Date(ts);
    return d.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "—";
  }
}

function statusClass(v) {
  const s = String(v || "").toUpperCase();
  if (s === "ACTIVE" || s === "AVAILABLE" || s === "READY") return "ok";
  if (s === "BUSY" || s === "ON_TRIP" || s === "IN_SERVICE") return "warn";
  if (s === "INACTIVE" || s === "OFFLINE") return "muted";
  if (s === "CRITICAL" || s === "BLOCKED") return "danger";
  return "neutral";
}

function loadInitial() {
  return { hospitals: [], ambulances: [] };
}

// Custom Tooltip Component
const CustomTooltip = ({ active, payload, label, isLight }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className={`p-3 rounded-xl shadow-xl border ${
      isLight ? 'bg-white border-slate-200' : 'bg-slate-800 border-slate-700'
    }`}>
      <p className={`text-xs font-bold mb-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>{label}</p>
      {payload.map((entry, index) => (
        <div key={index} className="flex items-center gap-2 text-xs">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>{entry.name}:</span>
          <span className="font-bold">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

function OverviewCharts({ hospitalStats, ambulanceStats, onHospitalsClick, onAmbulancesClick, isLight }) {
  const [mode, setMode] = useState("ambulances");

  const capacityData = useMemo(() => {
    return [
      { name: "Hospitals", value: hospitalStats.total, color: "#3b82f6" },
      { name: "Beds Avail", value: hospitalStats.bedsAvail, color: "#22c55e" },
      { name: "ICU Avail", value: hospitalStats.icuAvail, color: "#a855f7" },
    ];
  }, [hospitalStats]);

  const capacityTrend = useMemo(() => {
    const baseBeds = Number(hospitalStats.bedsAvail || 0);
    const baseIcu = Number(hospitalStats.icuAvail || 0);
    const pts = [];
    const now = Date.now();
    for (let i = 6; i >= 0; i--) {
      const t = now - i * 60 * 60 * 1000;
      const wiggle = (Math.sin((now / 3600000) + i) + 1) * 0.08;
      pts.push({
        time: new Date(t).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        beds: Math.max(0, Math.round(baseBeds * (0.92 + wiggle))),
        icu: Math.max(0, Math.round(baseIcu * (0.92 + wiggle * 1.1))),
      });
    }
    return pts;
  }, [hospitalStats]);

  const ambulancePie = useMemo(() => {
    const available = Number(ambulanceStats.available || 0);
    const busy = Number(ambulanceStats.busy || 0);
    const inactive = Math.max(0, Number(ambulanceStats.total || 0) - Number(ambulanceStats.active || 0));
    const other = Math.max(0, Number(ambulanceStats.active || 0) - available - busy);

    const rows = [
      { name: "Available", value: available, color: "#22c55e" },
      { name: "Busy", value: busy, color: "#f59e0b" },
    ];
    if (other) rows.push({ name: "On Service", value: other, color: "#3b82f6" });
    if (inactive) rows.push({ name: "Inactive", value: inactive, color: "#94a3b8" });
    return rows;
  }, [ambulanceStats]);

  const activeTotal = useMemo(() => Number(ambulanceStats.active || 0), [ambulanceStats.active]);

  return (
    <div className="mb-8">
      {/* Mode Toggle */}
      <div className="flex items-center justify-between mb-4">
        <h2 className={`text-lg font-bold flex items-center gap-2 ${
          isLight ? 'text-slate-900' : 'text-white'
        }`}>
          <DashboardIcon sx={{ fontSize: 20, color: '#3b82f6' }} />
          Analytics Overview
        </h2>
        <div className={`flex gap-2 p-1 rounded-xl ${
          isLight ? 'bg-slate-100' : 'bg-slate-800'
        }`}>
          <button
            onClick={() => setMode("ambulances")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all duration-300 ${
              mode === "ambulances"
                ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                : isLight
                  ? 'text-slate-600 hover:bg-white'
                  : 'text-slate-400 hover:bg-slate-700'
            }`}
          >
            Ambulances
          </button>
          <button
            onClick={() => setMode("capacity")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all duration-300 ${
              mode === "capacity"
                ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                : isLight
                  ? 'text-slate-600 hover:bg-white'
                  : 'text-slate-400 hover:bg-slate-700'
            }`}
          >
            Capacity
          </button>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Capacity Chart */}
        <div className={`rounded-2xl border p-6 transition-all duration-300 hover:shadow-xl ${
          isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
        } ${mode === "capacity" ? 'block' : 'hidden lg:block'}`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>Hospital Capacity</h3>
              <p className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Beds & ICU availability
              </p>
            </div>
            <button
              onClick={onHospitalsClick}
              className="flex items-center gap-1 text-xs font-bold text-blue-500 hover:gap-2 transition-all"
            >
              View Hospitals
              <ArrowForwardIcon sx={{ fontSize: 14 }} />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Bar Chart */}
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={capacityData}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: isLight ? '#64748b' : '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 10, fill: isLight ? '#64748b' : '#94a3b8' }} />
                  <Tooltip content={<CustomTooltip isLight={isLight} />} />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                    {capacityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Area Chart */}
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={capacityTrend}>
                  <defs>
                    <linearGradient id="bedsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="icuGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" tick={{ fontSize: 8, fill: isLight ? '#64748b' : '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 8, fill: isLight ? '#64748b' : '#94a3b8' }} />
                  <Tooltip content={<CustomTooltip isLight={isLight} />} />
                  <Area type="monotone" dataKey="beds" stroke="#3b82f6" fill="url(#bedsGradient)" />
                  <Area type="monotone" dataKey="icu" stroke="#a855f7" fill="url(#icuGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Ambulance Chart */}
        <div className={`rounded-2xl border p-6 transition-all duration-300 hover:shadow-xl ${
          isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
        } ${mode === "ambulances" ? 'block' : 'hidden lg:block'}`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>Ambulance Status</h3>
              <p className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Availability & fleet status
              </p>
            </div>
            <button
              onClick={onAmbulancesClick}
              className="flex items-center gap-1 text-xs font-bold text-blue-500 hover:gap-2 transition-all"
            >
              View Ambulances
              <ArrowForwardIcon sx={{ fontSize: 14 }} />
            </button>
          </div>

          <div className="relative h-[250px]">
            {/* Center Stat */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center z-10">
              <div className="text-3xl font-bold text-blue-500">{activeTotal}</div>
              <div className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Active Now</div>
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ambulancePie}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={4}
                >
                  {ambulancePie.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip isLight={isLight} />} />
                <Legend 
                  verticalAlign="bottom" 
                  height={36}
                  formatter={(value) => <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ title, subtitle, actionLabel, onAction, icon: Icon, isLight }) {
  return (
    <div className="text-center py-12">
      {Icon ? (
        <Icon sx={{ fontSize: 48, color: '#94a3b8', mb: 2, opacity: 0.5 }} />
      ) : (
        <div className="text-5xl mb-2 opacity-50">📭</div>
      )}
      <h3 className={`text-lg font-bold mb-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>{title}</h3>
      <p className={`text-sm mb-4 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{subtitle}</p>
      {actionLabel && (
        <button
          onClick={onAction}
          className="px-6 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm font-bold hover:shadow-lg transition-all"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function Modal({ open, title, subtitle, children, onClose, isLight }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden ${
          isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700'
        }`}
        onClick={(e) => e.stopPropagation()}
        ref={ref}
      >
        <div className={`p-4 border-b flex items-center justify-between ${
          isLight ? 'border-slate-200' : 'border-slate-700'
        }`}>
          <div>
            <h3 className={`text-lg font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{title}</h3>
            {subtitle && <p className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition-all hover:scale-110 ${
              isLight ? 'hover:bg-slate-100' : 'hover:bg-slate-800'
            }`}
          >
            <CloseIcon sx={{ fontSize: 18, color: isLight ? '#64748b' : '#94a3b8' }} />
          </button>
        </div>
        <div className={`p-4 ${isLight ? 'bg-white' : 'bg-slate-900'}`}>
          {children}
        </div>
      </div>
    </div>
  );
}

function Drawer({ open, title, children, onClose, isLight }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className={`w-full max-w-md h-full overflow-y-auto border-l shadow-2xl animate-slideIn ${
          isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`sticky top-0 p-4 border-b flex items-center justify-between ${
          isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700'
        }`}>
          <h3 className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{title}</h3>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition-all hover:scale-110 ${
              isLight ? 'hover:bg-slate-100' : 'hover:bg-slate-800'
            }`}
          >
            <CloseIcon sx={{ fontSize: 18, color: isLight ? '#64748b' : '#94a3b8' }} />
          </button>
        </div>
        <div className={`p-4 ${isLight ? 'bg-white' : 'bg-slate-900'}`}>
          {children}
        </div>
      </div>
    </div>
  );
}

// ---------- main ----------
export default function SuperAdminDashboard() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem(LS_THEME);
    return saved === "dark" ? "dark" : "light";
  });

  const [editingEnabled] = useState(true);
  const [isPageLoaded, setIsPageLoaded] = useState(false);

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    setIsPageLoaded(true);
  }, []);

  const ist = useMemo(() => {
    const dateOptions = {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    };
    const timeOptions = {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    };
    return {
      date: now.toLocaleDateString("en-IN", dateOptions),
      time: now.toLocaleTimeString("en-IN", timeOptions),
    };
  }, [now]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }, []);
  useEffect(() => {
    localStorage.setItem(LS_THEME, theme);
    document.body.className = theme;
  }, [theme]);

  const [db, setDb] = useState(() => loadInitial());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setLoadError(null);
        const res = await api.get("/admin/dashboard");
        if (!active) return;
        setDb({
          hospitals: res?.data?.hospitals || [],
          ambulances: res?.data?.ambulances || [],
        });
      } catch (err) {
        if (!active) return;
        setLoadError(err?.response?.data?.message || "Failed to load dashboard data.");
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchDashboard();
    return () => {
      active = false;
    };
  }, []);

  const [tab, setTab] = useState("overview");
  const [q, setQ] = useState("");
  const [city, setCity] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [showFilters, setShowFilters] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState(false);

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

  const cities = useMemo(() => {
    const set = new Set(["ALL"]);
    db.hospitals.forEach((h) => set.add(h.city));
    db.ambulances.forEach((a) => set.add(a.city));
    return Array.from(set);
  }, [db]);

  const statusOptions = useMemo(
    () => ["ALL", "ACTIVE", "INACTIVE", "AVAILABLE", "BUSY", "IN_SERVICE", "OFFLINE"],
    []
  );

  const hospitalStats = useMemo(() => {
    const total = db.hospitals.length;
    const active = db.hospitals.filter((h) => h.status === "ACTIVE").length;
    const bedsAvail = db.hospitals.reduce((s, h) => s + (Number(h.beds_available) || 0), 0);
    const icuAvail = db.hospitals.reduce((s, h) => s + (Number(h.icu_available) || 0), 0);
    return { total, active, bedsAvail, icuAvail };
  }, [db]);

  const ambulanceStats = useMemo(() => {
    const total = db.ambulances.length;
    const available = db.ambulances.filter((a) => a.status === "AVAILABLE").length;
    const busy = db.ambulances.filter((a) => a.status === "BUSY").length;
    const active = db.ambulances.filter((a) => a.is_active).length;
    return { total, available, busy, active };
  }, [db]);

  const filteredHospitals = useMemo(() => {
    const query = q.trim().toLowerCase();
    return db.hospitals
      .filter((h) => (city === "ALL" ? true : h.city === city))
      .filter((h) => (status === "ALL" ? true : String(h.status).toUpperCase() === status))
      .filter((h) => {
        if (!query) return true;
        return (
          h.name?.toLowerCase().includes(query) ||
          String(h.phone || "").toLowerCase().includes(query) ||
          String(h.area || "").toLowerCase().includes(query)
        );
      })
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }, [db, q, city, status]);

  const filteredAmbulances = useMemo(() => {
    const query = q.trim().toLowerCase();
    return db.ambulances
      .filter((a) => (city === "ALL" ? true : a.city === city))
      .filter((a) => (status === "ALL" ? true : String(a.status).toUpperCase() === status))
      .filter((a) => {
        if (!query) return true;
        return (
          String(a.vehicle_number || "").toLowerCase().includes(query) ||
          String(a.driver || "").toLowerCase().includes(query) ||
          String(a.driver_phone || "").toLowerCase().includes(query)
        );
      })
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }, [db, q, city, status]);

  // ---- CRUD modal state ----
  const [modalOpen, setModalOpen] = useState(false);
  const [modalKind, setModalKind] = useState("hospital");
  const [editingId, setEditingId] = useState(null);

  const openCreate = (kind) => {
    setModalKind(kind);
    setEditingId(null);
    setModalOpen(true);
  };
  const openEdit = (kind, id) => {
    setModalKind(kind);
    setEditingId(id);
    setModalOpen(true);
  };

  // ---- detail drawer ----
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerKind, setDrawerKind] = useState("hospital");
  const [drawerId, setDrawerId] = useState(null);

  const openDrawer = (kind, id) => {
    setDrawerKind(kind);
    setDrawerId(id);
    setDrawerOpen(true);
  };
  const closeDrawer = () => setDrawerOpen(false);

  // ---- form state ----
  const initialForm = useMemo(() => {
    if (modalKind === "hospital") {
      const existing = db.hospitals.find((h) => h.id === editingId);
      return (
        existing || {
          id: uid("HOS"),
          name: "",
          type: "Private",
          city: "Pune",
          area: "",
          phone: "",
          status: "ACTIVE",
          beds_total: 0,
          beds_available: 0,
          icu_total: 0,
          icu_available: 0,
          doctors_on_duty: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }
      );
    }
    const existing = db.ambulances.find((a) => a.id === editingId);
    return (
      existing || {
        id: uid("AMB"),
        vehicle_number: "",
        type: "BLS",
        status: "AVAILABLE",
        driver: "",
        driver_phone: "",
        city: "Pune",
        hospital_id: null,
        last_seen: Date.now(),
        location: { lat: 0, lng: 0 },
        is_active: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
    );
  }, [modalKind, editingId, db]);

  const [form, setForm] = useState(initialForm);
  useEffect(() => setForm(initialForm), [initialForm]);

  const setF = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const onSave = () => {
    const nowTs = Date.now();
    if (modalKind === "hospital") {
      const payload = {
        ...form,
        name: clampStr(form.name),
        city: clampStr(form.city),
        area: clampStr(form.area),
        phone: clampStr(form.phone),
        updatedAt: nowTs,
      };
      if (!payload.name) return alert("Hospital name is required");
      setDb((prev) => {
        const exists = prev.hospitals.some((h) => h.id === payload.id);
        const hospitals = exists ? prev.hospitals.map((h) => (h.id === payload.id ? payload : h)) : [payload, ...prev.hospitals];
        return { ...prev, hospitals };
      });
    } else {
      const payload = {
        ...form,
        vehicle_number: clampStr(form.vehicle_number),
        driver: clampStr(form.driver),
        driver_phone: clampStr(form.driver_phone),
        city: clampStr(form.city),
        updatedAt: nowTs,
        last_seen: nowTs,
      };
      if (!payload.vehicle_number) return alert("Vehicle number is required");
      setDb((prev) => {
        const exists = prev.ambulances.some((a) => a.id === payload.id);
        const ambulances = exists ? prev.ambulances.map((a) => (a.id === payload.id ? payload : a)) : [payload, ...prev.ambulances];
        return { ...prev, ambulances };
      });
    }
    setModalOpen(false);
  };

  const onDelete = (kind, id) => {
    const ok = window.confirm("Delete this item?");
    if (!ok) return;
    setDb((prev) => {
      if (kind === "hospital") return { ...prev, hospitals: prev.hospitals.filter((h) => h.id !== id) };
      return { ...prev, ambulances: prev.ambulances.filter((a) => a.id !== id) };
    });
    if (drawerOpen && drawerId === id) closeDrawer();
  };

  const onToggleActiveAmbulance = (id) => {
    setDb((prev) => ({
      ...prev,
      ambulances: prev.ambulances.map((a) => (a.id === id ? { ...a, is_active: !a.is_active, updatedAt: Date.now() } : a)),
    }));
  };

  const openLiveLocation = (amb) => {
    const lat = amb?.location?.lat;
    const lng = amb?.location?.lng;
    if (typeof lat !== "number" || typeof lng !== "number") {
      alert("Live location not available for this ambulance.");
      return;
    }
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, "_blank");
  };

  const onToggleHospitalStatus = (id) => {
    setDb((prev) => ({
      ...prev,
      hospitals: prev.hospitals.map((h) =>
        h.id === id ? { ...h, status: h.status === "ACTIVE" ? "INACTIVE" : "ACTIVE", updatedAt: Date.now() } : h
      ),
    }));
  };

  const drawerItem = useMemo(() => {
    if (!drawerOpen) return null;
    if (drawerKind === "hospital") return db.hospitals.find((h) => h.id === drawerId) || null;
    return db.ambulances.find((a) => a.id === drawerId) || null;
  }, [drawerOpen, drawerKind, drawerId, db]);

  const refreshData = () => {
    setLoading(true);
    // Re-fetch data
    api.get("/admin/dashboard").then(res => {
      setDb({
        hospitals: res?.data?.hospitals || [],
        ambulances: res?.data?.ambulances || [],
      });
      setLoading(false);
    }).catch(err => {
      setLoadError(err?.response?.data?.message || "Failed to refresh");
      setLoading(false);
    });
  };

  const isLight = theme === "light";
  const effectiveSidebarCollapsed = isCompactViewport ? true : isSidebarCollapsed;

  const sidebarSections = useMemo(
    () => [
      {
        title: "Overview",
        items: [
          { id: "overview", label: "Overview" },
          { id: "hospitals", label: "Hospitals" },
          { id: "ambulances", label: "Ambulances" },
        ],
      },
      {
        title: "Quick Actions",
        items: [
          { id: "toggle-theme", label: theme === "light" ? "Dark Mode" : "Light Mode" },
          { id: "logout", label: "Logout" },
        ],
      },
    ],
    [theme]
  );

  const onSidebarSelect = useCallback(
    (id) => {
      if (id === "toggle-theme") {
        toggleTheme();
        return;
      }
      if (id === "logout") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
        return;
      }
      if (id === "overview" || id === "hospitals" || id === "ambulances") {
        setTab(id);
      }
      if (!isCompactViewport) setIsMobileMenuOpen(false);
    },
    [isCompactViewport, toggleTheme]
  );

  return (
    <div className={`relative min-h-screen ${isLight ? "bg-slate-50" : "bg-slate-950"}`}>
      <div className="relative z-10 flex h-screen overflow-hidden">
        <div
          className={`
            fixed lg:relative inset-y-0 left-0 z-30 transform transition-transform duration-300 ease-in-out
            ${
              isCompactViewport
                ? (isMobileMenuOpen ? "translate-x-0" : "-translate-x-full")
                : (isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0")
            }
          `}
        >
          <Sidebar
            title="Super Admin"
            subtitle="System Control"
            logoSrc={himg1}
            isLight={isLight}
            sections={sidebarSections}
            activeItem={tab}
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

        {!isCompactViewport && isMobileMenuOpen && (
          <div
            className="fixed inset-0 bg-black/20 z-20 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}

        <div className={`flex-1 flex flex-col min-w-0 overflow-hidden ${isCompactViewport && isMobileMenuOpen ? "pl-[70px]" : ""}`}>
          <div className={`sticky top-0 z-20 ${
            isLight ? "bg-slate-50/90" : "bg-slate-950/90"
          } backdrop-blur-sm border-b ${isLight ? "border-slate-200" : "border-slate-800"}`}>
            <DashboardHeader
              isLight={isLight}
              onMenuClick={() => setIsMobileMenuOpen((prev) => !prev)}
              isMobileMenuOpen={isMobileMenuOpen}
              compactMode={isCompactViewport}
              brandTitle="Bellor Superadmin"
            />
          </div>

          <div className={`flex-1 overflow-y-auto p-4 lg:p-6 transition-opacity duration-700 ${
            isPageLoaded ? "opacity-100" : "opacity-0"
          }`}>
            <div className="mx-auto max-w-[1600px]">
          {/* Search & Filters */}
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[300px] relative">
              <input
                className={`w-full rounded-xl border px-4 py-3 pl-10 text-sm outline-none transition-all focus:ring-2 ${
                  isLight 
                    ? 'bg-white/90 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20' 
                    : 'bg-slate-800/90 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white'
                }`}
                placeholder="Search hospitals, ambulances, drivers..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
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

            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-4 py-3 rounded-xl border text-sm font-bold transition-all duration-300 flex items-center gap-2 ${
                isLight 
                  ? 'bg-white/90 border-slate-200 text-slate-700 hover:bg-white' 
                  : 'bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <FilterListIcon sx={{ fontSize: 18 }} />
              Filters
            </button>
          </div>

          {/* Filter Panel */}
          {showFilters && (
            <div className={`mb-6 p-4 rounded-xl border ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
            }`}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>City</label>
                  <select
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${
                      isLight 
                        ? 'bg-white border-slate-200' 
                        : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  >
                    {cities.map((c) => (
                      <option value={c} key={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Status</label>
                  <select
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${
                      isLight 
                        ? 'bg-white border-slate-200' 
                        : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    {statusOptions.map((s) => (
                      <option value={s} key={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Loading/Error Banner */}
          {(loading || loadError) && (
            <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${
              loadError 
                ? 'bg-red-500/10 border border-red-500/30 text-red-500'
                : isLight ? 'bg-blue-50 border border-blue-200' : 'bg-blue-900/20 border border-blue-800'
            }`}>
              {loadError ? (
                <>
                  <ErrorIcon sx={{ fontSize: 20 }} />
                  <span className="text-sm font-bold">{loadError}</span>
                </>
              ) : (
                <>
                  <RefreshIcon sx={{ fontSize: 20, className: 'animate-spin' }} />
                  <span className="text-sm font-bold">Loading dashboard data...</span>
                </>
              )}
            </div>
          )}

          {/* Tabs */}
          <div className="mb-6 flex items-center justify-between">
            <div className={`flex gap-2 p-1 rounded-xl ${
              isLight ? 'bg-slate-100' : 'bg-slate-800'
            }`}>
              <button
                onClick={() => setTab("overview")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all duration-300 flex items-center gap-2 ${
                  tab === "overview"
                    ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                    : isLight
                      ? 'text-slate-600 hover:bg-white'
                      : 'text-slate-400 hover:bg-slate-700'
                }`}
              >
                <DashboardIcon sx={{ fontSize: 16 }} />
                Overview
              </button>
              <button
                onClick={() => setTab("hospitals")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all duration-300 flex items-center gap-2 ${
                  tab === "hospitals"
                    ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                    : isLight
                      ? 'text-slate-600 hover:bg-white'
                      : 'text-slate-400 hover:bg-slate-700'
                }`}
              >
                <LocalHospitalIcon sx={{ fontSize: 16 }} />
                Hospitals ({db.hospitals.length})
              </button>
              <button
                onClick={() => setTab("ambulances")}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all duration-300 flex items-center gap-2 ${
                  tab === "ambulances"
                    ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                    : isLight
                      ? 'text-slate-600 hover:bg-white'
                      : 'text-slate-400 hover:bg-slate-700'
                }`}
              >
                <LocalShippingIcon sx={{ fontSize: 16 }} />
                Ambulances ({db.ambulances.length})
              </button>
            </div>

            {tab !== "overview" && editingEnabled && (
              <button
                onClick={() => openCreate(tab === "hospitals" ? "hospital" : "ambulance")}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm font-bold hover:shadow-lg transition-all"
              >
                <AddIcon sx={{ fontSize: 18 }} />
                Add {tab === "hospitals" ? "Hospital" : "Ambulance"}
              </button>
            )}
          </div>

          {/* Content */}
          {tab === "overview" && (
            <>
              {/* Stats Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className={`relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
                }`}>
                  <div className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 rounded-full bg-blue-500/10" />
                  <div className="relative">
                    <div className="flex items-center justify-between mb-4">
                      <span className={`text-sm font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                        Total Hospitals
                      </span>
                      <LocalHospitalIcon sx={{ fontSize: 24, color: '#3b82f6' }} />
                    </div>
                    <div className="text-3xl font-bold text-blue-500">{hospitalStats.total}</div>
                    <div className={`mt-2 text-xs ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                      {hospitalStats.active} active
                    </div>
                  </div>
                </div>

                <div className={`relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
                }`}>
                  <div className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 rounded-full bg-emerald-500/10" />
                  <div className="relative">
                    <div className="flex items-center justify-between mb-4">
                      <span className={`text-sm font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                        Available Beds
                      </span>
                      <BedIcon sx={{ fontSize: 24, color: '#22c55e' }} />
                    </div>
                    <div className="text-3xl font-bold text-emerald-500">{hospitalStats.bedsAvail}</div>
                    <div className={`mt-2 text-xs ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                      Across all hospitals
                    </div>
                  </div>
                </div>

                <div className={`relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
                }`}>
                  <div className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 rounded-full bg-purple-500/10" />
                  <div className="relative">
                    <div className="flex items-center justify-between mb-4">
                      <span className={`text-sm font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                        ICU Available
                      </span>
                      <MedicalServicesIcon sx={{ fontSize: 24, color: '#a855f7' }} />
                    </div>
                    <div className="text-3xl font-bold text-purple-500">{hospitalStats.icuAvail}</div>
                    <div className={`mt-2 text-xs ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                      Critical care units
                    </div>
                  </div>
                </div>

                <div className={`relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
                }`}>
                  <div className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 rounded-full bg-orange-500/10" />
                  <div className="relative">
                    <div className="flex items-center justify-between mb-4">
                      <span className={`text-sm font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                        Total Ambulances
                      </span>
                      <LocalShippingIcon sx={{ fontSize: 24, color: '#f97316' }} />
                    </div>
                    <div className="text-3xl font-bold text-orange-500">{ambulanceStats.total}</div>
                    <div className={`mt-2 text-xs ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                      {ambulanceStats.available} available
                    </div>
                  </div>
                </div>
              </div>

              {/* Charts */}
              <OverviewCharts
                hospitalStats={hospitalStats}
                ambulanceStats={ambulanceStats}
                onHospitalsClick={() => setTab("hospitals")}
                onAmbulancesClick={() => setTab("ambulances")}
                isLight={isLight}
              />

              {/* Recent Updates */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Hospitals */}
                <div className={`rounded-2xl border overflow-hidden ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
                }`}>
                  <div className={`p-4 border-b flex items-center justify-between ${
                    isLight ? 'border-slate-200' : 'border-slate-700'
                  }`}>
                    <div>
                      <h3 className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>Recent Hospital Updates</h3>
                      <p className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        Latest status and capacity changes
                      </p>
                    </div>
                    <button
                      onClick={() => setTab("hospitals")}
                      className="text-xs font-bold text-blue-500 hover:underline"
                    >
                      View All →
                    </button>
                  </div>

                  <div className="divide-y max-h-[400px] overflow-y-auto scrollbar-thin">
                    {db.hospitals
                      .slice()
                      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
                      .slice(0, 5)
                      .map((h) => (
                        <button
                          key={h.id}
                          onClick={() => openDrawer("hospital", h.id)}
                          className="w-full p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className={`font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>{h.name}</div>
                              <div className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                {h.city} • {h.area}
                              </div>
                              <div className="flex items-center gap-2 mt-2">
                                <span className="text-xs px-2 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                                  Beds: {h.beds_available}/{h.beds_total}
                                </span>
                                <span className="text-xs px-2 py-1 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                                  ICU: {h.icu_available}/{h.icu_total}
                                </span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className={`inline-block px-2 py-1 rounded-full text-xs font-bold text-black ${
                                h.status === "ACTIVE" 
                                  ? 'bg-emerald-100 dark:bg-emerald-900/30'
                                  : 'bg-slate-100 dark:bg-slate-800'
                              }`}>
                                {h.status}
                              </span>
                              <div className={`text-xs mt-2 ${isLight ? 'text-slate-400' : 'text-slate-500'}`}>
                                {prettyDate(h.updatedAt)}
                              </div>
                            </div>
                          </div>
                        </button>
                      ))}
                  </div>
                </div>

                {/* Recent Ambulances */}
                <div className={`rounded-2xl border overflow-hidden ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
                }`}>
                  <div className={`p-4 border-b flex items-center justify-between ${
                    isLight ? 'border-slate-200' : 'border-slate-700'
                  }`}>
                    <div>
                      <h3 className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>Recent Ambulance Updates</h3>
                      <p className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        Latest status and location updates
                      </p>
                    </div>
                    <button
                      onClick={() => setTab("ambulances")}
                      className="text-xs font-bold text-blue-500 hover:underline"
                    >
                      View All →
                    </button>
                  </div>

                  <div className="divide-y max-h-[400px] overflow-y-auto scrollbar-thin">
                    {db.ambulances
                      .slice()
                      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
                      .slice(0, 5)
                      .map((a) => (
                        <button
                          key={a.id}
                          onClick={() => openDrawer("ambulance", a.id)}
                          className="w-full p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className={`font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>{a.vehicle_number}</div>
                              <div className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                Driver: {a.driver} • {a.city}
                              </div>
                              <div className="flex items-center gap-2 mt-2">
                                <span className={`text-xs px-2 py-1 rounded-full ${
                                  a.is_active 
                                    ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                }`}>
                                  {a.is_active ? 'Active' : 'Inactive'}
                                </span>
                                <span className="text-xs px-2 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                                  {a.type}
                                </span>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide border text-black ${
                                a.status === "AVAILABLE" 
                                  ? 'bg-emerald-100 border-emerald-300 dark:bg-emerald-500/20 dark:border-emerald-500/40'
                                  : a.status === "BUSY"
                                  ? 'bg-amber-100 border-amber-300 dark:bg-amber-500/20 dark:border-amber-500/40'
                                  : a.status === "IN_SERVICE"
                                  ? 'bg-blue-100 border-blue-300 dark:bg-blue-500/20 dark:border-blue-500/40'
                                  : 'bg-slate-100 border-slate-300 dark:bg-slate-800 dark:border-slate-600'
                              }`}>
                                {String(a.status || "UNKNOWN").replaceAll("_", " ")}
                              </span>
                              <div className={`text-xs mt-2 ${isLight ? 'text-slate-400' : 'text-slate-500'}`}>
                                {prettyDate(a.updatedAt)}
                              </div>
                            </div>
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Hospitals Table */}
          {tab === "hospitals" && (
            <div className={`rounded-2xl border overflow-hidden ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
            }`}>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={`border-b ${isLight ? 'border-slate-200' : 'border-slate-700'}`}>
                    <tr>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Hospital</th>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Location</th>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Status</th>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Beds</th>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>ICU</th>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Doctors</th>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Updated</th>
                      <th className={`p-4 text-right text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredHospitals.map((h) => (
                      <tr key={h.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                        <td className="p-4">
                          <button
                            onClick={() => openDrawer("hospital", h.id)}
                            className={`font-bold text-left hover:text-blue-500 transition-colors ${
                              isLight ? 'text-slate-900' : 'text-white'
                            }`}
                          >
                            {h.name}
                          </button>
                          <div className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                            {h.phone}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className={`text-sm ${isLight ? 'text-slate-900' : 'text-white'}`}>{h.city}</div>
                          <div className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{h.area}</div>
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide border text-black ${
                            h.status === "ACTIVE" 
                              ? 'bg-emerald-100 border-emerald-300 dark:bg-emerald-500/20 dark:border-emerald-500/40'
                              : 'bg-slate-100 border-slate-300 dark:bg-slate-800 dark:border-slate-600'
                          }`}>
                            {h.status}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{h.beds_available}</span>
                          <span className={`text-xs ${isLight ? 'text-slate-400' : 'text-slate-500'}`}> / {h.beds_total}</span>
                        </td>
                        <td className="p-4">
                          <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{h.icu_available}</span>
                          <span className={`text-xs ${isLight ? 'text-slate-400' : 'text-slate-500'}`}> / {h.icu_total}</span>
                        </td>
                        <td className={`p-4 ${isLight ? 'text-slate-900' : 'text-white'}`}>{h.doctors_on_duty}</td>
                        <td className="p-4">
                          <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                            {prettyDate(h.updatedAt)}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openDrawer("hospital", h.id)}
                              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                              title="View Details"
                            >
                              <VisibilityIcon sx={{ fontSize: 16, color: '#3b82f6' }} />
                            </button>
                            {editingEnabled && (
                              <>
                                <button
                                  onClick={() => openEdit("hospital", h.id)}
                                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                  title="Edit"
                                >
                                  <EditIcon sx={{ fontSize: 16, color: '#f97316' }} />
                                </button>
                                <button
                                  onClick={() => onDelete("hospital", h.id)}
                                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                  title="Delete"
                                >
                                  <DeleteIcon sx={{ fontSize: 16, color: '#ef4444' }} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredHospitals.length === 0 && (
                <EmptyState
                  title="No hospitals found"
                  subtitle="Try adjusting your search or filters"
                  onAction={() => editingEnabled && openCreate("hospital")}
                  actionLabel={editingEnabled ? "Add Hospital" : null}
                  icon={LocalHospitalIcon}
                  isLight={isLight}
                />
              )}
            </div>
          )}

          {/* Ambulances Table */}
          {tab === "ambulances" && (
            <div className={`rounded-2xl border overflow-hidden ${
              isLight ? 'bg-white/90 border-slate-200' : 'bg-slate-800/90 border-slate-700'
            }`}>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={`border-b ${isLight ? 'border-slate-200' : 'border-slate-700'}`}>
                    <tr>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Vehicle</th>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Driver</th>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Location</th>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Status</th>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Type</th>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Active</th>
                      <th className={`p-4 text-left text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Last Seen</th>
                      <th className={`p-4 text-right text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredAmbulances.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                        <td className="p-4">
                          <button
                            onClick={() => openDrawer("ambulance", a.id)}
                            className={`font-bold text-left hover:text-blue-500 transition-colors ${
                              isLight ? 'text-slate-900' : 'text-white'
                            }`}
                          >
                            {a.vehicle_number}
                          </button>
                        </td>
                        <td className="p-4">
                          <div className={`text-sm ${isLight ? 'text-slate-900' : 'text-white'}`}>{a.driver}</div>
                          <div className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{a.driver_phone}</div>
                        </td>
                        <td className={`p-4 ${isLight ? 'text-slate-900' : 'text-white'}`}>{a.city}</td>
                        <td className="p-4">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide border text-black ${
                            a.status === "AVAILABLE" 
                              ? 'bg-emerald-100 border-emerald-300 dark:bg-emerald-500/20 dark:border-emerald-500/40'
                              : a.status === "BUSY"
                              ? 'bg-amber-100 border-amber-300 dark:bg-amber-500/20 dark:border-amber-500/40'
                              : a.status === "IN_SERVICE"
                              ? 'bg-blue-100 border-blue-300 dark:bg-blue-500/20 dark:border-blue-500/40'
                              : 'bg-slate-100 border-slate-300 dark:bg-slate-800 dark:border-slate-600'
                          }`}>
                            {String(a.status || "UNKNOWN").replaceAll("_", " ")}
                          </span>
                        </td>
                        <td className={`p-4 ${isLight ? 'text-slate-900' : 'text-white'}`}>{a.type}</td>
                        <td className="p-4">
                          <span className={`inline-block w-2 h-2 rounded-full ${
                            a.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                          }`} />
                        </td>
                        <td className="p-4">
                          <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                            {prettyDate(a.last_seen)}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openLiveLocation(a)}
                              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                              title="Live Location"
                            >
                              <LocationOnIcon sx={{ fontSize: 16, color: '#ef4444' }} />
                            </button>
                            <button
                              onClick={() => openDrawer("ambulance", a.id)}
                              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                              title="View Details"
                            >
                              <VisibilityIcon sx={{ fontSize: 16, color: '#3b82f6' }} />
                            </button>
                            {editingEnabled && (
                              <>
                                <button
                                  onClick={() => openEdit("ambulance", a.id)}
                                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                  title="Edit"
                                >
                                  <EditIcon sx={{ fontSize: 16, color: '#f97316' }} />
                                </button>
                                <button
                                  onClick={() => onDelete("ambulance", a.id)}
                                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                  title="Delete"
                                >
                                  <DeleteIcon sx={{ fontSize: 16, color: '#ef4444' }} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredAmbulances.length === 0 && (
                <EmptyState
                  title="No ambulances found"
                  subtitle="Try adjusting your search or filters"
                  onAction={() => editingEnabled && openCreate("ambulance")}
                  actionLabel={editingEnabled ? "Add Ambulance" : null}
                  icon={LocalShippingIcon}
                  isLight={isLight}
                />
              )}
            </div>
          )}
        </div>
      </div>
      </div>
      </div>

      {/* Modals */}
      {editingEnabled && (
        <Modal
          open={modalOpen}
          title={editingId ? `Edit ${modalKind === "hospital" ? "Hospital" : "Ambulance"}` : `Add ${modalKind === "hospital" ? "Hospital" : "Ambulance"}`}
          subtitle="Fill in the details below"
          onClose={() => setModalOpen(false)}
          isLight={isLight}
        >
          {modalKind === "hospital" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Hospital Name *</label>
                  <input
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.name}
                    onChange={(e) => setF("name", e.target.value)}
                    placeholder="City General Hospital"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Type</label>
                  <select
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.type}
                    onChange={(e) => setF("type", e.target.value)}
                  >
                    <option>Private</option>
                    <option>Government</option>
                    <option>Clinic</option>
                    <option>NGO</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>City</label>
                  <input
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.city}
                    onChange={(e) => setF("city", e.target.value)}
                    placeholder="Pune"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Area</label>
                  <input
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.area}
                    onChange={(e) => setF("area", e.target.value)}
                    placeholder="Shivaji Nagar"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Phone</label>
                  <input
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.phone}
                    onChange={(e) => setF("phone", e.target.value)}
                    placeholder="+91..."
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Status</label>
                  <select
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.status}
                    onChange={(e) => setF("status", e.target.value)}
                  >
                    <option>ACTIVE</option>
                    <option>INACTIVE</option>
                    <option>BLOCKED</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Beds Total</label>
                  <input
                    type="number"
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.beds_total}
                    onChange={(e) => setF("beds_total", Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Beds Avail</label>
                  <input
                    type="number"
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.beds_available}
                    onChange={(e) => setF("beds_available", Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>ICU Total</label>
                  <input
                    type="number"
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.icu_total}
                    onChange={(e) => setF("icu_total", Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>ICU Avail</label>
                  <input
                    type="number"
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.icu_available}
                    onChange={(e) => setF("icu_available", Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setModalOpen(false)}
                  className={`px-4 py-2 rounded-xl text-sm font-bold ${
                    isLight ? 'bg-slate-100 text-slate-700' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={onSave}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm font-bold hover:shadow-lg"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Vehicle Number *</label>
                  <input
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.vehicle_number}
                    onChange={(e) => setF("vehicle_number", e.target.value)}
                    placeholder="MH-12-AB-1234"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Type</label>
                  <select
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.type}
                    onChange={(e) => setF("type", e.target.value)}
                  >
                    <option>BLS</option>
                    <option>ALS</option>
                    <option>ICU</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Driver Name</label>
                  <input
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.driver}
                    onChange={(e) => setF("driver", e.target.value)}
                    placeholder="Suresh Patil"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Driver Phone</label>
                  <input
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.driver_phone}
                    onChange={(e) => setF("driver_phone", e.target.value)}
                    placeholder="+91..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>City</label>
                  <input
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.city}
                    onChange={(e) => setF("city", e.target.value)}
                    placeholder="Pune"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Status</label>
                  <select
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={form.status}
                    onChange={(e) => setF("status", e.target.value)}
                  >
                    <option>AVAILABLE</option>
                    <option>BUSY</option>
                    <option>IN_SERVICE</option>
                    <option>OFFLINE</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Active</label>
                  <select
                    className={`w-full rounded-xl border px-4 py-2.5 text-sm ${
                      isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    value={String(form.is_active)}
                    onChange={(e) => setF("is_active", e.target.value === "true")}
                  >
                    <option value="true">YES</option>
                    <option value="false">NO</option>
                  </select>
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-2 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}>Location</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      className={`w-full rounded-xl border px-2 py-2.5 text-xs ${
                        isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                      }`}
                      value={form.location?.lat || 0}
                      onChange={(e) => setF("location", { ...form.location, lat: Number(e.target.value) })}
                      placeholder="Lat"
                    />
                    <input
                      type="number"
                      className={`w-full rounded-xl border px-2 py-2.5 text-xs ${
                        isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700 text-white'
                      }`}
                      value={form.location?.lng || 0}
                      onChange={(e) => setF("location", { ...form.location, lng: Number(e.target.value) })}
                      placeholder="Lng"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setModalOpen(false)}
                  className={`px-4 py-2 rounded-xl text-sm font-bold ${
                    isLight ? 'bg-slate-100 text-slate-700' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={onSave}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm font-bold hover:shadow-lg"
                >
                  Save
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* Detail Drawer */}
      <Drawer
        open={drawerOpen}
        title={drawerKind === "hospital" ? "Hospital Details" : "Ambulance Details"}
        onClose={closeDrawer}
        isLight={isLight}
      >
        {drawerItem && (
          <div className="space-y-4">
            {drawerKind === "hospital" ? (
              <>
                <div className={`p-4 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                  <h4 className={`font-bold text-lg mb-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>{drawerItem.name}</h4>
                  <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    {drawerItem.city} • {drawerItem.area} • {drawerItem.type}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className={`p-3 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <PhoneIcon sx={{ fontSize: 14, color: '#3b82f6' }} />
                      <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Phone</span>
                    </div>
                    <p className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{drawerItem.phone || '—'}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <BedIcon sx={{ fontSize: 14, color: '#22c55e' }} />
                      <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Beds</span>
                    </div>
                    <p className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{drawerItem.beds_available}/{drawerItem.beds_total}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <MedicalServicesIcon sx={{ fontSize: 14, color: '#a855f7' }} />
                      <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>ICU</span>
                    </div>
                    <p className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{drawerItem.icu_available}/{drawerItem.icu_total}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <PersonIcon sx={{ fontSize: 14, color: '#f97316' }} />
                      <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Doctors</span>
                    </div>
                    <p className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{drawerItem.doctors_on_duty}</p>
                  </div>
                </div>

                <div className={`p-3 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <AccessTimeIcon sx={{ fontSize: 14, color: '#64748b' }} />
                    <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Timestamps</span>
                  </div>
                  <div className={`text-xs space-y-1 mt-2 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    <p>Created: {prettyDate(drawerItem.createdAt)}</p>
                    <p>Updated: {prettyDate(drawerItem.updatedAt)}</p>
                  </div>
                </div>

                {editingEnabled && (
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => openEdit("hospital", drawerItem.id)}
                      className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm font-bold hover:shadow-lg"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => onDelete("hospital", drawerItem.id)}
                      className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-red-500 to-orange-500 text-white text-sm font-bold hover:shadow-lg"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className={`p-4 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                  <h4 className={`font-bold text-lg mb-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>{drawerItem.vehicle_number}</h4>
                  <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    {drawerItem.city} • {drawerItem.type} • {drawerItem.driver}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className={`p-3 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <PersonIcon sx={{ fontSize: 14, color: '#3b82f6' }} />
                      <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Driver</span>
                    </div>
                    <p className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{drawerItem.driver}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <PhoneIcon sx={{ fontSize: 14, color: '#22c55e' }} />
                      <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Phone</span>
                    </div>
                    <p className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{drawerItem.driver_phone}</p>
                  </div>
                </div>

                <div className={`p-3 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <LocationOnIcon sx={{ fontSize: 14, color: '#ef4444' }} />
                    <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Location</span>
                  </div>
                  <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    {drawerItem.location?.lat}, {drawerItem.location?.lng}
                  </p>
                  <button
                    onClick={() => openLiveLocation(drawerItem)}
                    className="mt-2 text-xs text-blue-500 hover:underline"
                  >
                    View on Maps →
                  </button>
                </div>

                <div className={`p-3 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <AccessTimeIcon sx={{ fontSize: 14, color: '#64748b' }} />
                    <span className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Timestamps</span>
                  </div>
                  <div className={`text-xs space-y-1 mt-2 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    <p>Last Seen: {prettyDate(drawerItem.last_seen)}</p>
                    <p>Created: {prettyDate(drawerItem.createdAt)}</p>
                    <p>Updated: {prettyDate(drawerItem.updatedAt)}</p>
                  </div>
                </div>

                {editingEnabled && (
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => openEdit("ambulance", drawerItem.id)}
                      className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm font-bold hover:shadow-lg"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => onDelete("ambulance", drawerItem.id)}
                      className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-red-500 to-orange-500 text-white text-sm font-bold hover:shadow-lg"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </Drawer>

      <style jsx>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        
        @keyframes slideIn {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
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
        
        .animate-slideIn {
          animation: slideIn 0.3s ease-out;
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
