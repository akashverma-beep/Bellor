// AdmissionDashboard.jsx - Professional Edition
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../../utils/api";
import { applyTheme, getStoredTheme, setStoredTheme } from "../../utils/theme";

// Material UI Icons
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import PersonIcon from '@mui/icons-material/Person';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import PhoneIcon from '@mui/icons-material/Phone';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import WcIcon from '@mui/icons-material/Wc';
import BadgeIcon from '@mui/icons-material/Badge';
import AssignmentIcon from '@mui/icons-material/Assignment';
import HealingIcon from '@mui/icons-material/Healing';
import MedicationIcon from '@mui/icons-material/Medication';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import WarningIcon from '@mui/icons-material/Warning';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import FavoriteIcon from '@mui/icons-material/Favorite';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import EngineeringIcon from '@mui/icons-material/Engineering';
import EmailIcon from '@mui/icons-material/Email';
import VerifiedIcon from '@mui/icons-material/Verified';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InfoIcon from '@mui/icons-material/Info';

export default function AdmissionDashboard() {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();

  const passed = location?.state?.patient || null;
  const passedTheme = location?.state?.theme || null;
  const passedHospital = location?.state?.hospitalName || "City General Hospital";

  const [theme, setTheme] = useState(
    () => (passedTheme ? String(passedTheme).toLowerCase() : getStoredTheme())
  );

  useEffect(() => {
    const normalized = setStoredTheme(theme);
    applyTheme(normalized);
  }, [theme]);

  const patient = useMemo(() => {
    if (passed) return passed;
    return {
      id,
      name: "",
      relative_phone: "",
      age: "",
      gender: "",
      symptoms: "",
      diagnosis: "",
      treatment_summary: "",
      identity_type: "",
      identity_number: "",
      discharge_status: "ADMITTED",
      severity: "CRITICAL",
      status: "ON_WAY",
      vehicle: "",
      distanceKm: "",
      etaSec: "",
    };
  }, [passed, id]);

  const [form, setForm] = useState({
    id: patient.id,
    name: patient.name || "",
    relative_phone: patient.relative_phone || "",
    age: patient.age || "",
    gender: patient.gender || "",
    identity_type: patient.identity_type || "",
    identity_number: patient.identity_number || "",
    symptoms: patient.symptoms || "",
    diagnosis: patient.diagnosis || "",
    treatment_summary: patient.treatment_summary || "",
    discharge_status: patient.discharge_status || "ADMITTED",
  });

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [activeStep, setActiveStep] = useState(1);
  const [hoveredStep, setHoveredStep] = useState(null);
  const [isPageLoaded, setIsPageLoaded] = useState(false);
  const [doctorPanelOpen, setDoctorPanelOpen] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [doctorSearch, setDoctorSearch] = useState("");
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [doctorError, setDoctorError] = useState("");
  const [assigningDoctorId, setAssigningDoctorId] = useState("");
  const [assignedDoctorId, setAssignedDoctorId] = useState("");
  const [formProgress, setFormProgress] = useState(0);

  useEffect(() => {
    setIsPageLoaded(true);
    calculateProgress();
  }, [form]);

  const calculateProgress = () => {
    let completed = 0;
    let total = 6;
    
    if (form.name) completed++;
    if (form.relative_phone) completed++;
    if (form.age) completed++;
    if (form.gender) completed++;
    if (form.symptoms) completed++;
    if (form.diagnosis) completed++;
    
    setFormProgress(Math.round((completed / total) * 100));
  };

  const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const etaText = useMemo(() => {
    const sec = Number(patient.etaSec || 0);
    if (!sec) return "--";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  }, [patient.etaSec]);

  const isCritical = patient.severity === "CRITICAL";

  const filteredDoctors = useMemo(() => {
    const q = doctorSearch.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter((d) =>
      [d.name, d.phone, d.email, d.specialization].some((v) =>
        String(v || "").toLowerCase().includes(q)
      )
    );
  }, [doctors, doctorSearch]);

  const identityMeta = useMemo(() => {
    const t = (form.identity_type || "").toUpperCase();
    const idIconSx = { fontSize: 14, color: theme === "light" ? "#6366f1" : "#a5b4fc" };
    const map = {
      AADHAR: { label: "Aadhar Number", placeholder: "Enter 12-digit Aadhar number", icon: <BadgeIcon sx={idIconSx} /> },
      PAN: { label: "PAN Number", placeholder: "Enter 10-digit PAN number", icon: <AssignmentIcon sx={idIconSx} /> },
      DRIVING_LICENSE: {
        label: "Driving License Number",
        placeholder: "Enter driving license number",
        icon: <EngineeringIcon sx={idIconSx} />,
      },
      VOTER_ID: { label: "Voter ID Number", placeholder: "Enter voter ID number", icon: <BadgeIcon sx={idIconSx} /> },
      PASSPORT: { label: "Passport Number", placeholder: "Enter passport number", icon: <AssignmentIcon sx={idIconSx} /> },
    };
    return map[t] || { label: "Identity Number", placeholder: "Enter identity number", icon: <BadgeIcon sx={idIconSx} /> };
  }, [form.identity_type, theme]);

  const validate = () => {
    if (!form.name.trim()) return "Patient name is required";
    if (!form.relative_phone.trim()) return "Relative phone is required";
    if (form.relative_phone.trim().length < 10) return "Enter valid 10-digit phone number";
    if ((form.identity_type && !form.identity_number.trim()) || (!form.identity_type && form.identity_number.trim())) {
      return "Select ID card type and number together";
    }
    return null;
  };

  const saveAdmission = async () => {
    const err = validate();
    if (err) {
      setToast({ type: "error", msg: err });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    setSaving(true);
    setToast(null);

    try {
      const payload = {
        name: form.name.trim(),
        relative_phone: form.relative_phone.trim(),
        age: form.age === "" ? null : Number(form.age),
        gender: form.gender || null,
        symptoms: form.symptoms || null,
        diagnosis: form.diagnosis || null,
        treatment_summary: form.treatment_summary || null,
        discharge_status: form.discharge_status || "ADMITTED",
        id_card_type: form.identity_type || null,
        id_card_number: form.identity_number.trim() || null,
      };

      await api.post(`/hospital/admissions/${id}`, payload);

      setToast({ type: "success", msg: "✅ Admission saved successfully!" });
      setTimeout(() => navigate("/dashboard"), 1500);
    } catch (e) {
      setToast({
        type: "error",
        msg: e?.response?.data?.message || "❌ Save failed. Please check input and try again.",
      });
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const loadDoctors = async () => {
    if (!id) return;

    setLoadingDoctors(true);
    setDoctorError("");
    try {
      const res = await api.get(`/hospital/admissions/${id}/doctors`);
      setDoctors(Array.isArray(res.data?.doctors) ? res.data.doctors : []);
      setAssignedDoctorId(res.data?.assignedDoctorId || "");
    } catch (e) {
      setDoctorError(e?.response?.data?.message || "Failed to load doctors");
    } finally {
      setLoadingDoctors(false);
    }
  };

  const onAssignDoctor = async () => {
    setDoctorPanelOpen(true);
    await loadDoctors();
  };

  const assignDoctor = async (doctor) => {
    if (!doctor?.id) return;

    setAssigningDoctorId(doctor.id);
    setDoctorError("");
    try {
      await api.post(`/hospital/admissions/${id}/assign-doctor`, { doctorId: doctor.id });
      setAssignedDoctorId(doctor.id);
      setToast({ type: "success", msg: `👨‍⚕️ Dr. ${doctor.name || "Doctor"} assigned successfully` });
      setTimeout(() => setToast(null), 2500);
    } catch (e) {
      setDoctorError(e?.response?.data?.message || "Failed to assign doctor");
    } finally {
      setAssigningDoctorId("");
    }
  };

  const back = () => {
    navigate("/dashboard");
  };

  const handleStepClick = (step) => {
    setActiveStep(step);
    document.querySelector(".ad-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const isLight = theme === "light";

  const labelIconSx = (lightColor, darkColor) => ({
    fontSize: 14,
    color: isLight ? lightColor : darkColor,
  });

  const severityBadgeCls = isCritical
    ? isLight
      ? "bg-red-100 text-red-700 border-red-200"
      : "bg-red-900/30 text-red-300 border-red-700"
    : isLight
      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
      : "bg-emerald-900/30 text-emerald-300 border-emerald-700";

  return (
    <>
    <div className={`relative min-h-screen ${
      isLight ? "bg-blue-100" : "bg-slate-950"
    }`}>

      {/* Main Content */}
      <div className={`relative z-10 min-h-screen p-3 lg:p-6 transition-opacity duration-300 ${
        isPageLoaded ? "opacity-100" : "opacity-0"
      }`}>
        <div className="mx-auto max-w-[1800px]">
          {/* Header */}
          <div className="mb-4 lg:mb-6 flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={back}
              className={`group flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                isLight
                  ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  : "border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
            >
              <ArrowBackIcon sx={{ fontSize: 18 }} />
              Back to Dashboard
            </button>

            <div className="flex items-center gap-2">
              
            </div>
          </div>

          {/* Title Section */}
          <div className="mb-6 lg:mb-8">
            <h1 className={`text-2xl lg:text-3xl font-semibold ${
              isLight ? "text-slate-900" : "text-white"
            }`}>
              Admission Dashboard
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${severityBadgeCls}`}>
                {patient.severity || "NORMAL"}
              </span>
              <span className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                <LocalHospitalIcon sx={{ fontSize: 14, mr: 0.5 }} />
                {passedHospital}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className={`text-xs font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Form Completion
              </span>
              <span className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {formProgress}%
              </span>
            </div>
            <div className={`h-2 rounded-full overflow-hidden ${isLight ? "bg-slate-200" : "bg-slate-700"}`}>
              <div 
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${formProgress}%` }}
              />
            </div>
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4 lg:gap-6">
            {/* Left Sidebar - Patient Details */}
            <div className={`rounded-xl border shadow-sm overflow-hidden ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700"
            }`}>
              <div className={`p-4 border-b ${isLight ? 'border-slate-200' : 'border-slate-700'}`}>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <InfoIcon sx={{ fontSize: 20, color: '#3b82f6' }} />
                  Patient Overview
                </h2>
              </div>

              <div className="p-4 space-y-4">
                {/* Quick Info Cards */}
                <div className="grid grid-cols-2 gap-3">
                  <div className={`p-3 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                    <PersonIcon sx={{ fontSize: 16, color: '#3b82f6', mb: 1 }} />
                    <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Patient</p>
                    <p className="text-sm font-bold truncate">{patient.name || "---"}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${isLight ? 'bg-slate-50' : 'bg-slate-800'}`}>
                    <LocalShippingIcon sx={{ fontSize: 16, color: '#8b5cf6', mb: 1 }} />
                    <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Vehicle</p>
                    <p className="text-sm font-bold truncate">{patient.vehicle || "---"}</p>
                  </div>
                </div>

                {/* Distance & ETA */}
                <div className={`p-4 rounded-xl border ${
                  isLight ? "border-slate-200 bg-slate-50" : "border-slate-700 bg-slate-800"
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                      <LocationOnIcon sx={{ fontSize: 14, mr: 0.5 }} />
                      Distance
                    </span>
                    <span className="font-bold text-lg">
                      {patient.distanceKm ? `${patient.distanceKm} km` : "--"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                      <AccessTimeIcon sx={{ fontSize: 14, mr: 0.5 }} />
                      Estimated Arrival
                    </span>
                    <span className="font-bold text-lg text-emerald-500">
                      {etaText}
                    </span>
                  </div>
                </div>

                {/* Status Timeline */}
                <div className="space-y-3">
                  <h3 className={`text-sm font-bold ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                    Admission Steps
                  </h3>
                  
                  {[1, 2, 3].map((step) => (
                    <div
                      key={step}
                      onClick={() => handleStepClick(step)}
                      onMouseEnter={() => setHoveredStep(step)}
                      onMouseLeave={() => setHoveredStep(null)}
                      className={`step-item ${step < activeStep ? "step-item-done" : ""} ${step === activeStep ? "step-item-active" : ""} flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors ${
                        activeStep === step
                          ? isLight ? "bg-slate-100" : "bg-slate-800"
                          : hoveredStep === step
                            ? isLight ? "bg-slate-100" : "bg-slate-800"
                            : ""
                      }`}
                    >
                      <div className={`step-badge ${step < activeStep ? "step-badge-done" : ""} ${step === activeStep ? "step-badge-active" : ""} w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                        step < activeStep
                          ? "bg-emerald-500 text-white"
                          : step === activeStep
                            ? "bg-blue-500 text-white"
                          : isLight
                            ? "bg-slate-200 text-slate-500"
                            : "bg-slate-700 text-slate-400"
                      }`}>
                        {step < activeStep ? <CheckCircleIcon sx={{ fontSize: 16 }} /> : step}
                      </div>
                      <div>
                        <p className="text-sm font-bold">Step {step}</p>
                        <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                          {step === 1 && "Confirm patient basics"}
                          {step === 2 && "Medical assessment"}
                          {step === 3 && "Complete admission"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Assigned Doctor */}
                {assignedDoctorId && (
                  <div className={`p-3 rounded-xl border ${
                    isLight ? "border-emerald-200 bg-emerald-50" : "border-emerald-800 bg-emerald-900/20"
                  }`}>
                    <div className="flex items-center gap-2">
                      <VerifiedIcon sx={{ fontSize: 20, color: '#10b981' }} />
                      <div>
                        <p className="text-xs text-emerald-500">Doctor Assigned</p>
                        <p className="text-sm font-bold">
                          {doctors.find(d => d.id === assignedDoctorId)?.name || "Doctor"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Main Form */}
            <div className={`ad-form rounded-xl border shadow-sm overflow-hidden ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700"
            }`}>
              <div className={`p-4 border-b ${isLight ? 'border-slate-200' : 'border-slate-700'}`}>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <HealingIcon sx={{ fontSize: 20, color: '#8b5cf6' }} />
                  Patient Admission Form
                </h2>
              </div>

              <div className="p-4 lg:p-6">
                {/* Toast Notification */}
                {toast && (
                  <div
                      className={`mb-4 flex items-center gap-3 p-3 rounded-xl border ${
                        toast.type === "success"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-red-200 bg-red-50 text-red-700"
                      }`}
                  >
                    {toast.type === "success" ? (
                      <CheckCircleIcon sx={{ fontSize: 20 }} />
                    ) : (
                      <ErrorOutlineIcon sx={{ fontSize: 20 }} />
                    )}
                    <span className="text-sm font-bold">{toast.msg}</span>
                  </div>
                )}

                <div className="space-y-4">
                  {/* Personal Information */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-xs font-bold mb-1 flex items-center gap-1 ${
                        isLight ? 'text-slate-700' : 'text-slate-300'
                      }`}>
                        <PersonIcon sx={labelIconSx("#2563eb", "#60a5fa")} />
                        Patient Name *
                      </label>
                      <input
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors focus:ring-2 ${
                          isLight 
                            ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                            : 'border-slate-700 bg-slate-800 focus:border-blue-400 focus:ring-blue-400/20'
                        }`}
                        value={form.name}
                        onChange={(e) => setField("name", e.target.value)}
                        placeholder="Enter patient name"
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-bold mb-1 flex items-center gap-1 ${
                        isLight ? 'text-slate-700' : 'text-slate-300'
                      }`}>
                        <PhoneIcon sx={labelIconSx("#10b981", "#34d399")} />
                        Relative Phone *
                      </label>
                      <input
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors focus:ring-2 ${
                          isLight 
                            ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                            : 'border-slate-700 bg-slate-800 focus:border-blue-400 focus:ring-blue-400/20'
                        }`}
                        value={form.relative_phone}
                        onChange={(e) => setField("relative_phone", e.target.value)}
                        placeholder="Enter 10-digit mobile number"
                        maxLength={10}
                      />
                    </div>
                  </div>

                  {/* Age & Gender */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-xs font-bold mb-1 flex items-center gap-1 ${
                        isLight ? 'text-slate-700' : 'text-slate-300'
                      }`}>
                        <CalendarTodayIcon sx={labelIconSx("#f59e0b", "#fbbf24")} />
                        Age
                      </label>
                      <input
                        type="number"
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors focus:ring-2 ${
                          isLight 
                            ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                            : 'border-slate-700 bg-slate-800 focus:border-blue-400 focus:ring-blue-400/20'
                        }`}
                        value={form.age}
                        onChange={(e) => setField("age", e.target.value)}
                        placeholder="Age in years"
                        min="0"
                        max="150"
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-bold mb-1 flex items-center gap-1 ${
                        isLight ? 'text-slate-700' : 'text-slate-300'
                      }`}>
                        <WcIcon sx={labelIconSx("#ec4899", "#f472b6")} />
                        Gender
                      </label>
                      <select
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors focus:ring-2 ${
                          isLight 
                            ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                            : 'border-slate-700 bg-slate-800 focus:border-blue-400 focus:ring-blue-400/20'
                        }`}
                        value={form.gender}
                        onChange={(e) => setField("gender", e.target.value)}
                      >
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  {/* Identity */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-xs font-bold mb-1 flex items-center gap-1 ${
                        isLight ? 'text-slate-700' : 'text-slate-300'
                      }`}>
                        <BadgeIcon sx={labelIconSx("#6366f1", "#a5b4fc")} />
                        ID Type
                      </label>
                      <select
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors focus:ring-2 ${
                          isLight 
                            ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                            : 'border-slate-700 bg-slate-800 focus:border-blue-400 focus:ring-blue-400/20'
                        }`}
                        value={form.identity_type}
                        onChange={(e) => {
                          setField("identity_type", e.target.value);
                          setField("identity_number", "");
                        }}
                      >
                        <option value="">Select ID Type</option>
                        <option value="AADHAR">Aadhar Card</option>
                        <option value="PAN">PAN Card</option>
                        <option value="DRIVING_LICENSE">Driving License</option>
                        <option value="VOTER_ID">Voter ID</option>
                        <option value="PASSPORT">Passport</option>
                      </select>
                    </div>

                    {form.identity_type && (
                      <div>
                        <label className={`block text-xs font-bold mb-1 flex items-center gap-1 ${
                          isLight ? 'text-slate-700' : 'text-slate-300'
                        }`}>
                          {identityMeta.icon}
                          {identityMeta.label}
                        </label>
                        <input
                          className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors focus:ring-2 ${
                            isLight 
                              ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                              : 'border-slate-700 bg-slate-800 focus:border-blue-400 focus:ring-blue-400/20'
                          }`}
                          value={form.identity_number}
                          onChange={(e) => setField("identity_number", e.target.value)}
                          placeholder={identityMeta.placeholder}
                        />
                      </div>
                    )}
                  </div>

                  {/* Medical Information */}
                  <div>
                    <label className={`block text-xs font-bold mb-1 flex items-center gap-1 ${
                      isLight ? 'text-slate-700' : 'text-slate-300'
                    }`}>
                      <WarningIcon sx={labelIconSx("#ef4444", "#fb7185")} />
                      Symptoms
                    </label>
                    <textarea
                      rows="3"
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors focus:ring-2 resize-none ${
                        isLight 
                          ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                          : 'border-slate-700 bg-slate-800 focus:border-blue-400 focus:ring-blue-400/20'
                      }`}
                      value={form.symptoms}
                      onChange={(e) => setField("symptoms", e.target.value)}
                      placeholder="Describe symptoms in detail..."
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-bold mb-1 flex items-center gap-1 ${
                      isLight ? 'text-slate-700' : 'text-slate-300'
                    }`}>
                      <HealingIcon sx={labelIconSx("#8b5cf6", "#c4b5fd")} />
                      Diagnosis
                    </label>
                    <textarea
                      rows="3"
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors focus:ring-2 resize-none ${
                        isLight 
                          ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                          : 'border-slate-700 bg-slate-800 focus:border-blue-400 focus:ring-blue-400/20'
                      }`}
                      value={form.diagnosis}
                      onChange={(e) => setField("diagnosis", e.target.value)}
                      placeholder="Enter diagnosis..."
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-bold mb-1 flex items-center gap-1 ${
                      isLight ? 'text-slate-700' : 'text-slate-300'
                    }`}>
                      <MedicationIcon sx={labelIconSx("#14b8a6", "#2dd4bf")} />
                      Treatment Summary
                    </label>
                    <textarea
                      rows="3"
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors focus:ring-2 resize-none ${
                        isLight 
                          ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                          : 'border-slate-700 bg-slate-800 focus:border-blue-400 focus:ring-blue-400/20'
                      }`}
                      value={form.treatment_summary}
                      onChange={(e) => setField("treatment_summary", e.target.value)}
                      placeholder="Summarize treatment plan..."
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className={`grid grid-cols-2 items-center gap-3 pt-4 border-t sm:flex sm:flex-wrap sm:justify-end ${
                    isLight ? "border-slate-200" : "border-slate-700"
                  }`}>
                    <button
                      onClick={onAssignDoctor}
                      className="btn-glow btn-blue w-full sm:w-auto flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 text-white font-semibold text-sm transition-colors hover:bg-blue-700"
                    >
                      <MedicalServicesIcon sx={{ fontSize: 18 }} />
                      Assign Doctor
                    </button>
                    
                    <button
                      onClick={back}
                      className={`btn-glow btn-neutral w-full sm:w-auto flex items-center gap-2 px-5 py-3 rounded-xl border text-sm font-semibold transition-colors ${
                        isLight 
                          ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50" 
                          : "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      <CancelIcon sx={{ fontSize: 18 }} />
                      Cancel
                    </button>
                    
                    <button
                      onClick={saveAdmission}
                      disabled={saving}
                      className="btn-glow btn-emerald col-span-1 w-full sm:w-auto flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white font-semibold text-sm transition-colors hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <SaveIcon sx={{ fontSize: 18 }} />
                      {saving ? "Saving..." : "Save Admission"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Doctor Assignment Panel */}
      {doctorPanelOpen && (
        <div 
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          onClick={() => setDoctorPanelOpen(false)}
        >
          <div
            className={`w-full max-w-md h-screen overflow-y-auto border-l shadow-lg ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`sticky top-0 flex items-center justify-between gap-4 p-4 border-b ${
              isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700"
            }`}>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <MedicalServicesIcon sx={{ fontSize: 20, color: '#8b5cf6' }} />
                Assign Doctor
              </h3>
              <button
                onClick={() => setDoctorPanelOpen(false)}
                className={`p-2 rounded-lg transition-colors ${
                  isLight ? 'hover:bg-slate-100' : 'hover:bg-slate-800'
                }`}
              >
                <CloseIcon sx={{ fontSize: 20 }} />
              </button>
            </div>

            <div className="p-4">
              {/* Search */}
              <div className="relative mb-4">
                <input
                  className={`w-full rounded-xl border px-4 py-3 pl-10 text-sm outline-none transition-colors focus:ring-2 ${
                    isLight 
                      ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                      : 'border-slate-700 bg-slate-800 focus:border-blue-400 focus:ring-blue-400/20'
                  }`}
                  type="search"
                  placeholder="Search doctors..."
                  value={doctorSearch}
                  onChange={(e) => setDoctorSearch(e.target.value)}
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

              {/* Error Message */}
              {doctorError && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-sm font-bold">
                  {doctorError}
                </div>
              )}

              {/* Loading State */}
              {loadingDoctors && (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className={`h-20 rounded-xl animate-pulse ${
                      isLight ? 'bg-slate-100' : 'bg-slate-800'
                    }`} />
                  ))}
                </div>
              )}

              {/* Doctors List */}
              {!loadingDoctors && (
                <div className="space-y-3">
                  {filteredDoctors.length === 0 ? (
                    <div className={`p-6 text-center rounded-xl border-2 border-dashed ${
                      isLight ? 'border-slate-200' : 'border-slate-700'
                    }`}>
                      <p className={`text-sm ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        No doctors found
                      </p>
                    </div>
                  ) : (
                    filteredDoctors.map((doctor) => {
                      const isAssigned = assignedDoctorId === doctor.id;
                      const isWorking = assigningDoctorId === doctor.id;

                      return (
                        <div
                          key={doctor.id}
                          className={`p-4 rounded-xl border transition-colors ${
                            isAssigned
                              ? "border-emerald-300 bg-emerald-50"
                              : isLight
                                ? 'border-slate-200 bg-white hover:border-slate-300'
                                : 'border-slate-700 bg-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-bold text-base truncate">
                                  {doctor.name || "Unknown Doctor"}
                                </span>
                                {isAssigned && (
                                  <VerifiedIcon sx={{ fontSize: 16, color: '#10b981' }} />
                                )}
                              </div>
                              
                              {doctor.specialization && (
                                <p className={`text-xs mb-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                  {doctor.specialization}
                                </p>
                              )}
                              
                              <div className="flex flex-col gap-1 mt-2">
                                {doctor.phone && (
                                  <p className={`text-xs flex items-center gap-1 ${
                                    isLight ? 'text-slate-500' : 'text-slate-400'
                                  }`}>
                                    <PhoneIcon sx={{ fontSize: 12 }} />
                                    {doctor.phone}
                                  </p>
                                )}
                                {doctor.email && (
                                  <p className={`text-xs flex items-center gap-1 truncate ${
                                    isLight ? 'text-slate-500' : 'text-slate-400'
                                  }`}>
                                    <EmailIcon sx={{ fontSize: 12 }} />
                                    {doctor.email}
                                  </p>
                                )}
                              </div>
                            </div>
                            
                            <button
                              onClick={() => assignDoctor(doctor)}
                              disabled={isWorking || isAssigned}
                              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                                isAssigned
                                  ? "bg-emerald-600 text-white cursor-default"
                                  : "bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                              }`}
                            >
                              {isWorking ? "..." : isAssigned ? "Assigned" : "Assign"}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
    <style jsx>{`
      @keyframes sheenSweep {
        0% {
          transform: rotate(14deg) translateX(-160%);
          opacity: 0;
        }
        12% {
          opacity: 0.9;
        }
        55% {
          opacity: 0.9;
        }
        100% {
          transform: rotate(14deg) translateX(240%);
          opacity: 0;
        }
      }

      .btn-glow {
        --btn-glow: rgba(59, 130, 246, 0.25);
        --btn-sheen: rgba(255, 255, 255, 0.65);
        position: relative;
        overflow: hidden;
        isolation: isolate;
        transform: translateZ(0);
        box-shadow:
          0 10px 20px rgba(15, 23, 42, 0.10),
          0 0 0 1px rgba(15, 23, 42, 0.06) inset;
        transition:
          transform 160ms ease,
          box-shadow 220ms ease,
          filter 220ms ease;
      }

      .btn-glow::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        opacity: 0.95;
        background:
          radial-gradient(70% 140% at 10% 0%, rgba(255, 255, 255, 0.55), rgba(255, 255, 255, 0) 60%),
          radial-gradient(70% 120% at 95% 100%, var(--btn-glow), rgba(255, 255, 255, 0) 62%),
          linear-gradient(135deg, rgba(255, 255, 255, 0.28), rgba(255, 255, 255, 0) 55%);
        mix-blend-mode: soft-light;
      }

      .btn-glow::after {
        content: "";
        position: absolute;
        top: -55%;
        left: -75%;
        width: 60%;
        height: 220%;
        z-index: 0;
        pointer-events: none;
        background: linear-gradient(
          90deg,
          rgba(255, 255, 255, 0),
          var(--btn-sheen),
          rgba(255, 255, 255, 0)
        );
        transform: rotate(14deg) translateX(-160%);
        opacity: 0;
        transition: opacity 180ms ease;
        mix-blend-mode: soft-light;
      }

      .btn-glow > * {
        position: relative;
        z-index: 1;
      }

      .btn-glow:hover {
        transform: translateY(-1px);
        filter: saturate(1.06);
        box-shadow:
          0 16px 32px rgba(15, 23, 42, 0.14),
          0 0 0 1px rgba(255, 255, 255, 0.22) inset,
          0 0 22px var(--btn-glow);
      }

      .btn-glow:hover::after {
        opacity: 0.9;
        animation: sheenSweep 900ms ease both;
      }

      .btn-glow:active {
        transform: translateY(0px) scale(0.99);
        box-shadow:
          0 12px 24px rgba(15, 23, 42, 0.14),
          0 0 16px var(--btn-glow);
      }

      .btn-glow:focus-visible {
        outline: none;
        box-shadow:
          0 0 0 3px rgba(59, 130, 246, 0.25),
          0 16px 32px rgba(15, 23, 42, 0.14),
          0 0 22px var(--btn-glow);
      }

      .btn-glow:disabled {
        transform: none;
        filter: none;
      }

      .btn-glow:disabled::after {
        animation: none;
        opacity: 0;
      }

      .btn-blue {
        --btn-glow: rgba(37, 99, 235, ${isLight ? "0.26" : "0.38"});
      }

      .btn-emerald {
        --btn-glow: rgba(16, 185, 129, ${isLight ? "0.22" : "0.34"});
      }

      .btn-neutral {
        --btn-glow: rgba(148, 163, 184, ${isLight ? "0.18" : "0.20"});
        --btn-sheen: rgba(255, 255, 255, 0.75);
      }

      @keyframes stepCompletePop {
        0% {
          transform: translateY(0) scale(1);
          filter: saturate(1);
        }
        45% {
          transform: translateY(-1px) scale(1.01);
          filter: saturate(1.08);
        }
        100% {
          transform: translateY(0) scale(1);
          filter: saturate(1.02);
        }
      }

      @keyframes badgePulse {
        0% {
          box-shadow: 0 0 0 0 rgba(16, 185, 129, 0);
        }
        55% {
          box-shadow:
            0 0 0 2px rgba(16, 185, 129, ${isLight ? "0.20" : "0.28"}),
            0 0 16px rgba(16, 185, 129, ${isLight ? "0.22" : "0.34"});
        }
        100% {
          box-shadow: 0 0 0 0 rgba(16, 185, 129, 0);
        }
      }

      .step-item {
        position: relative;
        overflow: hidden;
        isolation: isolate;
        transform: translateZ(0);
        transition:
          transform 160ms ease,
          box-shadow 220ms ease,
          filter 220ms ease;
      }

      .step-item::after {
        content: "";
        position: absolute;
        inset: -2px;
        pointer-events: none;
        z-index: 0;
        opacity: 0;
        background:
          radial-gradient(70% 90% at 90% 100%, var(--step-glow), rgba(255, 255, 255, 0) 65%);
        filter: blur(14px);
        transition: opacity 200ms ease;
      }

      .step-item > * {
        position: relative;
        z-index: 1;
      }

      .step-item:hover {
        transform: translateY(-1px);
        filter: saturate(1.03);
        box-shadow: 0 16px 30px rgba(15, 23, 42, 0.10);
      }

      .step-item-done {
        --step-glow: rgba(16, 185, 129, ${isLight ? "0.22" : "0.34"});
        animation: stepCompletePop 520ms ease both;
      }

      .step-item-active {
        --step-glow: rgba(37, 99, 235, ${isLight ? "0.18" : "0.30"});
      }

      .step-item-done::after,
      .step-item-active::after {
        opacity: 0.95;
      }

      .step-badge {
        position: relative;
        transform: translateZ(0);
      }

      .step-badge::after {
        content: "";
        position: absolute;
        inset: -6px;
        border-radius: 9999px;
        pointer-events: none;
        opacity: 0;
        background:
          radial-gradient(60% 80% at 30% 20%, rgba(255, 255, 255, 0.65), rgba(255, 255, 255, 0) 60%),
          radial-gradient(70% 90% at 90% 100%, var(--badge-glow), rgba(255, 255, 255, 0) 65%);
        filter: blur(10px);
        transition: opacity 200ms ease;
      }

      .step-badge-done {
        --badge-glow: rgba(16, 185, 129, ${isLight ? "0.28" : "0.44"});
        animation: badgePulse 1800ms ease-in-out infinite;
      }

      .step-badge-active {
        --badge-glow: rgba(37, 99, 235, ${isLight ? "0.24" : "0.42"});
      }

      .step-badge-done::after,
      .step-badge-active::after {
        opacity: 0.9;
      }

      @media (prefers-reduced-motion: reduce) {
        .btn-glow,
        .btn-glow::after,
        .step-item,
        .step-item-done,
        .step-badge-done {
          animation: none !important;
          transition: none !important;
        }
        .btn-glow:hover,
        .btn-glow:active,
        .step-item:hover {
          transform: none !important;
        }
        .btn-glow::after {
          opacity: 0 !important;
        }
      }
    `}</style>
    </>
  );
}
