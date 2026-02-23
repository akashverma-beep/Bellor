// client/src/pages/DoctorDashboard/PatientDetails.jsx
// PatientDetails.jsx - Professional Edition (Backend ONLY, no dummy data)
import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../../utils/api";
import { applyTheme, getStoredTheme, setStoredTheme } from "../../utils/theme";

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
import ScienceIcon from "@mui/icons-material/Science";
import WcIcon from "@mui/icons-material/Wc";
import BedIcon from "@mui/icons-material/Bed";
import MedicationIcon from "@mui/icons-material/Medication";
import HealingIcon from "@mui/icons-material/Healing";
import DescriptionIcon from "@mui/icons-material/Description";
import UploadIcon from "@mui/icons-material/Upload";
import SaveIcon from "@mui/icons-material/Save";
import AddIcon from "@mui/icons-material/Add";
import SyncIcon from "@mui/icons-material/Sync";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import BloodtypeIcon from "@mui/icons-material/Bloodtype";

export default function PatientDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();
  const fileInputRef = useRef(null);

  // theme
  const [theme, setTheme] = useState(() => getStoredTheme());
  const [isPageLoaded, setIsPageLoaded] = useState(false);

  // UI state
  const [activeTab, setActiveTab] = useState("vitals"); // vitals | diagnosis | prescription | reports
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState("");

  // patient from navigation (optional) - will be replaced by backend load
  const passedPatient = location?.state?.patient || null;

  // backend state
  const [patient, setPatient] = useState(passedPatient);
  const [vitalsHistory, setVitalsHistory] = useState([]);
  const [prescription, setPrescription] = useState([]);
  const [reports, setReports] = useState([]);

  // Medicine Picker (inside this page)
  const [showMedPicker, setShowMedPicker] = useState(false);
  const [medQ, setMedQ] = useState("");
  const [medItems, setMedItems] = useState([]);
  const [medSelected, setMedSelected] = useState(null);
  const [medLoading, setMedLoading] = useState(false);
  const [medSaving, setMedSaving] = useState(false);
  const [medDose, setMedDose] = useState("");
  const [medFrequency, setMedFrequency] = useState("1-0-1");
  const [medDurationDays, setMedDurationDays] = useState(5);
  const [medInstructions, setMedInstructions] = useState("After food");
  const [medSkipAutoFetch, setMedSkipAutoFetch] = useState(false);
  const isEditingMed = medSkipAutoFetch && !!medSelected;
  const doseOptions = ["250mg", "500mg", "650mg", "1g"];
  const freqOptions = ["1-0-1", "1-1-1", "0-0-1", "SOS"];
  const durationOptions = ["3", "5", "7", "10", "14"];
  const instructionOptions = ["After food", "Before food", "Empty stomach", "At bedtime"];
  const apiOrigin = (api?.defaults?.baseURL || "").replace(/\/api$/, "") || "";

  const activeMeds = React.useMemo(() => {
    return [...prescription]
      .filter((m) => String(m.status || "").toUpperCase() !== "STOPPED")
      .sort((a, b) => new Date(b.updatedAt || b.start_date || 0) - new Date(a.updatedAt || a.start_date || 0));
  }, [prescription]);

  const stoppedMeds = React.useMemo(() => {
    return [...prescription]
      .filter((m) => String(m.status || "").toUpperCase() === "STOPPED")
      .sort((a, b) => new Date(b.updatedAt || b.start_date || 0) - new Date(a.updatedAt || a.start_date || 0));
  }, [prescription]);

  const hasReportData = React.useCallback((v) => {
    const fields = [
      v.bp_systolic,
      v.bp_diastolic,
      v.pulse,
      v.spo2,
      v.temperature_c,
      v.respiratory_rate,
      v.blood_glucose,
      v.diagnosis,
      v.notes,
    ];
    return fields.some((val) => val === 0 || (val !== null && val !== undefined && String(val).trim() !== ""));
  }, []);

  const hasDiagnosisData = React.useCallback((v) => {
    const fields = [
      v.chief_complaint ?? v.chiefComplaint,
      v.provisional_diagnosis ?? v.provisionalDiagnosis,
      v.investigations,
      v.clinical_notes ?? v.clinicalNotes,
    ];
    return fields.some((val) => val === 0 || (val !== null && val !== undefined && String(val).trim() !== ""));
  }, []);

  const recentVitals = React.useMemo(() => vitalsHistory.filter(hasReportData), [vitalsHistory, hasReportData]);
  const recentDiagnoses = React.useMemo(() => vitalsHistory.filter(hasDiagnosisData), [vitalsHistory, hasDiagnosisData]);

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

  const resetForms = React.useCallback(() => {
    setVitals({
      bp: "",
      pulse: "",
      spo2: "",
      temp: "",
      respiratory: "",
      bloodGlucose: "",
      diagnosis: "",
      notes: "",
    });
    setDiagnosis({
      chiefComplaint: "",
      notes: "",
      provisionalDiagnosis: "",
      investigations: "",
    });
  }, []);

  useEffect(() => {
    const t = getStoredTheme();
    setTheme(t);
    applyTheme(t);
    setIsPageLoaded(true);
  }, []);

  useEffect(() => {
    setStoredTheme(theme);
  }, [theme]);

  const back = () => navigate("/doctor-dashboard");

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
      const meds = (res?.data?.medicines || []).map((m) => {
        const master = m.medicine || {};
        return {
          id: m.id,
          medicine_id: m.medicine_id || m.medicineId || master.id || null,
          medicine: master, // keep full master for edit preview
          name:
            m.name ||
            m.brand_name ||
            m.brandName ||
            m.generic_name ||
            m.genericName ||
            master.brand_name ||
            master.generic_name ||
            master.name ||
            "",
          brand_name: m.brand_name || master.brand_name || "",
          generic_name: m.generic_name || master.generic_name || "",
          composition: m.composition || master.composition || "",
          form: m.form || master.form || "",
          strength: m.strength || master.strength || "",
          route: m.route || master.route || m.form || master.form || "",
          dose: m.dose || "",
          frequency: m.frequency || "",
          duration: m.duration_days ?? m.durationDays ?? m.duration ?? "",
          status: m.status || "",
          instructions: m.instructions || master.instructions || "",
        };
      });
      const reps = res?.data?.reports || [];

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
          diagnosis: "",
          notes: "",
        }));

        setDiagnosis((prev) => ({
          ...prev,
          chiefComplaint: "",
          provisionalDiagnosis: "",
          investigations: "",
          notes: "",
        }));
      } else {
        setVitals((prev) => ({
          ...prev,
          diagnosis: "",
          notes: "",
        }));
        setDiagnosis((prev) => ({
          ...prev,
          chiefComplaint: "",
          provisionalDiagnosis: "",
          investigations: "",
          notes: "",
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
  const fmtDateTime = (dt) =>
    dt
      ? new Date(dt).toLocaleString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";

  // ---- Backend actions ----
  const saveVitalsToBackend = async () => {
    try {
      setError("");
      setSaving(true);

      const [sys, dia] = String(vitals.bp || "")
        .split("/")
        .map((v) => (v ? Number(v.trim()) : null));

      await api.post(`/doctor/patients/${id}/vitals`, {
        bp_systolic: sys || null,
        bp_diastolic: dia || null,
        pulse: vitals.pulse || null,
        spo2: vitals.spo2 || null,
        temperature_c: vitals.temp || null,
        respiratory_rate: vitals.respiratory || null,
        blood_glucose: vitals.bloodGlucose || null,
        diagnosis: vitals.diagnosis || null,
        chief_complaint: diagnosis.chiefComplaint || null,
        provisional_diagnosis: diagnosis.provisionalDiagnosis || null,
        investigations: diagnosis.investigations || null,
        clinical_notes: diagnosis.notes || null,
        // camelCase fallbacks for backend compatibility
        chiefComplaint: diagnosis.chiefComplaint || null,
        provisionalDiagnosis: diagnosis.provisionalDiagnosis || null,
        clinicalNotes: diagnosis.notes || null,
        notes: vitals.notes || null,
      });

      flashSaved();
      await load();
      resetForms();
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

  // ---- Medicine Picker (Backend medicines master) ----
  const openMedPicker = () => {
    setShowMedPicker(true);
    setMedQ("");
    setMedSelected(null);
    setMedItems([]);
    setMedDose("");
    setMedFrequency("1-0-1");
    setMedDurationDays(5);
    setMedInstructions("After food");
    setMedSkipAutoFetch(false);
  };

  const closeMedPicker = () => {
    setShowMedPicker(false);
    setMedSelected(null);
  };

  const editMedicine = (med) => {
    setShowMedPicker(true);
    setMedSkipAutoFetch(true); // don't auto-load entire list when editing
    setMedItems([med]);
    setMedSelected(med);
    setMedQ(med.name || med.brand_name || "");
    setMedDose(med.dose || "");
    setMedFrequency(med.frequency || "1-0-1");
    setMedDurationDays(med.duration ?? med.durationDays ?? med.duration_days ?? 0);
    setMedInstructions(med.instructions || "After food");
  };

  const fetchMedicines = async (q) => {
    try {
      setMedLoading(true);
      const res = await api.get(`/medicine`, {
        params: { q: String(q || "").trim(), limit: 30, offset: 0 },
      });
      setMedItems(res?.data?.items || []);
    } catch (e) {
      setMedItems([]);
      setError(e?.response?.data?.message || "Failed to load medicines");
    } finally {
      setMedLoading(false);
    }
  };

  useEffect(() => {
    if (!showMedPicker) return;
    if (medSkipAutoFetch) return;
    // initial load
    fetchMedicines("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMedPicker, medSkipAutoFetch]);

  useEffect(() => {
    if (!showMedPicker) return;
    if (medSkipAutoFetch) return;
    const t = setTimeout(() => fetchMedicines(medQ), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [medQ, showMedPicker, medSkipAutoFetch]);

  const addSelectedMedicineToBackend = async () => {
    if (!medSelected) return;
    try {
      setError("");
      setMedSaving(true);

      // If editing, replace the full prescription list to avoid duplicates
      if (isEditingMed) {
        const updatedList = prescription.map((m) =>
          m.id === medSelected.id
            ? {
                ...m,
                dose: medDose,
                frequency: medFrequency,
                duration: Number(medDurationDays || 0),
                duration_days: Number(medDurationDays || 0),
                durationDays: Number(medDurationDays || 0),
                instructions: medInstructions,
                medicine_id: m.medicine_id || m.medicineId || m.medicine?.id || medSelected.id || null,
                medicineId: m.medicine_id || m.medicineId || m.medicine?.id || medSelected.id || null,
              }
            : m
        );

        await api.post(`/doctor/patients/${id}/medicine`, {
          items: updatedList.map((m) => ({
            name: m.name || m.brand_name || m.generic_name || "",
            brandName: m.brand_name || m.medicine?.brand_name,
            genericName: m.generic_name || m.medicine?.generic_name,
            composition: m.composition || m.medicine?.composition,
            form: m.form || m.medicine?.form,
            strength: m.strength || m.medicine?.strength,
            route: m.route || m.medicine?.route,
            dose: m.dose || "",
            frequency: m.frequency || "",
            duration_days: m.duration_days ?? m.durationDays ?? m.duration ?? 0,
            instructions: m.instructions || m.medicine?.instructions || "",
            medicineId: m.medicineId || m.medicine_id || m.medicine?.id || null,
            medicine_id: m.medicineId || m.medicine_id || m.medicine?.id || null,
          })),
        });
      } else {
        // Send both camelCase + snake_case for maximum backend compatibility
        await api.post(`/doctor/patients/${id}/medicine`, {
          medicineId: medSelected.id,
          medicine_id: medSelected.id,

          // snapshot fields (optional)
          brandName: medSelected.brand_name,
          genericName: medSelected.generic_name,
          composition: medSelected.composition,
          form: medSelected.form,
          strength: medSelected.strength,
          route: medSelected.route,

          // prescription
          dose: medDose,
          frequency: medFrequency,
          durationDays: Number(medDurationDays || 0),
          duration_days: Number(medDurationDays || 0),
          instructions: medInstructions,
        });
      }

      flashSaved();
      closeMedPicker();
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || "Failed to add medicine");
    } finally {
      setMedSaving(false);
    }
  };

  const stopMedicine = async (medicineId) => {
    try {
      setError("");
      setSaving(true);
      await api.patch(`/doctor/patients/${id}/medicine/${medicineId}`, { status: "STOPPED" });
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
      if (newReport) setReports((prev) => [newReport, ...prev]);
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
    { id: "vitals", label: "Vitals", icon: <MonitorHeartIcon />, iconColor: isLight ? "#2563eb" : "#60a5fa" },
    { id: "diagnosis", label: "Diagnosis", icon: <HealingIcon />, iconColor: isLight ? "#7c3aed" : "#a78bfa" },
    { id: "prescription", label: "Prescription", icon: <MedicationIcon />, iconColor: isLight ? "#059669" : "#34d399" },
    { id: "reports", label: "Reports", icon: <DescriptionIcon />, iconColor: isLight ? "#f59e0b" : "#fbbf24" },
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
        Loading patient...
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
        <div className="max-w-lg w-full rounded-2xl border p-6 bg-white/80">
          <div className="text-lg font-bold mb-2">Patient not found</div>
          <div className="text-sm mb-4">
            {error || "No patient data returned from backend."}
          </div>
          <button
            onClick={back}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold"
          >
            Back to Dashboard
          </button>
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
          {/* Back Button */}
          <button
            onClick={back}
            className={`group mb-4 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-all duration-300 hover:-translate-x-1 hover:shadow-lg ${
              isLight
                ? "border-slate-200 bg-white/90 text-slate-700 hover:bg-white"
                : "border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-800"
            }`}
          >
            <ArrowBackIcon sx={{ fontSize: 18 }} className="group-hover:-translate-x-1 transition-transform" />
            Back to Dashboard
          </button>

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
                        {patient.name}
                      </span>
                      {isCritical ? (
                        <WarningIcon sx={{ fontSize: 20, color: "#ef4444" }} />
                      ) : (
                        <CheckCircleIcon sx={{ fontSize: 20, color: "#10b981" }} />
                      )}
                    </h1>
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
                      (patient.createdAt ? new Date(patient.createdAt).toLocaleString() : "—")}
                  </span>
                </div>

                  <div className={`p-3 rounded-xl ${isLight ? "bg-slate-50" : "bg-slate-800/50"}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <LocalHospitalIcon sx={{ fontSize: 14, color: "#ef4444" }} />
                      <span className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Doctor</span>
                    </div>
                    <span className="text-sm font-bold">
                      {patient.doctor?.name || patient.doctorName || "—"}
                    </span>
                  </div>
                </div>
            </div>

            {/* Tabs */}
            <div className={`flex border-b ${isLight ? "border-slate-200" : "border-slate-700"}`}>
              {tabs.map((tab) => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={tabBtnClass(tab.id)}>
                  {React.cloneElement(tab.icon, { sx: { fontSize: 18, color: tab.iconColor } })}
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
                        <MonitorHeartIcon sx={{ fontSize: 14, color: isLight ? "#e11d48" : "#fb7185" }} />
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
                        <FavoriteIcon sx={{ fontSize: 14, color: isLight ? "#db2777" : "#f472b6" }} />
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
                        <AirIcon sx={{ fontSize: 14, color: isLight ? "#0284c7" : "#38bdf8" }} />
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
                        <ThermostatIcon sx={{ fontSize: 14, color: isLight ? "#f59e0b" : "#fbbf24" }} />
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
                        <OpacityIcon sx={{ fontSize: 14, color: isLight ? "#7c3aed" : "#a78bfa" }} />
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
                        <BloodtypeIcon sx={{ fontSize: 14, color: isLight ? "#0f766e" : "#2dd4bf" }} />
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
                        <HealingIcon sx={{ fontSize: 14, color: isLight ? "#059669" : "#34d399" }} />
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
                        <DescriptionIcon sx={{ fontSize: 14, color: isLight ? "#475569" : "#cbd5e1" }} />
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

                  <button
                    onClick={saveVitalsToBackend}
                    disabled={saving}
                    className={`flex items-center justify-center gap-2 w-full lg:w-auto px-8 py-3 rounded-xl font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed ${
                      isCritical ? "bg-gradient-to-r from-red-500 to-orange-500 hover:shadow-red-500/30" : "bg-gradient-to-r from-blue-500 to-purple-500 hover:shadow-blue-500/30"
                    }`}
                  >
                    <SaveIcon sx={{ fontSize: 18 }} />
                    {saving ? "Saving..." : saveSuccess ? "Saved!" : "Save Reports"}
                  </button>

                  {recentVitals?.length > 0 ? (
                    <div className={`rounded-2xl border p-4 ${isLight ? "border-slate-200 bg-white" : "border-slate-700/80 bg-slate-900/70"} shadow-lg`}>
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <p className="text-xs uppercase tracking-[0.08em] text-blue-500 font-bold">Recent Reports</p>
                          <p className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Showing latest first</p>
                        </div>
                        <DescriptionIcon sx={{ fontSize: 22, color: isCritical ? "#ef4444" : "#22c55e" }} />
                      </div>

                      <div className="space-y-3">
                        {recentVitals.map((v, idx) => {
                          const when = v.recorded_at || v.createdAt || v.updatedAt || Date.now();
                          const statusChip = { text: "Recorded", color: "bg-emerald-100 text-emerald-700" };
                          const bloodGlucose = v.blood_glucose ?? v.bloodGlucose;

                          return (
                            <div
                              key={v.id || `${when}-${idx}`}
                              className={`rounded-xl border px-4 py-3 transition-all ${
                                isLight
                                  ? "border-slate-200 bg-slate-50 hover:shadow-md"
                                  : "border-slate-700 bg-slate-800/60 hover:border-slate-500"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 flex-wrap text-sm font-semibold">
                                    <span className="flex items-center gap-1">
                                      <MonitorHeartIcon sx={{ fontSize: 14, color: "#3b82f6" }} />
                                      BP {v.bp_systolic || "—"}/{v.bp_diastolic || "—"}
                                    </span>
                                    <span className="text-slate-400">•</span>
                                    <span className="flex items-center gap-1">
                                      <FavoriteIcon sx={{ fontSize: 14, color: "#ef4444" }} />
                                      Pulse {v.pulse || "—"} bpm
                                    </span>
                                    <span className="text-slate-400">•</span>
                                    <span className="flex items-center gap-1">
                                      <AirIcon sx={{ fontSize: 14, color: "#22c55e" }} />
                                      Resp {v.respiratory_rate || "—"}/min
                                    </span>
                                    <span className="text-slate-400">•</span>
                                    <span className="flex items-center gap-1">
                                      <AirIcon sx={{ fontSize: 14, color: "#06b6d4" }} />
                                      SpO₂ {v.spo2 || "—"}%
                                    </span>
                                    <span className="text-slate-400">•</span>
                                    <span className="flex items-center gap-1">
                                      <ThermostatIcon sx={{ fontSize: 14, color: "#f59e0b" }} />
                                      Temp {v.temperature_c || "—"}°C
                                    </span>
                                    <span className="text-slate-400">•</span>
                                    <span className="flex items-center gap-1">
                                      <BloodtypeIcon sx={{ fontSize: 14, color: "#ef4444" }} />
                                      BG {bloodGlucose ?? "—"} mg/dL
                                    </span>
                                  </div>
                                  {v.diagnosis ? (
                                    <div className={`text-xs mt-1 flex items-start gap-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                                      <HealingIcon sx={{ fontSize: 14, color: "#8b5cf6" }} />
                                      <span>
                                        <span className="font-semibold">Diagnosis:</span> {v.diagnosis}
                                      </span>
                                    </div>
                                  ) : null}
                                  {v.notes ? (
                                    <div className={`text-xs mt-1 flex items-start gap-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                                      <DescriptionIcon sx={{ fontSize: 14, color: "#3b82f6" }} />
                                      <span>
                                        <span className="font-semibold">Notes:</span> {v.notes}
                                      </span>
                                    </div>
                                  ) : null}
                                </div>
                                <div className="text-right">
                                  <div className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${statusChip.color}`}>
                                    {statusChip.text}
                                  </div>
                                  <div className={`text-[11px] mt-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                                    {fmtDateTime(when)}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Diagnosis Tab */}
              {activeTab === "diagnosis" && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="group">
                    <label className={`block text-xs font-bold mb-2 flex items-center gap-1 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                      <HealingIcon sx={{ fontSize: 14, color: isLight ? "#7c3aed" : "#a78bfa" }} />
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
                      <LocalHospitalIcon sx={{ fontSize: 14, color: isLight ? "#059669" : "#34d399" }} />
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
                      <DescriptionIcon sx={{ fontSize: 14, color: isLight ? "#0284c7" : "#38bdf8" }} />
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
                      <HealingIcon sx={{ fontSize: 14, color: isLight ? "#7c3aed" : "#a78bfa" }} />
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

                  {recentDiagnoses?.length > 0 ? (
                    <div className={`rounded-2xl border p-4 ${isLight ? "border-slate-200 bg-white" : "border-slate-800 bg-slate-900/70"} shadow-lg`}>
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="text-xs uppercase tracking-[0.08em] text-purple-500 font-bold">Recent Diagnosis</p>
                          <p className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Newest first</p>
                        </div>
                        <HealingIcon sx={{ fontSize: 20, color: isCritical ? "#ef4444" : "#8b5cf6" }} />
                      </div>

                      <div className="space-y-3">
                        {recentDiagnoses.map((v, idx) => {
                          const when = v.recorded_at || v.createdAt || v.updatedAt || Date.now();
                          const chiefComplaint = v.chief_complaint ?? v.chiefComplaint ?? null;
                          const provisionalDiagnosis = v.provisional_diagnosis ?? v.provisionalDiagnosis ?? null;
                          const investigations = v.investigations ?? null;
                          const clinicalNotes = v.clinical_notes ?? v.clinicalNotes ?? null;

                          const cardBg = isLight
                            ? "bg-gradient-to-r from-purple-50 via-white to-blue-50 border-slate-200"
                            : "bg-slate-800/60 border-slate-700";

                          return (
                            <div
                              key={v.id || `${when}-${idx}`}
                              className={`rounded-xl border px-4 py-3 transition-all hover:shadow-lg ${cardBg}`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 space-y-2">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
                                    <div className={`${isLight ? "text-slate-700" : "text-slate-200"} flex items-start gap-2`}>
                                      <HealingIcon sx={{ fontSize: 16, color: "#8b5cf6" }} />
                                      <span>
                                        <span className="font-semibold">Chief Complaint: </span>
                                        {chiefComplaint || "—"}
                                      </span>
                                    </div>
                                    <div className={`${isLight ? "text-slate-700" : "text-slate-200"} flex items-start gap-2`}>
                                      <LocalHospitalIcon sx={{ fontSize: 16, color: "#10b981" }} />
                                      <span>
                                        <span className="font-semibold">Provisional Diagnosis: </span>
                                        {provisionalDiagnosis || "—"}
                                      </span>
                                    </div>
                                    <div className={`${isLight ? "text-slate-700" : "text-slate-200"} flex items-start gap-2`}>
                                      <ScienceIcon sx={{ fontSize: 16, color: "#f59e0b" }} />
                                      <span>
                                        <span className="font-semibold">Investigations: </span>
                                        {investigations || "—"}
                                      </span>
                                    </div>
                                    <div className={`${isLight ? "text-slate-700" : "text-slate-200"} flex items-start gap-2`}>
                                      <DescriptionIcon sx={{ fontSize: 16, color: "#3b82f6" }} />
                                      <span>
                                        <span className="font-semibold">Clinical Notes: </span>
                                        {clinicalNotes || "—"}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                <div className={`text-[11px] whitespace-nowrap ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                                  {fmtDateTime(when)}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Prescription Tab */}
              {activeTab === "prescription" && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-sm font-bold">Current Prescriptions</h3>

                    <button
                      onClick={openMedPicker}
                      type="button"
                      className="flex items-center gap-1 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs font-bold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                    >
                      <AddIcon sx={{ fontSize: 16 }} />
                      Add Medicine
                    </button>
                  </div>

                  <div className="space-y-3">
                    {/* Active / all prescriptions */}
                    {activeMeds.map((med, idx) => (
                      <div
                        key={med.id || idx}
                        className={`p-4 rounded-xl border ${isLight ? "bg-slate-50 border-slate-200" : "bg-slate-800/50 border-slate-700"}`}
                      >
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold truncate">{med.name || med.brand_name || med.generic_name || "—"}</p>
                              {med.status ? (
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                    String(med.status).toUpperCase() === "STOPPED"
                                      ? "bg-red-500/20 text-red-500"
                                      : "bg-emerald-500/20 text-emerald-500"
                                  }`}
                                >
                                  {String(med.status).toUpperCase()}
                                </span>
                              ) : null}
                            </div>
                            <div className={`flex flex-wrap gap-3 text-xs mt-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                              <span className="flex items-center gap-1">
                                <MedicationIcon sx={{ fontSize: 14, color: "#6366f1" }} />
                                {med.dose ? `Dose: ${med.dose}` : "Dose: —"}
                              </span>
                              <span className="flex items-center gap-1">
                                <AccessTimeIcon sx={{ fontSize: 14, color: "#f97316" }} />
                                {med.frequency ? `Freq: ${med.frequency}` : "Freq: —"}
                              </span>
                              <span className="flex items-center gap-1">
                                <SyncIcon sx={{ fontSize: 14, color: "#0ea5e9" }} />
                                {med.duration !== "" && med.duration !== null && med.duration !== undefined
                                  ? `Days: ${med.duration}`
                                  : "Days: —"}
                              </span>
                              <span className="flex items-center gap-1">
                                <DescriptionIcon sx={{ fontSize: 14, color: "#22c55e" }} />
                                {med.instructions ? `Instr: ${med.instructions}` : "Instr: —"}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {med.id && String(med.status || "").toUpperCase() !== "STOPPED" ? (
                              <button
                                onClick={() => stopMedicine(med.id)}
                                disabled={saving}
                                className="px-3 py-2 rounded-lg bg-red-500/20 text-red-500 hover:bg-red-500/30 transition-colors text-sm font-bold disabled:opacity-60"
                              >
                                Stop
                              </button>
                            ) : null}
                            <button
                              onClick={() => editMedicine(med)}
                              type="button"
                              className={`px-3 py-2 rounded-lg text-sm font-bold transition-colors ${
                                isLight
                                  ? "bg-slate-200 text-slate-700 hover:bg-slate-300"
                                  : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                              }`}
                            >
                              Edit
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}

                    {prescription.length === 0 ? (
                      <div className={`text-sm ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                        No medicines prescribed yet.
                      </div>
                    ) : null}
                  </div>

                  {/* Recent stopped within prescriptions */}
                  {stoppedMeds.length > 0 ? (
                    <div className={`mt-4 rounded-2xl border p-4 ${isLight ? "border-slate-200 bg-white" : "border-slate-700 bg-slate-900/70"} shadow`}>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-bold uppercase tracking-[0.08em] text-amber-500">Recently Stopped</p>
                        <p className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                          Sorted by latest update
                        </p>
                      </div>
                      <div className="space-y-2">
                        {stoppedMeds.map((m, idx) => (
                            <div
                              key={m.id || `stopped-${idx}`}
                              className={`rounded-xl border px-3 py-2 flex items-start justify-between gap-2 ${
                                isLight ? "border-slate-200 bg-slate-50" : "border-slate-700 bg-slate-800/60"
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-sm font-semibold truncate">{m.name || m.brand_name || m.generic_name || "—"}</div>
                                <div className={`text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                                  {[m.dose, m.frequency, m.duration].filter(Boolean).join(" • ") || "No dose/freq set"}
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-500/20 text-red-600">
                                STOPPED
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  ) : null}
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
                      const rawHref = r.file_url || r.url || "";
                      const href =
                        rawHref?.startsWith("http")
                          ? rawHref
                          : rawHref
                          ? `${apiOrigin}${rawHref}`
                          : "";
                      const title = r.title || r.name || "Report";
                      const dt = r.createdAt ? new Date(r.createdAt).toLocaleString() : "—";

                      return (
                        <a
                          key={r.id || idx}
                          href={href || "#"}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => {
                            if (!href) e.preventDefault();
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
              ? new Date(vitalsHistory[0].recorded_at || vitalsHistory[0].createdAt).toLocaleString()
              : "—"}
          </div>
        </div>
      </div>

      {/* Medicine Picker Modal (within PatientDetails.jsx) */}
      {showMedPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={closeMedPicker}
            role="button"
            tabIndex={0}
          />

          <div
            className={`relative w-full max-w-5xl rounded-2xl border shadow-2xl overflow-hidden ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700"
            }`}
          >
              <div className={`flex items-center justify-between px-5 py-4 border-b ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                <div className="text-sm font-extrabold">Select Medicine</div>
                <button
                  onClick={closeMedPicker}
                  className={`px-3 py-2 rounded-xl font-bold border ${isLight ? "border-slate-200 hover:bg-slate-50" : "border-slate-700 hover:bg-slate-800"}`}
                >
                  Close
              </button>
            </div>

            <div className="p-5">
              {!medSkipAutoFetch && (
                <div className="flex gap-3 items-center">
                  <input
                    value={medQ}
                    onChange={(e) => setMedQ(e.target.value)}
                    placeholder="Search medicine (brand / generic / composition)"
                    className={`flex-1 rounded-xl border px-4 py-3 text-sm outline-none transition focus:ring-2 ${
                      isLight
                        ? "bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20"
                        : "bg-slate-800/50 border-slate-700 text-white focus:border-blue-400 focus:ring-blue-400/20"
                    }`}
                  />
                  <button
                    onClick={() => fetchMedicines(medQ)}
                    disabled={medLoading}
                    className={`px-4 py-3 rounded-xl font-bold border transition-all ${
                      isLight ? "border-slate-200 hover:bg-slate-50" : "border-slate-700 hover:bg-slate-800"
                    } disabled:opacity-60`}
                  >
                    {medLoading ? "Searching..." : "Search"}
                  </button>
                </div>
              )}

              <div className={`mt-4 grid ${medSkipAutoFetch ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2"} gap-4`}>
                {/* List */}
                {!medSkipAutoFetch && (
                  <div className={`rounded-2xl border p-3 ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-xs font-bold">Medicines</div>
                      <div className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                        {medLoading ? "Loading..." : `${medItems.length} found`}
                      </div>
                  </div>

                  <div className="max-h-[420px] overflow-auto space-y-2 pr-1">
                    {medItems.map((m) => {
                      const active = medSelected?.id === m.id;
                      const title = m.brand_name || m.generic_name || "Name unavailable";
                      const subtitle =
                        [m.generic_name, m.composition].filter(Boolean).join(" • ") ||
                        "No composition info";
                      const meta =
                        [m.form, m.strength, m.route].filter(Boolean).join(" • ") ||
                        "No dosage info";

                      return (
                        <button
                          key={m.id || title}
                          type="button"
                          onClick={() => setMedSelected(m)}
                          className={`w-full text-left p-3 rounded-2xl border transition-all ${
                            active
                              ? isLight
                                ? "border-blue-500 bg-blue-50 shadow-sm"
                                : "border-blue-400 bg-slate-800/70 shadow-lg"
                              : isLight
                              ? "border-slate-200 hover:bg-slate-50"
                              : "border-slate-700 hover:bg-slate-800/60"
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <div
                              className={`h-10 w-10 flex items-center justify-center rounded-xl text-xs font-bold ${
                                isLight ? "bg-slate-100 text-slate-600" : "bg-slate-700 text-slate-200"
                              }`}
                            >
                              {title.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-extrabold truncate">{title}</p>
                                {m.strength ? (
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-700">
                                    {m.strength}
                                  </span>
                                ) : null}
                              </div>
                              <p className={`text-xs mt-0.5 truncate ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                                {subtitle}
                              </p>
                              <p className={`text-[11px] mt-1 ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                                {meta}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}

                    {!medLoading && medItems.length === 0 ? (
                      <div className={`text-sm p-3 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                        No medicines found.
                      </div>
                    ) : null}
                  </div>
                  </div>
                )}

                {/* Details + Prescription Fields */}
                <div className={`rounded-2xl border p-4 ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                  {!medSelected ? (
                    <div className={`text-sm ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                      Select a medicine to see details.
                    </div>
                  ) : (
                    <>
                      <div className={`mb-4 rounded-2xl border ${isLight ? "border-blue-200 bg-blue-50" : "border-blue-900/50 bg-slate-900/40"} p-4 shadow-sm`}>
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0 space-y-1">
                            <p className="text-xs uppercase tracking-[0.08em] text-blue-500 font-bold">
                              Selected Medicine
                            </p>
                            <div className="text-lg font-extrabold truncate">
                              {medSelected.brand_name ||
                                medSelected.name ||
                                medSelected.medicine?.brand_name ||
                                medSelected.medicine?.name ||
                                medSelected.medicine?.generic_name ||
                                "—"}
                            </div>
                            <div className={`text-sm ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                              {[medSelected.generic_name || medSelected.medicine?.generic_name, medSelected.composition || medSelected.medicine?.composition]
                                .filter(Boolean)
                                .join(" • ") || "No generic / composition"}
                            </div>
                            <div className={`text-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                              {[
                                medSelected.route || medSelected.medicine?.route,
                                medSelected.form || medSelected.medicine?.form,
                                medSelected.strength || medSelected.medicine?.strength,
                              ]
                                .filter(Boolean)
                                .join(" • ") || "Route not set"}
                            </div>
                          </div>

                          <div className="text-right text-[11px] text-slate-600 space-y-1">
                            <div className="font-semibold text-xs uppercase tracking-wide">Previous</div>
                            <div><span className="font-semibold">Dose:</span> {medSelected.dose || "—"}</div>
                            <div><span className="font-semibold">Freq:</span> {medSelected.frequency || "—"}</div>
                            <div><span className="font-semibold">Days:</span> {medSelected.duration ?? medSelected.durationDays ?? medSelected.duration_days ?? "—"}</div>
                            <div><span className="font-semibold">Instr:</span> {medSelected.instructions || "—"}</div>
                            {medSelected.status && (
                              <div className={`inline-block px-2 py-0.5 rounded-full font-semibold ${
                                String(medSelected.status).toUpperCase() === "STOPPED"
                                  ? "bg-red-500/20 text-red-600"
                                  : "bg-emerald-500/20 text-emerald-700"
                              }`}>
                                {String(medSelected.status).toUpperCase()}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className={`rounded-2xl border ${isLight ? "border-slate-200 bg-white" : "border-slate-700 bg-slate-800/60"} p-4 space-y-3`}>
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-extrabold">Prescription</p>
                          <p className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                            Fill the fields below and save
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {[
                          { label: "Dose", value: medDose, setter: setMedDose, placeholder: "e.g. 500mg", options: doseOptions },
                          { label: "Frequency", value: medFrequency, setter: setMedFrequency, placeholder: "e.g. 1-0-1", options: freqOptions },
                          { label: "Duration (days)", value: medDurationDays, setter: setMedDurationDays, placeholder: "5", options: durationOptions },
                          { label: "Instructions", value: medInstructions, setter: setMedInstructions, placeholder: "After food", options: instructionOptions },
                        ].map((field) => (
                          <div key={field.label} className="space-y-2">
                            <label className={`block text-xs font-bold ${isLight ? "text-slate-600" : "text-slate-300"}`}>
                              {field.label}
                            </label>
                            <input
                              value={field.value}
                              onChange={(e) => field.setter(e.target.value)}
                              placeholder={field.placeholder}
                              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${
                                isLight ? "bg-white border-slate-200" : "bg-slate-800/50 border-slate-700 text-white"
                              }`}
                            />
                            <select
                              value=""
                              onChange={(e) => {
                                if (e.target.value) field.setter(e.target.value);
                                e.target.value = "";
                              }}
                          className={`w-full rounded-xl border px-3 py-2 text-sm ${
                                isLight ? "bg-white border-slate-200" : "bg-slate-800/50 border-slate-700 text-white"
                              }`}
                            >
                              <option value="">{`Choose ${field.label.toLowerCase()}`}</option>
                              {field.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>
                        ))}
                      </div>

                        <button
                          onClick={addSelectedMedicineToBackend}
                          disabled={medSaving}
                          className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-extrabold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed bg-gradient-to-r from-blue-500 to-purple-500 hover:shadow-blue-500/30"
                        >
                          <AddIcon sx={{ fontSize: 18 }} />
                          {medSaving
                            ? "Saving..."
                            : isEditingMed
                              ? "Update Prescription"
                              : "Add to Prescription"}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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
