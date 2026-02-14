<<<<<<< HEAD
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
=======
// client/src/pages/DoctorDashboard/PatientDetails.jsx
// PatientDetails.jsx - Professional Edition (Backend ONLY, no dummy data)
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../utils/api";

// Material UI Icons
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FavoriteIcon from "@mui/icons-material/Favorite";
import MonitorHeartIcon from "@mui/icons-material/MonitorHeart";
import AirIcon from "@mui/icons-material/Air";
import OpacityIcon from "@mui/icons-material/Opacity";
import ThermostatIcon from "@mui/icons-material/Thermostat";
import WarningIcon from "@mui/icons-material/Warning";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import WcIcon from "@mui/icons-material/Wc";
import BedIcon from "@mui/icons-material/Bed";
import MedicationIcon from "@mui/icons-material/Medication";
import HealingIcon from "@mui/icons-material/Healing";
import DescriptionIcon from "@mui/icons-material/Description";
import UploadIcon from "@mui/icons-material/Upload";
import SaveIcon from "@mui/icons-material/Save";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import SyncIcon from "@mui/icons-material/Sync";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import BloodtypeIcon from "@mui/icons-material/Bloodtype";
>>>>>>> e84b959d710b71cd77ad73b9d03552bb9ee5fa87

export default function PatientDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const fileInputRef = useRef(null);

<<<<<<< HEAD
=======
  // theme
>>>>>>> e84b959d710b71cd77ad73b9d03552bb9ee5fa87
  const [theme, setTheme] = useState(() => localStorage.getItem("bellor_theme") || "light");
  const [isPageLoaded, setIsPageLoaded] = useState(false);

  // UI state
  const [activeTab, setActiveTab] = useState("vitals"); // vitals | diagnosis | prescription | reports
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState("");

  // backend state (NO dummy/local patient state)
  const [patient, setPatient] = useState(null);
  const [vitalsHistory, setVitalsHistory] = useState([]);
  const [prescription, setPrescription] = useState([]);
  const [reports, setReports] = useState([]);

  // forms
  const [vitals, setVitals] = useState({
    bp: "",
    pulse: "",
    spo2: "",
    temp: "",
    respiratory: "",
    bloodGlucose: "",
    diagnosis: "",
    notes: "",
  });

  const [diagnosis, setDiagnosis] = useState({
    chiefComplaint: "",
    notes: "",
    provisionalDiagnosis: "",
    investigations: "",
  });

  useEffect(() => {
    const t = localStorage.getItem("bellor_theme") || "light";
    setTheme(t);
    setIsPageLoaded(true);
  }, []);

<<<<<<< HEAD
  const passedPatient = location?.state?.patient || null;

  const patient = useMemo(() => {
    if (passedPatient) return passedPatient;

    const map = {
      P001: {
        id: "P001",
        name: "Ravi Verma",
        age: 45,
        gender: "Male",
        status: "CRITICAL",
        caseType: "RED CASE",
        ward: "ICU",
        bed: "ICU-12",
        bp: "140/90",
        spo2: "94%",
      },
      P002: {
        id: "P002",
        name: "Anjali Nair",
        age: 32,
        gender: "Female",
        status: "STABLE",
        caseType: "GREEN CASE",
        ward: "General Ward",
        bed: "GW-24",
        bp: "120/80",
        spo2: "98%",
      },
      P003: {
        id: "P003",
        name: "Sunita Joshi",
        age: 51,
        gender: "Female",
        status: "STABLE",
        caseType: "RED CASE",
        ward: "Observation",
        bed: "OBS-03",
        bp: "110/70",
        spo2: "97%",
      },
    };
    return map[id] || {
      id: id || "P000",
      name: "Unknown Patient",
      age: "-",
      gender: "-",
      status: "STABLE",
      caseType: "GREEN CASE",
      ward: "-",
      bed: "-",
      bp: "-",
      spo2: "-",
    };
  }, [passedPatient, id]);

  const isCritical = patient.status === "CRITICAL";

  const [activeTab, setActiveTab] = useState("vitals");

  const [vitals, setVitals] = useState({
    bp: patient.bp || "",
    pulse: "95",
    spo2: patient.spo2?.replace("%", "") || "94",
    temp: "99.2",
  });

  const [diagnosis, setDiagnosis] = useState({
    chiefComplaint: "Chest pain / cardiac event",
    notes: "Under observation. Monitor vitals every 15 mins.",
  });

  const [prescription, setPrescription] = useState([
    { name: "Aspirin", dose: "75mg", freq: "OD", days: "5" },
    { name: "Atorvastatin", dose: "10mg", freq: "OD", days: "10" },
  ]);

  const [reports, setReports] = useState([
    { name: "ECG Report", date: "Today", status: "Uploaded" },
    { name: "Blood Test", date: "Today", status: "Pending" },
  ]);
=======
  const fmtDateTime = (d) => {
    try {
      if (!d) return "—";
      const dt = new Date(d);
      if (Number.isNaN(dt.getTime())) return "—";
      return dt.toLocaleString();
    } catch {
      return "—";
    }
  };

  const resolveFileUrl = useMemo(() => {
    // If backend returns relative file paths (e.g. /uploads/...), make it absolute using API baseURL.
    const base = api?.defaults?.baseURL || "";
    return (u) => {
      const url = String(u || "").trim();
      if (!url) return "";
      if (url.startsWith("http://") || url.startsWith("https://")) return url;
      if (url.startsWith("/")) return `${base}${url}`;
      return url;
    };
  }, []);
>>>>>>> e84b959d710b71cd77ad73b9d03552bb9ee5fa87

  const [savedFlash, setSavedFlash] = useState(false);

  const back = () => navigate("/doctor-dashboard");

<<<<<<< HEAD
  const saveVitals = () => {
    setSavedFlash(false);
    requestAnimationFrame(() => setSavedFlash(true));
    setTimeout(() => setSavedFlash(false), 450);
  };

  const addMedicine = () => {
    setPrescription((prev) => [...prev, { name: "New Medicine", dose: "-", freq: "-", days: "-" }]);
=======
  const flashSaved = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 1600);
  };

  // ✅ Load everything from backend
  const load = async () => {
    try {
      setError("");
      setLoading(true);

      // Expected response shape:
      // {
      //   patient: {...},
      //   vitals: [... newest first ...],
      //   medicines: [...],
      //   reports: [...]
      // }
      const res = await api.get(`/doctor/patients/${id}/details`);

      const p = res?.data?.patient;
      if (!p) throw new Error("Patient not found");

      const vitalsArr = res?.data?.vitals || [];
      const meds = (res?.data?.medicines || []).map((m) => ({
        id: m.id,
        name: m.name || "",
        dose: m.dose || "",
        frequency: m.frequency || "",
        duration: m.duration_days || "",
        route: m.route || "",
        status: m.status || "",
      }));
      const reps = (res?.data?.reports || []).map((r) => ({
        ...r,
        file_url: r.file_url ? resolveFileUrl(r.file_url) : r.file_url,
        url: r.url ? resolveFileUrl(r.url) : r.url,
      }));

      setPatient(p);
      setVitalsHistory(vitalsArr);
      setPrescription(meds);
      setReports(reps);

      // Prefill vitals/diagnosis from latest vitals if present, else from patient
      const latest = vitalsArr?.[0] || null;
      if (latest) {
        const bp =
          latest.bp_systolic && latest.bp_diastolic
            ? `${latest.bp_systolic}/${latest.bp_diastolic}`
            : "";

        setVitals((prev) => ({
          ...prev,
          bp,
          pulse: latest.pulse ?? "",
          spo2: latest.spo2 ?? "",
          temp: latest.temperature_c ?? "",
          respiratory: latest.respiratory_rate ?? "",
          bloodGlucose: latest.blood_glucose ?? "",
          diagnosis: latest.diagnosis ?? p?.diagnosis ?? "",
          notes: latest.notes ?? "",
        }));

        setDiagnosis((prev) => ({
          ...prev,
          chiefComplaint: latest.diagnosis ?? p?.diagnosis ?? "",
          notes: latest.notes ?? "",
        }));
      } else {
        setVitals((prev) => ({
          ...prev,
          diagnosis: p?.diagnosis || "",
          notes: p?.symptoms || "",
        }));
        setDiagnosis((prev) => ({
          ...prev,
          chiefComplaint: p?.diagnosis || "",
          notes: p?.symptoms || "",
        }));
      }
    } catch (e) {
      setPatient(null);
      setVitalsHistory([]);
      setPrescription([]);
      setReports([]);
      setError(e?.response?.data?.message || e?.message || "Failed to load patient");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const isLight = theme === "light";
  const isCritical = (patient?.status || "") === "CRITICAL";

  // ---- Backend actions ----
  const saveVitalsToBackend = async () => {
    try {
      setError("");
      setSaving(true);

      const [sysRaw, diaRaw] = String(vitals.bp || "")
        .split("/")
        .map((v) => (v ? v.trim() : ""));

      const sys = sysRaw ? Number(sysRaw) : null;
      const dia = diaRaw ? Number(diaRaw) : null;

      await api.post(`/doctor/patients/${id}/vitals`, {
        bp_systolic: Number.isFinite(sys) ? sys : null,
        bp_diastolic: Number.isFinite(dia) ? dia : null,
        pulse: vitals.pulse !== "" ? Number(vitals.pulse) || null : null,
        spo2: vitals.spo2 !== "" ? Number(vitals.spo2) || null : null,
        temperature_c: vitals.temp !== "" ? Number(vitals.temp) || null : null,
        respiratory_rate: vitals.respiratory !== "" ? Number(vitals.respiratory) || null : null,
        blood_glucose: vitals.bloodGlucose !== "" ? Number(vitals.bloodGlucose) || null : null,
        diagnosis: vitals.diagnosis || diagnosis.chiefComplaint || null,
        notes: vitals.notes || diagnosis.notes || null,
      });

      flashSaved();
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || "Failed to save vitals");
    } finally {
      setSaving(false);
    }
  };

  const saveDiagnosisToBackend = async () => {
    // Keep consistent with existing backend: store diagnosis/notes via vitals endpoint
    await saveVitalsToBackend();
  };

  const addMedicine = () => {
    setPrescription((prev) => [
      ...prev,
      { id: null, name: "", dose: "", frequency: "", duration: "", route: "Oral", status: "" },
    ]);
>>>>>>> e84b959d710b71cd77ad73b9d03552bb9ee5fa87
  };

  const updateMed = (idx, key, value) => {
    setPrescription((prev) => prev.map((m, i) => (i === idx ? { ...m, [key]: value } : m)));
  };

  const removeMed = (idx) => {
    setPrescription((prev) => prev.filter((_, i) => i !== idx));
  };

<<<<<<< HEAD
  const uploadReport = () => {
    setReports((prev) => [{ name: `Report ${prev.length + 1}`, date: "Today", status: "Uploaded" }, ...prev]);
  };

  const pageClass =
    theme === "dark"
      ? "min-h-screen overflow-hidden p-4 md:p-6 font-serif bg-[radial-gradient(1100px_600px_at_15%_10%,rgba(37,99,235,0.14),transparent_60%),linear-gradient(180deg,#0b1220,#0b1627)] text-slate-100"
      : "min-h-screen overflow-hidden p-4 md:p-6 font-serif bg-[radial-gradient(1100px_600px_at_15%_10%,rgba(37,99,235,0.16),transparent_60%),radial-gradient(1100px_600px_at_85%_15%,rgba(34,197,94,0.10),transparent_60%),linear-gradient(180deg,#f8fbff,#eef5ff_45%,#f9fcff)] text-slate-900";

  const panelClass =
    theme === "dark"
      ? "border border-slate-400/20 bg-slate-900/85"
      : "border border-slate-900/10 bg-white/90";

  const fieldClass =
    theme === "dark"
      ? "w-full rounded-xl border border-slate-400/25 bg-slate-900/70 px-3.5 py-3 text-sm font-black text-slate-100 outline-none transition focus:border-blue-400/60 focus:ring-4 focus:ring-blue-500/20"
      : "w-full rounded-xl border border-slate-400/35 bg-gradient-to-br from-slate-50/95 to-slate-100/80 px-3.5 py-3 text-sm font-black text-slate-900 outline-none transition focus:border-blue-500/45 focus:ring-4 focus:ring-blue-500/20";

  const muted = theme === "dark" ? "text-slate-300" : "text-slate-500";

  return (
    <div className={pageClass}>
      <div className="pointer-events-none absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.35),transparent_60%)] blur-[70px]" />
      <div className="pointer-events-none absolute -bottom-48 -right-48 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(34,197,94,0.26),transparent_60%)] blur-[70px]" />

      <div className="relative z-10 mx-auto w-[min(1680px,calc(100vw-28px))] md:w-[min(1680px,calc(100vw-44px))]">
        <button
          className={`${panelClass} rounded-xl px-3.5 py-2.5 text-sm font-black shadow-[0_14px_30px_rgba(2,6,23,0.08)] transition hover:-translate-y-0.5`}
          onClick={back}
        >
          &lt;- Back to Dashboard
        </button>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-2xl font-black md:text-3xl">{patient.name}</div>
            <div className={`mt-1 text-xs font-bold ${muted}`}>Patient ID: {patient.id}</div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-3 py-1.5 text-xs font-black ${
                isCritical
                  ? "border-red-500/30 bg-red-500/12 text-red-700"
                  : "border-green-500/30 bg-green-500/12 text-green-700"
              }`}
            >
              {patient.status}
            </span>
            <span
              className={`rounded-full border border-slate-400/30 px-3 py-1.5 text-xs font-black ${
                theme === "dark" ? "bg-slate-800/80 text-slate-200" : "bg-slate-300/20 text-slate-700"
              }`}
            >
              {patient.caseType}
            </span>
          </div>
        </div>

        <div className={`${panelClass} mt-4 grid gap-3 rounded-2xl p-3 shadow-[0_22px_55px_rgba(2,6,23,0.08)] md:grid-cols-2 xl:grid-cols-5`}>
          <div className={`rounded-xl border p-3 ${theme === "dark" ? "border-slate-400/20 bg-slate-900/70" : "border-slate-900/10 bg-slate-50/90"}`}>
            <div className={`text-xs font-black ${muted}`}>Age</div>
            <div className="mt-1 text-sm font-black">{patient.age} years</div>
          </div>
          <div className={`rounded-xl border p-3 ${theme === "dark" ? "border-slate-400/20 bg-slate-900/70" : "border-slate-900/10 bg-slate-50/90"}`}>
            <div className={`text-xs font-black ${muted}`}>Gender</div>
            <div className="mt-1 text-sm font-black">{patient.gender}</div>
          </div>
          <div className={`rounded-xl border p-3 ${theme === "dark" ? "border-slate-400/20 bg-slate-900/70" : "border-slate-900/10 bg-slate-50/90"}`}>
            <div className={`text-xs font-black ${muted}`}>Ward - Bed</div>
            <div className="mt-1 text-sm font-black">
              {patient.ward} - {patient.bed}
            </div>
          </div>
          <div className={`rounded-xl border p-3 ${theme === "dark" ? "border-slate-400/20 bg-slate-900/70" : "border-slate-900/10 bg-slate-50/90"}`}>
            <div className={`text-xs font-black ${muted}`}>Admission</div>
            <div className="mt-1 text-sm font-black">Today, 12:30 PM</div>
          </div>
          <div className={`rounded-xl border p-3 ${theme === "dark" ? "border-slate-400/20 bg-slate-900/70" : "border-slate-900/10 bg-slate-50/90"}`}>
            <div className={`text-xs font-black ${muted}`}>Doctor</div>
            <div className="mt-1 text-sm font-black">Dr. Mehta</div>
          </div>
        </div>

        <div className={`${panelClass} mt-4 flex w-full flex-col gap-2 rounded-[18px] p-2 sm:flex-row sm:rounded-full`}>
          {[
            ["vitals", "Vitals"],
            ["diagnosis", "Diagnosis"],
            ["prescription", "Prescription"],
            ["reports", "Reports"],
          ].map(([key, label]) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                className={`flex-1 rounded-full px-4 py-3 text-sm font-black transition hover:-translate-y-0.5 ${
                  active
                    ? "bg-gradient-to-br from-blue-600/20 to-blue-400/10 text-blue-700 shadow-[0_10px_22px_rgba(37,99,235,0.16)]"
                    : theme === "dark"
                    ? "text-slate-200"
                    : "text-slate-700"
                }`}
                onClick={() => setActiveTab(key)}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className={`${panelClass} mt-4 w-full rounded-2xl p-4 shadow-[0_30px_70px_rgba(2,6,23,0.1)] md:p-5`}>
          {activeTab === "vitals" && (
            <div>
              <div className="mb-3 text-base font-black">Patient Vitals</div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className={`mb-2 block text-xs font-black ${muted}`}>Blood Pressure</label>
                  <input
                    className={fieldClass}
                    value={vitals.bp}
                    onChange={(e) => setVitals({ ...vitals, bp: e.target.value })}
                    placeholder="140/90"
                  />
                </div>
                <div>
                  <label className={`mb-2 block text-xs font-black ${muted}`}>Pulse Rate (bpm)</label>
                  <input
                    className={fieldClass}
                    value={vitals.pulse}
                    onChange={(e) => setVitals({ ...vitals, pulse: e.target.value })}
                    placeholder="95"
                  />
                </div>
                <div>
                  <label className={`mb-2 block text-xs font-black ${muted}`}>SPO2 (%)</label>
                  <input
                    className={fieldClass}
                    value={vitals.spo2}
                    onChange={(e) => setVitals({ ...vitals, spo2: e.target.value })}
                    placeholder="94"
                  />
                </div>
                <div>
                  <label className={`mb-2 block text-xs font-black ${muted}`}>Temperature (F)</label>
                  <input
                    className={fieldClass}
                    value={vitals.temp}
                    onChange={(e) => setVitals({ ...vitals, temp: e.target.value })}
                    placeholder="99.2"
                  />
                </div>
              </div>

              <div
                className={`mt-3 flex items-start gap-3 rounded-2xl border p-3.5 ${
                  theme === "dark"
                    ? "border-blue-400/25 bg-blue-900/20"
                    : "border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-white/65"
                }`}
              >
                <div className="text-sm font-black">SYNC</div>
                <div>
                  <div className="text-sm font-black">Live Sync to Relative App</div>
                  <div className={`mt-1 text-sm font-bold ${muted}`}>
                    All vital updates are instantly synchronized to patient relatives through the mobile app.
                  </div>
                </div>
              </div>

              <button
                className={`mt-3 w-full rounded-2xl px-4 py-3.5 text-sm font-black text-white transition hover:-translate-y-0.5 ${
                  savedFlash ? "scale-[1.01]" : ""
                } bg-gradient-to-br from-slate-900 to-slate-800 shadow-[0_18px_40px_rgba(2,6,23,0.2)]`}
                onClick={saveVitals}
              >
                Save Vitals and Sync
              </button>
            </div>
          )}

          {activeTab === "diagnosis" && (
            <div>
              <div className="mb-3 text-base font-black">Diagnosis</div>

              <div className="grid gap-3">
                <div>
                  <label className={`mb-2 block text-xs font-black ${muted}`}>Chief Complaint</label>
                  <input
                    className={fieldClass}
                    value={diagnosis.chiefComplaint}
                    onChange={(e) => setDiagnosis({ ...diagnosis, chiefComplaint: e.target.value })}
                  />
                </div>

                <div>
                  <label className={`mb-2 block text-xs font-black ${muted}`}>Clinical Notes</label>
                  <textarea
                    className={fieldClass}
                    value={diagnosis.notes}
                    onChange={(e) => setDiagnosis({ ...diagnosis, notes: e.target.value })}
                    rows={5}
                  />
                </div>
              </div>

              <button
                className={`mt-3 w-full rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 px-4 py-3.5 text-sm font-black text-white shadow-[0_18px_40px_rgba(2,6,23,0.2)] transition hover:-translate-y-0.5 ${
                  savedFlash ? "scale-[1.01]" : ""
                }`}
                onClick={saveVitals}
              >
                Save Diagnosis
              </button>
            </div>
          )}

          {activeTab === "prescription" && (
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-base font-black">Prescription</span>
                <button
                  className={`rounded-xl border px-3 py-2 text-xs font-black transition hover:-translate-y-0.5 ${
                    theme === "dark"
                      ? "border-slate-400/25 bg-slate-800/80 text-slate-100"
                      : "border-slate-400/30 bg-white/70 text-slate-900"
                  }`}
                  onClick={addMedicine}
                >
                  + Add Medicine
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-400/30">
                <div className={`grid grid-cols-[2.2fr_1fr_1fr_0.8fr_0.4fr] gap-2 p-3 text-xs font-black ${theme === "dark" ? "bg-slate-800 text-slate-300" : "bg-slate-100/80 text-slate-500"}`}>
                  <div>Medicine</div>
                  <div>Dose</div>
                  <div>Frequency</div>
                  <div>Days</div>
                  <div />
                </div>

                {prescription.map((m, idx) => (
                  <div
                    className={`grid grid-cols-[2.2fr_1fr_1fr_0.8fr_0.4fr] items-center gap-2 border-t border-slate-400/20 p-3 ${
                      theme === "dark" ? "bg-slate-900/80" : "bg-white/85"
                    }`}
                    key={idx}
                  >
                    <input className={fieldClass} value={m.name} onChange={(e) => updateMed(idx, "name", e.target.value)} />
                    <input className={fieldClass} value={m.dose} onChange={(e) => updateMed(idx, "dose", e.target.value)} />
                    <input className={fieldClass} value={m.freq} onChange={(e) => updateMed(idx, "freq", e.target.value)} />
                    <input className={fieldClass} value={m.days} onChange={(e) => updateMed(idx, "days", e.target.value)} />
                    <button
                      className="rounded-xl bg-red-500/12 px-2.5 py-2.5 text-sm font-black text-red-700"
                      onClick={() => removeMed(idx)}
                    >
                      X
                    </button>
                  </div>
                ))}
              </div>

              <button
                className={`mt-3 w-full rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 px-4 py-3.5 text-sm font-black text-white shadow-[0_18px_40px_rgba(2,6,23,0.2)] transition hover:-translate-y-0.5 ${
                  savedFlash ? "scale-[1.01]" : ""
                }`}
                onClick={saveVitals}
              >
                Save Prescription
              </button>
            </div>
          )}

          {activeTab === "reports" && (
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-base font-black">Reports</span>
                <button
                  className={`rounded-xl border px-3 py-2 text-xs font-black transition hover:-translate-y-0.5 ${
                    theme === "dark"
                      ? "border-slate-400/25 bg-slate-800/80 text-slate-100"
                      : "border-slate-400/30 bg-white/70 text-slate-900"
                  }`}
                  onClick={uploadReport}
                >
                  Upload Report
                </button>
              </div>

              <div className="grid gap-2.5">
                {reports.map((r, idx) => (
                  <div
                    className={`flex items-center justify-between rounded-2xl border p-3 ${
                      theme === "dark"
                        ? "border-slate-400/25 bg-slate-900/80"
                        : "border-slate-400/25 bg-white/85"
                    }`}
                    key={idx}
                  >
                    <div>
                      <div className="font-black">{r.name}</div>
                      <div className={`mt-1 text-xs font-bold ${muted}`}>{r.date}</div>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-1.5 text-xs font-black ${
                        r.status === "Uploaded"
                          ? "border-green-500/25 bg-green-500/10 text-green-700"
                          : "border-amber-500/25 bg-amber-500/10 text-amber-700"
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>

              <button
                className={`mt-3 w-full rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 px-4 py-3.5 text-sm font-black text-white shadow-[0_18px_40px_rgba(2,6,23,0.2)] transition hover:-translate-y-0.5 ${
                  savedFlash ? "scale-[1.01]" : ""
                }`}
                onClick={saveVitals}
              >
                Save Reports
              </button>
            </div>
          )}
=======
  const savePrescriptionToBackend = async () => {
    try {
      setError("");
      setSaving(true);

      await api.post(`/doctor/patients/${id}/medicines`, {
        items: prescription
          .filter((m) => (m.name || "").trim())
          .map((m) => ({
            name: m.name,
            dose: m.dose,
            frequency: m.frequency,
            duration_days: m.duration,
            route: m.route || null,
          })),
      });

      flashSaved();
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || "Failed to save prescription");
    } finally {
      setSaving(false);
    }
  };

  const stopMedicine = async (medicineId) => {
    try {
      setError("");
      setSaving(true);
      await api.patch(`/doctor/patients/${id}/medicines/${medicineId}`, { status: "STOPPED" });
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || "Failed to update medicine");
    } finally {
      setSaving(false);
    }
  };

  const uploadReport = () => fileInputRef.current?.click();

  const onFileSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fd = new FormData();
    fd.append("reportFile", file);
    fd.append("title", file.name);

    try {
      setError("");
      setSaving(true);

      const res = await api.post(`/doctor/patients/${id}/reports`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const newReport = res?.data?.report;
      if (newReport)
        setReports((prev) => [
          {
            ...newReport,
            file_url: newReport.file_url ? resolveFileUrl(newReport.file_url) : newReport.file_url,
            url: newReport.url ? resolveFileUrl(newReport.url) : newReport.url,
          },
          ...prev,
        ]);
      else await load();

      flashSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Report upload failed");
    } finally {
      setSaving(false);
      e.target.value = "";
    }
  };

  // ---- Tabs ----
  const tabs = [
    { id: "vitals", label: "Vitals", icon: <MonitorHeartIcon /> },
    { id: "diagnosis", label: "Diagnosis", icon: <HealingIcon /> },
    { id: "prescription", label: "Prescription", icon: <MedicationIcon /> },
    { id: "reports", label: "Reports", icon: <DescriptionIcon /> },
  ];

  // ✅ Tailwind-safe (no dynamic class strings)
  const tabActiveClassesCritical =
    "bg-gradient-to-r from-red-500/10 to-orange-500/10 text-red-500 border-b-2 border-red-500";
  const tabActiveClassesNormal =
    "bg-gradient-to-r from-blue-500/10 to-purple-500/10 text-blue-500 border-b-2 border-blue-500";
  const tabInactiveLight = "text-slate-600 hover:bg-slate-50";
  const tabInactiveDark = "text-slate-400 hover:bg-slate-800";

  const tabBtnClass = (tabId) => {
    const base =
      "flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold transition-all duration-300";
    if (activeTab === tabId)
      return `${base} ${isCritical ? tabActiveClassesCritical : tabActiveClassesNormal}`;
    return `${base} ${isLight ? tabInactiveLight : tabInactiveDark}`;
  };

  // ---- Render states ----
  if (loading) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${
          isLight ? "bg-slate-50 text-slate-700" : "bg-slate-950 text-slate-200"
        }`}
      >
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 rounded-full border-4 border-slate-300 border-t-transparent animate-spin" />
          <div className="text-sm font-bold">Loading patient...</div>
>>>>>>> e84b959d710b71cd77ad73b9d03552bb9ee5fa87
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center p-6 ${
          isLight ? "bg-slate-50 text-slate-700" : "bg-slate-950 text-slate-200"
        }`}
      >
        <div className={`max-w-lg w-full rounded-2xl border p-6 ${isLight ? "bg-white/80 border-slate-200" : "bg-slate-900/80 border-slate-700"}`}>
          <div className="text-lg font-bold mb-2">Patient not found</div>
          <div className="text-sm mb-4">
            {error || "No patient data returned from backend."}
          </div>
          <div className="flex gap-2">
            <button
              onClick={back}
              className={`px-4 py-2 rounded-xl font-bold ${isLight ? "bg-slate-900 text-white" : "bg-white text-slate-900"}`}
            >
              Back to Dashboard
            </button>
            <button
              onClick={load}
              className={`px-4 py-2 rounded-xl font-bold border ${isLight ? "border-slate-200 bg-white" : "border-slate-700 bg-slate-800"}`}
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative min-h-screen overflow-hidden ${
        isLight
          ? "bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100"
          : "bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950"
      }`}
    >
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob" />
        <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000" />
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000" />
      </div>

      {/* Main Content */}
      <div
        className={`relative z-10 min-h-screen p-4 lg:p-6 transition-opacity duration-700 ${
          isPageLoaded ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="mx-auto max-w-[1400px]">
          {/* Back + Refresh */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <button
              onClick={back}
              className={`group flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-all duration-300 hover:-translate-x-1 hover:shadow-lg ${
                isLight
                  ? "border-slate-200 bg-white/90 text-slate-700 hover:bg-white"
                  : "border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-800"
              }`}
            >
              <ArrowBackIcon sx={{ fontSize: 18 }} className="group-hover:-translate-x-1 transition-transform" />
              Back to Dashboard
            </button>

            <button
              onClick={load}
              disabled={loading || saving}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-all duration-300 hover:shadow-lg disabled:opacity-60 ${
                isLight
                  ? "border-slate-200 bg-white/90 text-slate-700 hover:bg-white"
                  : "border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-800"
              }`}
              title="Refresh"
            >
              <SyncIcon sx={{ fontSize: 18 }} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          {error ? (
            <div
              className={`mb-4 rounded-xl border px-4 py-3 text-sm font-bold ${
                isLight ? "bg-red-50 border-red-200 text-red-600" : "bg-red-900/20 border-red-800 text-red-300"
              }`}
            >
              {error}
            </div>
          ) : null}

          {/* Patient Header */}
          <div
            className={`mb-6 rounded-2xl border shadow-2xl backdrop-blur-xl overflow-hidden ${
              isLight ? "bg-white/95 border-slate-200" : "bg-slate-900/95 border-slate-700"
            }`}
          >
            <div className={`p-6 border-b ${isLight ? "border-slate-200" : "border-slate-700"}`}>
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative group">
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-md" />
                    <div
                      className={`relative w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold ${
                        isCritical
                          ? "bg-gradient-to-r from-red-500 to-orange-500"
                          : "bg-gradient-to-r from-emerald-500 to-green-500"
                      } text-white`}
                    >
                      👤
                    </div>
                  </div>

                  <div>
                    <h1 className="text-2xl lg:text-3xl font-bold flex items-center gap-2">
                      <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                        {patient.name || "Unnamed Patient"}
                      </span>
                      {isCritical ? (
                        <WarningIcon sx={{ fontSize: 20, color: "#ef4444" }} />
                      ) : (
                        <CheckCircleIcon sx={{ fontSize: 20, color: "#10b981" }} />
                      )}
                    </h1>
                    <p className={`text-sm ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                      Patient ID: {patient.id}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span
                    className={`px-4 py-2 rounded-xl text-xs font-bold ${
                      isCritical
                        ? "bg-gradient-to-r from-red-500 to-orange-500 text-white"
                        : "bg-gradient-to-r from-emerald-500 to-green-500 text-white"
                    }`}
                  >
                    {patient.status || "STABLE"}
                  </span>
                  <span
                    className={`px-4 py-2 rounded-xl text-xs font-bold ${
                      isLight ? "bg-slate-100 text-slate-700" : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {patient.caseType || "GREEN CASE"}
                  </span>
                </div>
              </div>

              {/* Info Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mt-6">
                <div className={`p-3 rounded-xl ${isLight ? "bg-slate-50" : "bg-slate-800/50"}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <CalendarTodayIcon sx={{ fontSize: 14, color: "#3b82f6" }} />
                    <span className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Age</span>
                  </div>
                  <span className="text-sm font-bold">{patient.age ?? "—"} years</span>
                </div>

                <div className={`p-3 rounded-xl ${isLight ? "bg-slate-50" : "bg-slate-800/50"}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <WcIcon sx={{ fontSize: 14, color: "#8b5cf6" }} />
                    <span className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Gender</span>
                  </div>
                  <span className="text-sm font-bold">{patient.gender ?? "—"}</span>
                </div>

                <div className={`p-3 rounded-xl ${isLight ? "bg-slate-50" : "bg-slate-800/50"}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <BedIcon sx={{ fontSize: 14, color: "#10b981" }} />
                    <span className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Ward - Bed</span>
                  </div>
                  <span className="text-sm font-bold">
                    {patient.ward || "—"} • {patient.bed || "—"}
                  </span>
                </div>

                <div className={`p-3 rounded-xl ${isLight ? "bg-slate-50" : "bg-slate-800/50"}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <AccessTimeIcon sx={{ fontSize: 14, color: "#f97316" }} />
                    <span className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Admission</span>
                  </div>
                  <span className="text-sm font-bold">
                    {patient.admissionTime ||
                      fmtDateTime(patient.createdAt)}
                  </span>
                </div>

                <div className={`p-3 rounded-xl ${isLight ? "bg-slate-50" : "bg-slate-800/50"}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <LocalHospitalIcon sx={{ fontSize: 14, color: "#ef4444" }} />
                    <span className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Doctor</span>
                  </div>
                  <span className="text-sm font-bold">{patient.doctor || patient.doctorName || "—"}</span>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className={`flex border-b ${isLight ? "border-slate-200" : "border-slate-700"}`}>
              {tabs.map((tab) => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={tabBtnClass(tab.id)}>
                  {React.cloneElement(tab.icon, { sx: { fontSize: 18 } })}
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="p-6">
              {/* Vitals Tab */}
              {activeTab === "vitals" && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="group">
                      <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                        <MonitorHeartIcon sx={{ fontSize: 14 }} />
                        Blood Pressure (mmHg)
                      </label>
                      <input
                        value={vitals.bp}
                        onChange={(e) => setVitals({ ...vitals, bp: e.target.value })}
                        placeholder="120/80"
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 focus:ring-2 ${
                          isLight ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20" : "bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white"
                        }`}
                      />
                    </div>

                    <div className="group">
                      <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                        <FavoriteIcon sx={{ fontSize: 14 }} />
                        Pulse Rate (bpm)
                      </label>
                      <input
                        value={vitals.pulse}
                        onChange={(e) => setVitals({ ...vitals, pulse: e.target.value })}
                        placeholder="72"
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 focus:ring-2 ${
                          isLight ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20" : "bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white"
                        }`}
                      />
                    </div>

                    <div className="group">
                      <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                        <AirIcon sx={{ fontSize: 14 }} />
                        SpO₂ (%)
                      </label>
                      <input
                        value={vitals.spo2}
                        onChange={(e) => setVitals({ ...vitals, spo2: e.target.value })}
                        placeholder="98"
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 focus:ring-2 ${
                          isLight ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20" : "bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white"
                        }`}
                      />
                    </div>

                    <div className="group">
                      <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                        <ThermostatIcon sx={{ fontSize: 14 }} />
                        Temperature (°C)
                      </label>
                      <input
                        value={vitals.temp}
                        onChange={(e) => setVitals({ ...vitals, temp: e.target.value })}
                        placeholder="37.0"
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 focus:ring-2 ${
                          isLight ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20" : "bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white"
                        }`}
                      />
                    </div>

                    <div className="group">
                      <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                        <OpacityIcon sx={{ fontSize: 14 }} />
                        Respiratory Rate (/min)
                      </label>
                      <input
                        value={vitals.respiratory}
                        onChange={(e) => setVitals({ ...vitals, respiratory: e.target.value })}
                        placeholder="16"
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 focus:ring-2 ${
                          isLight ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20" : "bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white"
                        }`}
                      />
                    </div>

                    <div className="group">
                      <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                        <BloodtypeIcon sx={{ fontSize: 14 }} />
                        Blood Glucose (mg/dL)
                      </label>
                      <input
                        value={vitals.bloodGlucose}
                        onChange={(e) => setVitals({ ...vitals, bloodGlucose: e.target.value })}
                        placeholder="100"
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 focus:ring-2 ${
                          isLight ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20" : "bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white"
                        }`}
                      />
                    </div>

                    <div className="group md:col-span-2 lg:col-span-3">
                      <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                        <HealingIcon sx={{ fontSize: 14 }} />
                        Diagnosis
                      </label>
                      <input
                        value={vitals.diagnosis}
                        onChange={(e) => setVitals({ ...vitals, diagnosis: e.target.value })}
                        placeholder="Diagnosis"
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 focus:ring-2 ${
                          isLight ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20" : "bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white"
                        }`}
                      />
                    </div>

                    <div className="group md:col-span-2 lg:col-span-3">
                      <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                        <DescriptionIcon sx={{ fontSize: 14 }} />
                        Notes
                      </label>
                      <textarea
                        value={vitals.notes}
                        onChange={(e) => setVitals({ ...vitals, notes: e.target.value })}
                        rows={4}
                        placeholder="Notes"
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 focus:ring-2 resize-none ${
                          isLight ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20" : "bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white"
                        }`}
                      />
                    </div>
                  </div>

                  <div className={`p-4 rounded-xl ${isLight ? "bg-blue-50" : "bg-blue-900/20"}`}>
                    <div className="flex items-start gap-3">
                      <SyncIcon sx={{ fontSize: 20, color: "#3b82f6" }} className="animate-spin-slow" />
                      <div>
                        <h4 className="text-sm font-bold text-blue-500">Live Sync Active</h4>
                        <p className={`text-xs mt-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                          All vital updates are instantly synchronized to patient's relatives through the mobile app.
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={saveVitalsToBackend}
                    disabled={saving}
                    className={`flex items-center justify-center gap-2 w-full lg:w-auto px-8 py-3 rounded-xl font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed ${
                      isCritical ? "bg-gradient-to-r from-red-500 to-orange-500 hover:shadow-red-500/30" : "bg-gradient-to-r from-blue-500 to-purple-500 hover:shadow-blue-500/30"
                    }`}
                  >
                    <SaveIcon sx={{ fontSize: 18 }} />
                    {saving ? "Saving..." : saveSuccess ? "Saved!" : "Save Vitals & Sync"}
                  </button>

                  {vitalsHistory?.length > 0 ? (
                    <div className={`rounded-xl border p-4 ${isLight ? "border-slate-200 bg-white" : "border-slate-700 bg-slate-900"}`}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="text-sm font-bold">Recent Vitals</div>
                        <div className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Showing latest first</div>
                      </div>

                      <div className="space-y-2">
                        {vitalsHistory.map((v, idx) => (
                          <div
                            key={v.id || `${v.createdAt || v.recorded_at || idx}`}
                            className={`flex items-start justify-between gap-3 rounded-lg border px-3 py-2 ${
                              isLight ? "border-slate-200 bg-slate-50" : "border-slate-700 bg-slate-800/40"
                            }`}
                          >
                            <div>
                              <div className="text-xs font-bold">
                                BP {v.bp_systolic || "—"}/{v.bp_diastolic || "—"} • Pulse {v.pulse || "—"} • SpO₂ {v.spo2 || "—"} • Temp {v.temperature_c || "—"}
                              </div>
                              <div className={`text-xs mt-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                                {v.diagnosis || "—"}
                              </div>
                            </div>
                            <div className={`text-xs whitespace-nowrap ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                              {fmtDateTime(v.recorded_at || v.createdAt || Date.now())}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Diagnosis Tab */}
              {activeTab === "diagnosis" && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="group">
                    <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                      <HealingIcon sx={{ fontSize: 14 }} />
                      Chief Complaint
                    </label>
                    <input
                      value={diagnosis.chiefComplaint}
                      onChange={(e) => setDiagnosis({ ...diagnosis, chiefComplaint: e.target.value })}
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 focus:ring-2 ${
                        isLight ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20" : "bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white"
                      }`}
                    />
                  </div>

                  <div className="group">
                    <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                      <LocalHospitalIcon sx={{ fontSize: 14 }} />
                      Provisional Diagnosis
                    </label>
                    <input
                      value={diagnosis.provisionalDiagnosis}
                      onChange={(e) => setDiagnosis({ ...diagnosis, provisionalDiagnosis: e.target.value })}
                      placeholder="Optional"
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 focus:ring-2 ${
                        isLight ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20" : "bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white"
                      }`}
                    />
                  </div>

                  <div className="group">
                    <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                      <DescriptionIcon sx={{ fontSize: 14 }} />
                      Investigations
                    </label>
                    <input
                      value={diagnosis.investigations}
                      onChange={(e) => setDiagnosis({ ...diagnosis, investigations: e.target.value })}
                      placeholder="Optional"
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 focus:ring-2 ${
                        isLight ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20" : "bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white"
                      }`}
                    />
                  </div>

                  <div className="group">
                    <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                      <HealingIcon sx={{ fontSize: 14 }} />
                      Clinical Notes
                    </label>
                    <textarea
                      value={diagnosis.notes}
                      onChange={(e) => setDiagnosis({ ...diagnosis, notes: e.target.value })}
                      rows={6}
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all duration-300 focus:ring-2 resize-none ${
                        isLight ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20" : "bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white"
                      }`}
                    />
                  </div>

                  <button
                    onClick={saveDiagnosisToBackend}
                    disabled={saving}
                    className={`flex items-center justify-center gap-2 w-full lg:w-auto px-8 py-3 rounded-xl font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed ${
                      isCritical ? "bg-gradient-to-r from-red-500 to-orange-500 hover:shadow-red-500/30" : "bg-gradient-to-r from-blue-500 to-purple-500 hover:shadow-blue-500/30"
                    }`}
                  >
                    <SaveIcon sx={{ fontSize: 18 }} />
                    {saving ? "Saving..." : saveSuccess ? "Saved!" : "Save Diagnosis"}
                  </button>
                </div>
              )}

              {/* Prescription Tab */}
              {activeTab === "prescription" && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-sm font-bold">Current Prescriptions</h3>

                    <button
                      onClick={addMedicine}
                      type="button"
                      className="flex items-center gap-1 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs font-bold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                    >
                      <AddIcon sx={{ fontSize: 16 }} />
                      Add Medicine
                    </button>
                  </div>

                  <div className="space-y-3">
                    {prescription.map((med, idx) => (
                      <div
                        key={med.id || idx}
                        className={`p-4 rounded-xl border ${isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/50 border-slate-700"}`}
                      >
                        <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-center">
                          <input
                            value={med.name}
                            onChange={(e) => updateMed(idx, "name", e.target.value)}
                            placeholder="Medicine name"
                            className={`md:col-span-2 px-3 py-2 rounded-lg text-sm border ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700 text-white"}`}
                          />
                          <input
                            value={med.dose}
                            onChange={(e) => updateMed(idx, "dose", e.target.value)}
                            placeholder="Dose"
                            className={`px-3 py-2 rounded-lg text-sm border ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700 text-white"}`}
                          />
                          <input
                            value={med.frequency}
                            onChange={(e) => updateMed(idx, "frequency", e.target.value)}
                            placeholder="Frequency"
                            className={`px-3 py-2 rounded-lg text-sm border ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700 text-white"}`}
                          />
                          <input
                            value={med.duration}
                            onChange={(e) => updateMed(idx, "duration", e.target.value)}
                            placeholder="Days"
                            className={`px-3 py-2 rounded-lg text-sm border ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700 text-white"}`}
                          />

                          {med.id ? (
                            <button
                              onClick={() => stopMedicine(med.id)}
                              disabled={saving}
                              className="px-3 py-2 rounded-lg bg-red-500/20 text-red-500 hover:bg-red-500/30 transition-colors text-sm font-bold disabled:opacity-60"
                            >
                              Stop
                            </button>
                          ) : (
                            <button
                              onClick={() => removeMed(idx)}
                              type="button"
                              className="flex items-center justify-center p-2 rounded-lg bg-red-500/20 text-red-500 hover:bg-red-500/30 transition-colors"
                            >
                              <DeleteIcon sx={{ fontSize: 18 }} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={savePrescriptionToBackend}
                    disabled={saving}
                    className={`flex items-center justify-center gap-2 w-full lg:w-auto px-8 py-3 rounded-xl font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed ${
                      isCritical ? "bg-gradient-to-r from-red-500 to-orange-500 hover:shadow-red-500/30" : "bg-gradient-to-r from-blue-500 to-purple-500 hover:shadow-blue-500/30"
                    }`}
                  >
                    <SaveIcon sx={{ fontSize: 18 }} />
                    {saving ? "Saving..." : saveSuccess ? "Saved!" : "Save Prescription"}
                  </button>
                </div>
              )}

              {/* Reports Tab */}
              {activeTab === "reports" && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-sm font-bold">Patient Reports</h3>

                    <button
                      onClick={uploadReport}
                      disabled={saving}
                      type="button"
                      className="flex items-center gap-1 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white text-xs font-bold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60"
                    >
                      <UploadIcon sx={{ fontSize: 16 }} />
                      {saving ? "Uploading..." : "Upload Report"}
                    </button>
                  </div>

                  <div className="space-y-3">
                    {reports.map((r, idx) => {
                      const href = r.file_url || r.url || "#";
                      const title = r.title || r.name || "Report";
                      const dt = fmtDateTime(r.createdAt || r.created_at);

                      return (
                        <a
                          key={r.id || idx}
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => {
                            if (!(r.file_url || r.url)) e.preventDefault();
                          }}
                          className={`flex items-center justify-between p-4 rounded-xl border transition ${
                            isLight ? "bg-slate-50 border-slate-200 hover:bg-white" : "bg-slate-800/50 border-slate-700 hover:bg-slate-800"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <DescriptionIcon sx={{ fontSize: 20, color: "#3b82f6" }} />
                            <div>
                              <p className="text-sm font-bold">{title}</p>
                              <p className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>{dt}</p>
                            </div>
                          </div>
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-500">
                            View
                          </span>
                        </a>
                      );
                    })}
                    {reports.length === 0 ? (
                      <div className={`text-sm ${isLight ? "text-slate-600" : "text-slate-400"}`}>No reports yet.</div>
                    ) : null}
                  </div>

                  <input ref={fileInputRef} type="file" accept="application/pdf,image/*" className="hidden" onChange={onFileSelected} />
                </div>
              )}
            </div>
          </div>

          {/* Last Updated */}
          <div className={`mt-4 flex items-center justify-end gap-2 text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>
            <AccessTimeIcon sx={{ fontSize: 12 }} />
            Last updated:{" "}
            {vitalsHistory?.[0]?.recorded_at || vitalsHistory?.[0]?.createdAt
              ? fmtDateTime(vitalsHistory[0].recorded_at || vitalsHistory[0].createdAt)
              : "—"}
          </div>
        </div>
      </div>

      {/* Animations */}
      <style>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .animate-blob { animation: blob 7s infinite; }
        .animation-delay-2000 { animation-delay: 2s; }
        .animation-delay-4000 { animation-delay: 4s; }
        .animate-fadeIn { animation: fadeIn 0.5s ease-out; }

        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .animate-spin-slow { animation: spin 3s linear infinite; }
      `}</style>
    </div>
  );
}
