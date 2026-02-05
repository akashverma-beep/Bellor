import React, { useEffect, useMemo, useRef, useState } from "react";
import "./SuperAdminDashboard.css";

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
} from "recharts";

const LS_KEY = "bellor_superadmin_data_v1";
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
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const now = Date.now();

  return {
    hospitals: [
      {
        id: uid("HOS"),
        name: "City General Hospital",
        type: "Private",
        city: "Pune",
        area: "Shivaji Nagar",
        phone: "+91 98765 43210",
        status: "ACTIVE",
        beds_total: 220,
        beds_available: 34,
        icu_total: 28,
        icu_available: 4,
        doctors_on_duty: 12,
        createdAt: now - 1000 * 60 * 60 * 24 * 12,
        updatedAt: now - 1000 * 60 * 22,
      },
      {
        id: uid("HOS"),
        name: "Govt District Hospital",
        type: "Government",
        city: "Nagpur",
        area: "Civil Lines",
        phone: "+91 90123 45678",
        status: "ACTIVE",
        beds_total: 320,
        beds_available: 58,
        icu_total: 34,
        icu_available: 7,
        doctors_on_duty: 18,
        createdAt: now - 1000 * 60 * 60 * 24 * 20,
        updatedAt: now - 1000 * 60 * 50,
      },
      {
        id: uid("HOS"),
        name: "GreenCare Clinic",
        type: "Clinic",
        city: "Mumbai",
        area: "Andheri",
        phone: "+91 99887 76655",
        status: "INACTIVE",
        beds_total: 40,
        beds_available: 12,
        icu_total: 2,
        icu_available: 1,
        doctors_on_duty: 3,
        createdAt: now - 1000 * 60 * 60 * 24 * 6,
        updatedAt: now - 1000 * 60 * 60 * 3,
      },
    ],
    ambulances: [
      {
        id: uid("AMB"),
        vehicle_number: "MH-12-AB-1234",
        type: "BLS",
        status: "AVAILABLE",
        driver: "Suresh Patil",
        driver_phone: "+91 90000 11111",
        city: "Pune",
        hospital_id: null,
        last_seen: now - 1000 * 60 * 2,
        location: { lat: 18.5204, lng: 73.8567 },
        is_active: true,
        createdAt: now - 1000 * 60 * 60 * 24 * 30,
        updatedAt: now - 1000 * 60 * 3,
      },
      {
        id: uid("AMB"),
        vehicle_number: "MH-31-KL-9912",
        type: "ALS",
        status: "BUSY",
        driver: "Rahul Singh",
        driver_phone: "+91 90000 22222",
        city: "Nagpur",
        hospital_id: null,
        last_seen: now - 1000 * 60 * 5,
        location: { lat: 21.1458, lng: 79.0882 },
        is_active: true,
        createdAt: now - 1000 * 60 * 60 * 24 * 18,
        updatedAt: now - 1000 * 60 * 10,
      },
      {
        id: uid("AMB"),
        vehicle_number: "MH-09-GH-5510",
        type: "BLS",
        status: "IN_SERVICE",
        driver: "Amit Verma",
        driver_phone: "+91 90000 33333",
        city: "Mumbai",
        hospital_id: null,
        last_seen: now - 1000 * 60 * 12,
        location: { lat: 19.076, lng: 72.8777 },
        is_active: false,
        createdAt: now - 1000 * 60 * 60 * 24 * 10,
        updatedAt: now - 1000 * 60 * 60 * 2,
      },
      {
        id: uid("AMB"),
        vehicle_number: "CG-04-AA-7788",
        type: "BLS",
        status: "AVAILABLE",
        driver: "Vikas Sharma",
        driver_phone: "+91 90000 44444",
        city: "Raipur",
        hospital_id: null,
        last_seen: now - 1000 * 60 * 1,
        location: { lat: 21.2514, lng: 81.6296 },
        is_active: true,
        createdAt: now - 1000 * 60 * 60 * 24 * 14,
        updatedAt: now - 1000 * 60 * 4,
      },
      {
        id: uid("AMB"),
        vehicle_number: "DL-01-EM-4401",
        type: "ALS",
        status: "BUSY",
        driver: "Neeraj Kumar",
        driver_phone: "+91 90000 55555",
        city: "Delhi",
        hospital_id: null,
        last_seen: now - 1000 * 60 * 7,
        location: { lat: 28.6139, lng: 77.2090 },
        is_active: true,
        createdAt: now - 1000 * 60 * 60 * 24 * 22,
        updatedAt: now - 1000 * 60 * 9,
      },
      {
        id: uid("AMB"),
        vehicle_number: "KA-01-MH-9081",
        type: "ALS",
        status: "AVAILABLE",
        driver: "Karthik Rao",
        driver_phone: "+91 90000 66666",
        city: "Bengaluru",
        hospital_id: null,
        last_seen: now - 1000 * 60 * 3,
        location: { lat: 12.9716, lng: 77.5946 },
        is_active: true,
        createdAt: now - 1000 * 60 * 60 * 24 * 26,
        updatedAt: now - 1000 * 60 * 6,
      },
      {
        id: uid("AMB"),
        vehicle_number: "TN-10-RT-1212",
        type: "BLS",
        status: "IN_SERVICE",
        driver: "Praveen Raj",
        driver_phone: "+91 90000 77777",
        city: "Chennai",
        hospital_id: null,
        last_seen: now - 1000 * 60 * 18,
        location: { lat: 13.0827, lng: 80.2707 },
        is_active: true,
        createdAt: now - 1000 * 60 * 60 * 24 * 9,
        updatedAt: now - 1000 * 60 * 15,
      },
      {
        id: uid("AMB"),
        vehicle_number: "GJ-01-AB-3300",
        type: "BLS",
        status: "AVAILABLE",
        driver: "Harsh Patel",
        driver_phone: "+91 90000 88888",
        city: "Ahmedabad",
        hospital_id: null,
        last_seen: now - 1000 * 60 * 6,
        location: { lat: 23.0225, lng: 72.5714 },
        is_active: true,
        createdAt: now - 1000 * 60 * 60 * 24 * 33,
        updatedAt: now - 1000 * 60 * 8,
      },
      {
        id: uid("AMB"),
        vehicle_number: "UP-32-KD-2020",
        type: "ALS",
        status: "BUSY",
        driver: "Ankit Dubey",
        driver_phone: "+91 90000 99990",
        city: "Lucknow",
        hospital_id: null,
        last_seen: now - 1000 * 60 * 9,
        location: { lat: 26.8467, lng: 80.9462 },
        is_active: true,
        createdAt: now - 1000 * 60 * 60 * 24 * 17,
        updatedAt: now - 1000 * 60 * 11,
      },
      {
        id: uid("AMB"),
        vehicle_number: "RJ-14-AX-5050",
        type: "BLS",
        status: "OFFLINE",
        driver: "Mahesh Meena",
        driver_phone: "+91 90001 01010",
        city: "Jaipur",
        hospital_id: null,
        last_seen: now - 1000 * 60 * 60 * 3,
        location: { lat: 26.9124, lng: 75.7873 },
        is_active: false,
        createdAt: now - 1000 * 60 * 60 * 24 * 7,
        updatedAt: now - 1000 * 60 * 60 * 2,
      },
      {
        id: uid("AMB"),
        vehicle_number: "WB-02-ZZ-9090",
        type: "BLS",
        status: "AVAILABLE",
        driver: "Sourav Sen",
        driver_phone: "+91 90001 12121",
        city: "Kolkata",
        hospital_id: null,
        last_seen: now - 1000 * 60 * 4,
        location: { lat: 22.5726, lng: 88.3639 },
        is_active: true,
        createdAt: now - 1000 * 60 * 60 * 24 * 41,
        updatedAt: now - 1000 * 60 * 7,
      },
      
    ],
  };
}

function saveToLS(data) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch {}
}

// ---------- UI components ----------
function StatCard({ icon, label, value, hint, tone = "neutral", onClick }) {
  return (
    <button type="button" className={`sa-stat sa-${tone}`} onClick={onClick}>
      <div className="sa-statTop">
        <div className="sa-statIcon" aria-hidden="true">
          {icon}
        </div>
        <div className="sa-statLabel">{label}</div>
      </div>
      <div className="sa-statValue">{value}</div>
      {hint ? <div className="sa-statHint">{hint}</div> : null}
    </button>
  );
}



function OverviewCharts({ hospitalStats, ambulanceStats, onHospitalsClick, onAmbulancesClick }) {
  const [mode, setMode] = useState("ambulances"); // capacity | ambulances
  useEffect(() => { localStorage.setItem("sa_overview_mode", "ambulances"); }, []);
  useEffect(() => localStorage.setItem("sa_overview_mode", mode), [mode]);
  const capacityData = useMemo(() => {
    return [
      { name: "Hospitals", value: hospitalStats.total },
      { name: "Beds Avl", value: hospitalStats.bedsAvail },
      { name: "ICU Avl", value: hospitalStats.icuAvail },
    ];
  }, [hospitalStats.total, hospitalStats.bedsAvail, hospitalStats.icuAvail]);

  const capacityTrend = useMemo(() => {
    // lively preview timeseries (replace with real API series later)
    const baseBeds = Number(hospitalStats.bedsAvail || 0);
    const baseIcu = Number(hospitalStats.icuAvail || 0);
    const pts = [];
    const now = Date.now();
    for (let i = 6; i >= 0; i--) {
      const t = now - i * 60 * 60 * 1000;
      const wiggle = (Math.sin((now / 3600000) + i) + 1) * 0.08; // 0..0.16
      pts.push({
        time: new Date(t).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        beds: Math.max(0, Math.round(baseBeds * (0.92 + wiggle))),
        icu: Math.max(0, Math.round(baseIcu * (0.92 + wiggle * 1.1))),
      });
    }
    return pts;
  }, [hospitalStats.bedsAvail, hospitalStats.icuAvail]);

  const ambulancePie = useMemo(() => {
    const available = Number(ambulanceStats.available || 0);
    const busy = Number(ambulanceStats.busy || 0);
    const inactive = Math.max(0, Number(ambulanceStats.total || 0) - Number(ambulanceStats.active || 0));
    const other = Math.max(0, Number(ambulanceStats.active || 0) - available - busy);

    const rows = [
      { name: "Available", value: available },
      { name: "Busy", value: busy },
    ];
    if (other) rows.push({ name: "On Service", value: other });
    if (inactive) rows.push({ name: "Inactive", value: inactive });
    return rows;
  }, [ambulanceStats.available, ambulanceStats.busy, ambulanceStats.total, ambulanceStats.active]);

  const PIE_COLORS = ["#22c55e", "#f59e0b", "#3b82f6", "#94a3b8"];

  const CustomTip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const p = payload[0];
    return (
      <div className="sa-tip">
        <div className="sa-tipTitle">{label || p.name}</div>
        <div className="sa-tipLine">
          <span className="sa-tipDot" style={{ background: p.color }} />
          <span className="sa-tipKey">{p.name || p.dataKey}</span>
          <span className="sa-tipVal">{p.value}</span>
        </div>
      </div>
    );
  };

  const activeTotal = useMemo(() => Number(ambulanceStats.active || 0), [ambulanceStats.active]);

  return (
    <section className="sa-analytics sa-analytics--center">
      <div className="sa-analyticsTop">
        <div className="sa-analyticsTitle">
          <div className="sa-cardTitle"></div>
          <div className="sa-muted sa-small"></div>
        </div>

        <div className="sa-analyticsToggle" role="tablist" aria-label="Analytics mode">
          <button
            type="button"
            className={`sa-seg ${mode === "ambulances" ? "active" : ""}`}
            onClick={() => setMode("ambulances")}
          >
            Ambulances
          </button>
          <button
            type="button"
            className={`sa-seg ${mode === "capacity" ? "active" : ""}`}
            onClick={() => setMode("capacity")}
          >
            Capacity
          </button>
        </div>
      </div>

      <div className="sa-analyticsGrid">
        <div className={`sa-card sa-graphCard ${mode === "capacity" ? "show" : "hide"}`}>
          <div className="sa-cardTop sa-cardTopTight">
            <div>
              <div className="sa-cardTitle"></div>
              <div className="sa-muted sa-small">Hospitals, Beds & ICU availability</div>
            </div>
            <button className="sa-chipBtn" onClick={onHospitalsClick} title="Open Hospitals">
              View hospitals →
            </button>
          </div>

          <div className="sa-chartSplit">
            <div className="sa-chartBox">
              <div className="sa-chartSub">Distribution</div>
              <div className="sa-chartCanvas">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={capacityData} barSize={34}>
                    <XAxis dataKey="name" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTip />} />
                    <Bar dataKey="value" radius={[12, 12, 12, 12]} fill="url(#saBarGrad)" />
                    <defs>
                      <linearGradient id="saBarGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" />
                        <stop offset="55%" stopColor="#60a5fa" />
                        <stop offset="100%" stopColor="#22c55e" />
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="sa-chartBox">
              <div className="sa-chartSub">Last 7 hours (preview)</div>
              <div className="sa-chartCanvas">
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={capacityTrend} margin={{ left: 0, right: 8, top: 10, bottom: 0 }}>
                    <XAxis dataKey="time" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTip />} />
                    <Area type="monotone" dataKey="beds" stroke="#3b82f6" fill="url(#saAreaBeds)" strokeWidth={2} />
                    <Area type="monotone" dataKey="icu" stroke="#a855f7" fill="url(#saAreaIcu)" strokeWidth={2} />
                    <defs>
                      <linearGradient id="saAreaBeds" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.05} />
                      </linearGradient>
                      <linearGradient id="saAreaIcu" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity={0.30} />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        <div className={`sa-card sa-graphCard ${mode === "ambulances" ? "show" : "hide"}`}>
          <div className="sa-cardTop sa-cardTopTight">
            <div>
              <div className="sa-cardTitle">Ambulance Status</div>
              <div className="sa-muted sa-small">Availability mix + active vs inactive</div>
            </div>
            <button className="sa-chipBtn" onClick={onAmbulancesClick} title="Open Ambulances">
              View ambulances →
            </button>
          </div>

          <div className="sa-pieWrap">
            <div className="sa-pieCenter">
              <div className="sa-pieBig">{activeTotal}</div>
              <div className="sa-muted sa-small">Active right now</div>
            </div>

            <ResponsiveContainer width="100%" height={280} debounce={80}>
              <PieChart>
                <Pie
                  data={ambulancePie}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={78}
                  outerRadius={112} isAnimationActive={true} animationDuration={320}
                  animationEasing="ease-out"
                  paddingAngle={6}
                  onClick={onAmbulancesClick}
                >
                  {ambulancePie.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTip />} />
                <Legend verticalAlign="bottom" height={30} />
              </PieChart>
            </ResponsiveContainer>

            <div className="sa-pieHints">
              <button className="sa-miniAction" onClick={onAmbulancesClick}>
                Drill down →
              </button>
              <div className="sa-muted sa-small"></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function EmptyState({ title, subtitle, actionLabel, onAction }) {
  return (
    <div className="sa-empty">
      <div className="sa-emptyIcon" aria-hidden="true">
        📭
      </div>
      <div className="sa-emptyTitle">{title}</div>
      <div className="sa-emptySub">{subtitle}</div>
      {actionLabel ? (
        <button className="sa-btn sa-primary" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

function Modal({ open, title, subtitle, children, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open && ref.current) ref.current.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div className="sa-backdrop" onMouseDown={onClose}>
      <div
        className="sa-modal"
        onMouseDown={(e) => e.stopPropagation()}
        tabIndex={-1}
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="sa-modalTop">
          <div>
            <div className="sa-modalTitle">{title}</div>
            {subtitle ? <div className="sa-modalSub">{subtitle}</div> : null}
          </div>
          <button className="sa-iconBtn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="sa-modalBody">{children}</div>
      </div>
    </div>
  );
}

function Drawer({ open, title, children, onClose }) {
  if (!open) return null;
  return (
    <div className="sa-drawerBack" onMouseDown={onClose}>
      <div className="sa-drawer" onMouseDown={(e) => e.stopPropagation()}>
        <div className="sa-drawerTop">
          <div className="sa-drawerTitle">{title}</div>
          <button className="sa-iconBtn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="sa-drawerBody">{children}</div>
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

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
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

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));
  useEffect(() => localStorage.setItem(LS_THEME, theme), [theme]);

  const [db, setDb] = useState(() => loadInitial());
  useEffect(() => saveToLS(db), [db]);

  const [tab, setTab] = useState("overview"); // overview | hospitals | ambulances
  const [q, setQ] = useState("");
  const [city, setCity] = useState("ALL");
  const [status, setStatus] = useState("ALL");

  const cities = useMemo(() => {
    const set = new Set(["ALL"]);
    db.hospitals.forEach((h) => set.add(h.city));
    db.ambulances.forEach((a) => set.add(a.city));
    return Array.from(set);
  }, [db]);

  const statusOptions = useMemo(() => ["ALL", "ACTIVE", "INACTIVE", "AVAILABLE", "BUSY", "IN_SERVICE"], []);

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
          h.name.toLowerCase().includes(query) ||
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
  const [modalKind, setModalKind] = useState("hospital"); // hospital|ambulance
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
    // Opens Google Maps in new tab
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, "_blank", "noopener,noreferrer");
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

  return (
    <div className="sa-page" data-theme={theme}>
      <header className="sa-top">
        <div className="sa-brand">
          <div className="sa-logo" aria-hidden="true">
            🛡️
          </div>
          <div className="sa-brandTxt">
            <div className="sa-title">Super Admin Dashboard</div>
            <div className="sa-sub">
              Manage hospitals, ambulances & live ops • <b>{ist.time}</b> • {ist.date} (IST)
            </div>
          </div>
        </div>

        <div className="sa-topRight">
          <div className="sa-searchWrap">
            <span className="sa-searchIcon" aria-hidden="true">
              🔎
            </span>
            <input
              className="sa-search"
              placeholder="Search hospital / ambulance / driver / phone..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>

          <select className="sa-select" value={city} onChange={(e) => setCity(e.target.value)}>
            {cities.map((c) => (
              <option value={c} key={c}>
                {c}
              </option>
            ))}
          </select>

          <select className="sa-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            {statusOptions.map((s) => (
              <option value={s} key={s}>
                {s}
              </option>
            ))}
          </select>

          <button className="sa-btn" onClick={toggleTheme} title="Theme">
            {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
          </button>
        </div>
      </header>

      <div className="sa-tabs">
        <div className="sa-tabsInner">
          <button className={`sa-tab ${tab === "overview" ? "active" : ""}`} onClick={() => setTab("overview")}>
            Overview
          </button>
          <button className={`sa-tab ${tab === "hospitals" ? "active" : ""}`} onClick={() => setTab("hospitals")}>
            Hospitals
          </button>
          <button className={`sa-tab ${tab === "ambulances" ? "active" : ""}`} onClick={() => setTab("ambulances")}>
            Ambulances
          </button>
        </div>

        <div className="sa-tabActions">
          {tab === "hospitals" ? (
            <button className="sa-btn sa-primary" onClick={() => openCreate("hospital")}>
              + Add Hospital
            </button>
          ) : null}
          {tab === "ambulances" ? (
            <button className="sa-btn sa-primary" onClick={() => openCreate("ambulance")}>
              + Add Ambulance
            </button>
          ) : null}
        </div>
      </div>

      {tab === "overview" && (
        <>
          <section className="sa-stats sa-stats--hidden" aria-hidden="true"></section>

          <OverviewCharts
            hospitalStats={hospitalStats}
            ambulanceStats={ambulanceStats}
            onHospitalsClick={() => setTab("hospitals")}
            onAmbulancesClick={() => setTab("ambulances")}
          />

          <section className="sa-grid2">
            <div className="sa-card">
              <div className="sa-cardTop">
                <div>
                  <div className="sa-cardTitle">Recent Hospital Updates</div>
                  <div className="sa-muted sa-small">Latest status, beds & ICU changes</div>
                </div>
                <button className="sa-link" onClick={() => setTab("hospitals")}>
                  View all →
                </button>
              </div>

              <div className="sa-list">
                {db.hospitals
                  .slice()
                  .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
                  .slice(0, 6)
                  .map((h) => (
                    <button key={h.id} className="sa-row" onClick={() => openDrawer("hospital", h.id)}>
                      <div className="sa-rowLeft">
                        <div className="sa-rowTitle">{h.name}</div>
                        <div className="sa-rowSub">
                          {h.city} • {h.area} • {h.type}
                        </div>
                        <div className="sa-rowMeta">
                          <span className="sa-miniPill">Beds: {h.beds_available}/{h.beds_total}</span>
                          <span className="sa-miniPill">ICU: {h.icu_available}/{h.icu_total}</span>
                        </div>
                      </div>
                      <div className="sa-rowRight">
                        <span className={`sa-pill ${statusClass(h.status)}`}>{h.status}</span>
                        <div className="sa-rowTime">{prettyDate(h.updatedAt)}</div>
                      </div>
                    </button>
                  ))}
              </div>
            </div>

            <div className="sa-card">
              <div className="sa-cardTop">
                <div>
                  <div className="sa-cardTitle">Recent Ambulance Updates</div>
                  <div className="sa-muted sa-small">Availability, drivers & last seen</div>
                </div>
                <button className="sa-link" onClick={() => setTab("ambulances")}>
                  View all →
                </button>
              </div>

              <div className="sa-list">
                {db.ambulances
                  .slice()
                  .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
                  .slice(0, 6)
                  .map((a) => (
                    <button key={a.id} className="sa-row" onClick={() => openDrawer("ambulance", a.id)}>
                      <div className="sa-rowLeft">
                        <div className="sa-rowTitle">{a.vehicle_number}</div>
                        <div className="sa-rowSub">
                          {a.city} • {a.type} • Driver: {a.driver}
                        </div>
                        <div className="sa-rowMeta">
                          <span className={`sa-miniPill ${a.is_active ? "on" : "off"}`}>{a.is_active ? "ACTIVE" : "INACTIVE"}</span>
                          <span className="sa-miniPill">Seen: {prettyDate(a.last_seen)}</span>
                        </div>
                      </div>
                      <div className="sa-rowRight">
                        <span className={`sa-pill ${statusClass(a.status)}`}>{a.status}</span>
                        <div className="sa-rowTime">{prettyDate(a.updatedAt)}</div>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          </section>
        </>
      )}

      {tab === "hospitals" && (
        <section className="sa-tableCard">
          <div className="sa-tableTop">
            <div>
              <div className="sa-cardTitle">Hospitals</div>
              <div className="sa-muted">Search + filter + edit in real-time</div>
            </div>
            <button className="sa-btn sa-primary" onClick={() => openCreate("hospital")}>
              + Add Hospital
            </button>
          </div>

          {filteredHospitals.length === 0 ? (
            <EmptyState title="No hospitals found" subtitle="Try clearing filters or add a new hospital." actionLabel="+ Add Hospital" onAction={() => openCreate("hospital")} />
          ) : (
            <div className="sa-tableWrap">
              <table className="sa-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>City</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Beds</th>
                    <th>ICU</th>
                    <th>Doctors</th>
                    <th>Updated</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHospitals.map((h) => (
                    <tr key={h.id}>
                      <td>
                        <button className="sa-cellLink" onClick={() => openDrawer("hospital", h.id)}>
                          {h.name}
                        </button>
                        <div className="sa-cellSub">
                          {h.area} • {h.phone}
                        </div>
                      </td>
                      <td>{h.city}</td>
                      <td>{h.type}</td>
                      <td>
                        <span className={`sa-pill ${statusClass(h.status)}`}>{h.status}</span>
                      </td>
                      <td>
                        <b>{h.beds_available}</b> / {h.beds_total}
                      </td>
                      <td>
                        <b>{h.icu_available}</b> / {h.icu_total}
                      </td>
                      <td>{h.doctors_on_duty}</td>
                      <td className="sa-small">{prettyDate(h.updatedAt)}</td>
                      <td style={{ textAlign: "right" }}>
                        <button className="sa-mini" onClick={() => onToggleHospitalStatus(h.id)}>
                          Toggle
                        </button>
                        <button className="sa-mini" onClick={() => openEdit("hospital", h.id)}>
                          Edit
                        </button>
                        <button className="sa-mini danger" onClick={() => onDelete("hospital", h.id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "ambulances" && (
        <section className="sa-tableCard">
          <div className="sa-tableTop">
            <div>
              <div className="sa-cardTitle">Ambulances</div>
              <div className="sa-muted">Track status & manage availability</div>
            </div>
            <button className="sa-btn sa-primary" onClick={() => openCreate("ambulance")}>
              + Add Ambulance
            </button>
          </div>

          {filteredAmbulances.length === 0 ? (
            <EmptyState title="No ambulances found" subtitle="Try clearing filters or add a new ambulance." actionLabel="+ Add Ambulance" onAction={() => openCreate("ambulance")} />
          ) : (
            <div className="sa-tableWrap">
              <table className="sa-table">
                <thead>
                  <tr>
                    <th>Vehicle</th>
                    <th>City</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Driver</th>
                    <th>Active</th>
                    <th>Last seen</th>
                    <th>Updated</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAmbulances.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <button className="sa-cellLink" onClick={() => openDrawer("ambulance", a.id)}>
                          {a.vehicle_number}
                        </button>
                        <div className="sa-cellSub">{a.driver_phone}</div>
                      </td>
                      <td>{a.city}</td>
                      <td>{a.type}</td>
                      <td>
                        <span className={`sa-pill ${statusClass(a.status)}`}>{a.status}</span>
                      </td>
                      <td>{a.driver}</td>
                      <td>
                        <span className={`sa-pill ${a.is_active ? "ok" : "muted"}`}>{a.is_active ? "YES" : "NO"}</span>
                      </td>
                      <td className="sa-small">{prettyDate(a.last_seen)}</td>
                      <td className="sa-small">{prettyDate(a.updatedAt)}</td>
                      <td style={{ textAlign: "right" }}>
                        <button className="sa-mini location" onClick={() => openLiveLocation(a)}>
                          Live Location
                        </button>
                        <button className="sa-mini" onClick={() => onToggleActiveAmbulance(a.id)}>
                          Toggle Active
                        </button>
                        <button className="sa-mini" onClick={() => openEdit("ambulance", a.id)}>
                          Edit
                        </button>
                        <button className="sa-mini danger" onClick={() => onDelete("ambulance", a.id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? `Edit ${modalKind === "hospital" ? "Hospital" : "Ambulance"}` : `Add ${modalKind === "hospital" ? "Hospital" : "Ambulance"}`}
        subtitle="CRUD is stored locally for now (localStorage). Backend can be connected later."
        onClose={() => setModalOpen(false)}
      >
        {modalKind === "hospital" ? (
          <div className="sa-form">
            <div className="sa-formRow">
              <label className="sa-label">Hospital Name</label>
              <input className="sa-input" value={form.name} onChange={(e) => setF("name", e.target.value)} placeholder="e.g., City General Hospital" />
            </div>

            <div className="sa-formGrid">
              <div className="sa-formRow">
                <label className="sa-label">Type</label>
                <select className="sa-input" value={form.type} onChange={(e) => setF("type", e.target.value)}>
                  <option>Private</option>
                  <option>Government</option>
                  <option>Clinic</option>
                  <option>NGO</option>
                </select>
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Status</label>
                <select className="sa-input" value={form.status} onChange={(e) => setF("status", e.target.value)}>
                  <option>ACTIVE</option>
                  <option>INACTIVE</option>
                  <option>BLOCKED</option>
                </select>
              </div>
              <div className="sa-formRow">
                <label className="sa-label">City</label>
                <input className="sa-input" value={form.city} onChange={(e) => setF("city", e.target.value)} placeholder="e.g., Pune" />
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Area</label>
                <input className="sa-input" value={form.area} onChange={(e) => setF("area", e.target.value)} placeholder="e.g., Shivaji Nagar" />
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Phone</label>
                <input className="sa-input" value={form.phone} onChange={(e) => setF("phone", e.target.value)} placeholder="+91..." />
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Doctors on duty</label>
                <input className="sa-input" type="number" value={form.doctors_on_duty} onChange={(e) => setF("doctors_on_duty", Number(e.target.value))} />
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Beds (Total)</label>
                <input className="sa-input" type="number" value={form.beds_total} onChange={(e) => setF("beds_total", Number(e.target.value))} />
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Beds (Available)</label>
                <input className="sa-input" type="number" value={form.beds_available} onChange={(e) => setF("beds_available", Number(e.target.value))} />
              </div>
              <div className="sa-formRow">
                <label className="sa-label">ICU (Total)</label>
                <input className="sa-input" type="number" value={form.icu_total} onChange={(e) => setF("icu_total", Number(e.target.value))} />
              </div>
              <div className="sa-formRow">
                <label className="sa-label">ICU (Available)</label>
                <input className="sa-input" type="number" value={form.icu_available} onChange={(e) => setF("icu_available", Number(e.target.value))} />
              </div>
            </div>

            <div className="sa-formActions">
              <button className="sa-btn" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button className="sa-btn sa-primary" onClick={onSave}>
                Save
              </button>
            </div>
          </div>
        ) : (
          <div className="sa-form">
            <div className="sa-formGrid">
              <div className="sa-formRow">
                <label className="sa-label">Vehicle Number</label>
                <input className="sa-input" value={form.vehicle_number} onChange={(e) => setF("vehicle_number", e.target.value)} placeholder="e.g., MH-12-AB-1234" />
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Type</label>
                <select className="sa-input" value={form.type} onChange={(e) => setF("type", e.target.value)}>
                  <option>BLS</option>
                  <option>ALS</option>
                  <option>ICU</option>
                </select>
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Status</label>
                <select className="sa-input" value={form.status} onChange={(e) => setF("status", e.target.value)}>
                  <option>AVAILABLE</option>
                  <option>BUSY</option>
                  <option>IN_SERVICE</option>
                  <option>OFFLINE</option>
                </select>
              </div>
              <div className="sa-formRow">
                <label className="sa-label">City</label>
                <input className="sa-input" value={form.city} onChange={(e) => setF("city", e.target.value)} placeholder="e.g., Pune" />
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Driver Name</label>
                <input className="sa-input" value={form.driver} onChange={(e) => setF("driver", e.target.value)} placeholder="e.g., Suresh Patil" />
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Driver Phone</label>
                <input className="sa-input" value={form.driver_phone} onChange={(e) => setF("driver_phone", e.target.value)} placeholder="+91..." />
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Active</label>
                <select className="sa-input" value={String(form.is_active)} onChange={(e) => setF("is_active", e.target.value === "true")}>
                  <option value="true">YES</option>
                  <option value="false">NO</option>
                </select>
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Location Lat</label>
                <input
                  className="sa-input"
                  type="number"
                  value={form.location?.lat ?? 0}
                  onChange={(e) => setF("location", { ...(form.location || {}), lat: Number(e.target.value) })}
                />
              </div>
              <div className="sa-formRow">
                <label className="sa-label">Location Lng</label>
                <input
                  className="sa-input"
                  type="number"
                  value={form.location?.lng ?? 0}
                  onChange={(e) => setF("location", { ...(form.location || {}), lng: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="sa-formActions">
              <button className="sa-btn" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button className="sa-btn sa-primary" onClick={onSave}>
                Save
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Drawer open={drawerOpen} title={drawerKind === "hospital" ? "Hospital Details" : "Ambulance Details"} onClose={closeDrawer}>
        {!drawerItem ? (
          <div className="sa-muted">No details</div>
        ) : drawerKind === "hospital" ? (
          <div className="sa-detail">
            <div className="sa-detailHead">
              <div>
                <div className="sa-detailTitle">{drawerItem.name}</div>
                <div className="sa-detailSub">
                  {drawerItem.city} • {drawerItem.area} • {drawerItem.type}
                </div>
              </div>
              <span className={`sa-pill ${statusClass(drawerItem.status)}`}>{drawerItem.status}</span>
            </div>

            <div className="sa-detailGrid">
              <div className="sa-kv">
                <div className="sa-k">Phone</div>
                <div className="sa-v">{drawerItem.phone || "—"}</div>
              </div>
              <div className="sa-kv">
                <div className="sa-k">Beds</div>
                <div className="sa-v">
                  <b>{drawerItem.beds_available}</b> / {drawerItem.beds_total}
                </div>
              </div>
              <div className="sa-kv">
                <div className="sa-k">ICU</div>
                <div className="sa-v">
                  <b>{drawerItem.icu_available}</b> / {drawerItem.icu_total}
                </div>
              </div>
              <div className="sa-kv">
                <div className="sa-k">Doctors on duty</div>
                <div className="sa-v">{drawerItem.doctors_on_duty}</div>
              </div>
              <div className="sa-kv">
                <div className="sa-k">Created</div>
                <div className="sa-v">{prettyDate(drawerItem.createdAt)}</div>
              </div>
              <div className="sa-kv">
                <div className="sa-k">Updated</div>
                <div className="sa-v">{prettyDate(drawerItem.updatedAt)}</div>
              </div>
            </div>

            <div className="sa-detailActions">
              <button className="sa-btn" onClick={() => openEdit("hospital", drawerItem.id)}>
                Edit
              </button>
              <button className="sa-btn" onClick={() => onToggleHospitalStatus(drawerItem.id)}>
                Toggle Status
              </button>
              <button className="sa-btn sa-danger" onClick={() => onDelete("hospital", drawerItem.id)}>
                Delete
              </button>
            </div>
          </div>
        ) : (
          <div className="sa-detail">
            <div className="sa-detailHead">
              <div>
                <div className="sa-detailTitle">{drawerItem.vehicle_number}</div>
                <div className="sa-detailSub">
                  {drawerItem.city} • {drawerItem.type} • Driver: {drawerItem.driver}
                </div>
              </div>
              <span className={`sa-pill ${statusClass(drawerItem.status)}`}>{drawerItem.status}</span>
            </div>

            <div className="sa-detailGrid">
              <div className="sa-kv">
                <div className="sa-k">Driver Phone</div>
                <div className="sa-v">{drawerItem.driver_phone}</div>
              </div>
              <div className="sa-kv">
                <div className="sa-k">Active</div>
                <div className="sa-v">{drawerItem.is_active ? "YES" : "NO"}</div>
              </div>
              <div className="sa-kv">
                <div className="sa-k">Last seen</div>
                <div className="sa-v">{prettyDate(drawerItem.last_seen)}</div>
              </div>
              <div className="sa-kv">
                <div className="sa-k">Location</div>
                <div className="sa-v">
                  {drawerItem.location?.lat}, {drawerItem.location?.lng}
                </div>
              </div>
              <div className="sa-kv">
                <div className="sa-k">Created</div>
                <div className="sa-v">{prettyDate(drawerItem.createdAt)}</div>
              </div>
              <div className="sa-kv">
                <div className="sa-k">Updated</div>
                <div className="sa-v">{prettyDate(drawerItem.updatedAt)}</div>
              </div>
            </div>

            <div className="sa-detailActions">
              <button className="sa-btn" onClick={() => openEdit("ambulance", drawerItem.id)}>
                Edit
              </button>
              <button className="sa-btn" onClick={() => onToggleActiveAmbulance(drawerItem.id)}>
                Toggle Active
              </button>
              <button className="sa-btn sa-danger" onClick={() => onDelete("ambulance", drawerItem.id)}>
                Delete
              </button>
            </div>
          </div>
        )}
      </Drawer>

      <footer className="sa-footer sa-footer--hidden">
        <div></div>
        <div className="sa-muted"></div>
      </footer>
    </div>
  );
}