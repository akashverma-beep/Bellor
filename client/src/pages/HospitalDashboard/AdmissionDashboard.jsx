// AdmissionDashboard.jsx - Professional Edition
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../../utils/api";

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
    () => passedTheme || localStorage.getItem("dashboard-theme") || "light"
  );

  useEffect(() => {
    localStorage.setItem("dashboard-theme", theme);
    document.body.className = theme;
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
      discharge_status: "HOSPITAL_REACHED",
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
    discharge_status: patient.discharge_status || "HOSPITAL_REACHED",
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
    const map = {
      AADHAR: { label: "Aadhar Number", placeholder: "Enter 12-digit Aadhar number", icon: <BadgeIcon /> },
      PAN: { label: "PAN Number", placeholder: "Enter 10-digit PAN number", icon: <AssignmentIcon /> },
      DRIVING_LICENSE: {
        label: "Driving License Number",
        placeholder: "Enter driving license number",
        icon: <EngineeringIcon />,
      },
      VOTER_ID: { label: "Voter ID Number", placeholder: "Enter voter ID number", icon: <BadgeIcon /> },
      PASSPORT: { label: "Passport Number", placeholder: "Enter passport number", icon: <AssignmentIcon /> },
    };
    return map[t] || { label: "Identity Number", placeholder: "Enter identity number", icon: <BadgeIcon /> };
  }, [form.identity_type]);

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
        discharge_status: form.discharge_status || null,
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
<<<<<<< HEAD
  const shellCls = isCritical
    ? isLight
      ? "bg-red-100 text-slate-900"
      : "bg-red-900 text-slate-100"
    : isLight
      ? "bg-emerald-100 text-slate-900"
      : "bg-emerald-900 text-slate-100";
=======

  const severityColors = isCritical
    ? isLight
      ? "from-red-500 to-orange-500"
      : "from-red-600 to-orange-600"
    : isLight
      ? "from-emerald-500 to-green-500"
      : "from-emerald-600 to-green-600";
>>>>>>> e84b959d710b71cd77ad73b9d03552bb9ee5fa87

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
      <div className={`relative z-10 min-h-screen p-3 lg:p-6 transition-opacity duration-700 ${
        isPageLoaded ? "opacity-100" : "opacity-0"
      }`}>
        <div className="mx-auto max-w-[1800px]">
          {/* Header */}
          <div className="mb-4 lg:mb-6 flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={back}
              className={`group flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-all duration-300 hover:-translate-x-1 hover:shadow-lg ${
                isLight 
                  ? 'border-slate-200 bg-white/90 text-slate-700 hover:bg-white' 
                  : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <ArrowBackIcon sx={{ fontSize: 18 }} className="group-hover:-translate-x-1 transition-transform" />
              Back to Dashboard
            </button>

<<<<<<< HEAD
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-3xl font-black">Admission Dashboard</div>
            <div className={`mt-1 text-xs font-bold ${isLight ? "text-slate-600" : "text-slate-300"}`}>{passedHospital}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_1fr]">
          <div className={`rounded-2xl border p-4 shadow-xl backdrop-blur ${isLight ? "border-slate-900/10 bg-white/85" : "border-white/10 bg-slate-900/70"}`}>
            <div className="mb-3 text-base font-black">Incoming Details</div>

            <div className="space-y-2">
              <div className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 ${isLight ? "border-slate-900/10 bg-slate-900/5" : "border-white/10 bg-white/5"}`} onMouseEnter={() => setHoveredStep("patient")} onMouseLeave={() => setHoveredStep(null)}>
                <div className={`text-xs font-black ${isLight ? "text-slate-600" : "text-slate-300"}`}>Patient</div>
                <div className="text-xs font-black">{patient.name || "--"}</div>
              </div>
              <div className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 ${isLight ? "border-slate-900/10 bg-slate-900/5" : "border-white/10 bg-white/5"}`} onMouseEnter={() => setHoveredStep("ambulance")} onMouseLeave={() => setHoveredStep(null)}>
                <div className={`text-xs font-black ${isLight ? "text-slate-600" : "text-slate-300"}`}>Ambulance</div>
                <div className="text-xs font-black">{patient.vehicle || "--"}</div>
              </div>
              <div className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 ${isLight ? "border-slate-900/10 bg-slate-900/5" : "border-white/10 bg-white/5"}`} onMouseEnter={() => setHoveredStep("distance")} onMouseLeave={() => setHoveredStep(null)}>
                <div className={`text-xs font-black ${isLight ? "text-slate-600" : "text-slate-300"}`}>Distance</div>
                <div className="text-xs font-black">{patient.distanceKm ? `${patient.distanceKm} km` : "--"}</div>
              </div>
              <div className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 ${isLight ? "border-slate-900/10 bg-slate-900/5" : "border-white/10 bg-white/5"}`} onMouseEnter={() => setHoveredStep("eta")} onMouseLeave={() => setHoveredStep(null)}>
                <div className={`text-xs font-black ${isLight ? "text-slate-600" : "text-slate-300"}`}>ETA</div>
                <div className="text-xs font-black">{etaText}</div>
              </div>
            </div>

            <div className={`my-3 h-px ${isLight ? "bg-slate-900/10" : "bg-white/15"}`} />

            <div className="space-y-2">
              <div className={`flex cursor-pointer items-start gap-3 rounded-xl p-2 ${hoveredStep === 1 ? (isLight ? "bg-blue-500/10" : "bg-blue-500/20") : ""}`} onClick={() => handleStepClick(1)} onMouseEnter={() => setHoveredStep(1)} onMouseLeave={() => setHoveredStep(null)}>
                <div className="mt-1 h-2.5 w-2.5 rounded-full bg-gradient-to-br from-blue-600 to-violet-500" />
                <div>
                  <div className="text-xs font-black">Step 1</div>
                  <div className={`text-xs font-semibold ${isLight ? "text-slate-600" : "text-slate-300"}`}>Confirm patient basics</div>
                </div>
              </div>
              <div className={`flex cursor-pointer items-start gap-3 rounded-xl p-2 ${hoveredStep === 2 ? (isLight ? "bg-blue-500/10" : "bg-blue-500/20") : ""}`} onClick={() => handleStepClick(2)} onMouseEnter={() => setHoveredStep(2)} onMouseLeave={() => setHoveredStep(null)}>
                <div className="mt-1 h-2.5 w-2.5 rounded-full bg-gradient-to-br from-blue-600 to-violet-500" />
                <div>
                  <div className="text-xs font-black">Step 2</div>
                  <div className={`text-xs font-semibold ${isLight ? "text-slate-600" : "text-slate-300"}`}>Fill symptoms and diagnosis</div>
                </div>
              </div>
              <div className={`flex cursor-pointer items-start gap-3 rounded-xl p-2 ${hoveredStep === 3 ? (isLight ? "bg-blue-500/10" : "bg-blue-500/20") : ""}`} onClick={() => handleStepClick(3)} onMouseEnter={() => setHoveredStep(3)} onMouseLeave={() => setHoveredStep(null)}>
                <div className="mt-1 h-2.5 w-2.5 rounded-full bg-gradient-to-br from-blue-600 to-violet-500" />
                <div>
                  <div className="text-xs font-black">Step 3</div>
                  <div className={`text-xs font-semibold ${isLight ? "text-slate-600" : "text-slate-300"}`}>Save admission</div>
                </div>
              </div>
            </div>
          </div>

          <div className={`ad-form rounded-2xl border p-4 shadow-xl backdrop-blur ${isLight ? "border-slate-900/10 bg-white/85" : "border-white/10 bg-slate-900/70"}`}>
            <div className="mb-3 text-base font-black">Admission Form</div>

            {toast ? (
              <div
                className={`mb-3 rounded-xl border px-3 py-2 text-sm font-black ${
                  toast.type === "success"
                    ? "border-emerald-400/30 bg-emerald-500/20 text-emerald-500"
                    : "border-red-400/30 bg-red-500/20 text-red-500"
=======
            <div className="flex items-center gap-2">
              <button
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                className={`p-2.5 rounded-xl border transition-all duration-300 hover:scale-110 ${
                  isLight 
                    ? 'border-slate-200 bg-white/90 text-slate-700 hover:bg-white' 
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-800'
>>>>>>> e84b959d710b71cd77ad73b9d03552bb9ee5fa87
                }`}
              >
                {theme === "light" ? <DarkModeIcon sx={{ fontSize: 20 }} /> : <LightModeIcon sx={{ fontSize: 20 }} />}
              </button>
            </div>
          </div>

          {/* Title Section */}
          <div className="mb-6 lg:mb-8">
            <h1 className="text-3xl lg:text-4xl font-black bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              Admission Dashboard
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r ${severityColors} text-white`}>
                {patient.severity || "NORMAL"}
              </span>
              <span className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                <LocalHospitalIcon sx={{ fontSize: 14, mr: 0.5 }} />
                {passedHospital}
              </span>
              <span className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                <AccessTimeIcon sx={{ fontSize: 14, mr: 0.5 }} />
                {new Date().toLocaleTimeString()}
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
            <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 transition-all duration-500"
                style={{ width: `${formProgress}%` }}
              />
            </div>
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4 lg:gap-6">
            {/* Left Sidebar - Patient Details */}
            <div className={`rounded-2xl border shadow-2xl backdrop-blur-xl overflow-hidden ${
              isLight ? 'bg-white/95 border-slate-200' : 'bg-slate-900/95 border-slate-700'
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
                <div className={`p-4 rounded-xl bg-gradient-to-r from-blue-500/10 to-purple-500/10 border ${
                  isLight ? 'border-blue-200' : 'border-blue-800'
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
                    <span className="font-bold text-lg text-blue-500">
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
                      className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all duration-300 ${
                        activeStep === step
                          ? 'bg-gradient-to-r from-blue-500/20 to-purple-500/20 scale-[1.02]'
                          : hoveredStep === step
                          ? isLight ? 'bg-slate-100' : 'bg-slate-800'
                          : ''
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                        step < activeStep
                          ? 'bg-gradient-to-r from-emerald-500 to-green-500 text-white'
                          : step === activeStep
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white animate-pulse'
                          : isLight
                          ? 'bg-slate-200 text-slate-500'
                          : 'bg-slate-700 text-slate-400'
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
                    isLight ? 'border-emerald-200 bg-emerald-50' : 'border-emerald-800 bg-emerald-900/20'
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
            <div className={`ad-form rounded-2xl border shadow-2xl backdrop-blur-xl overflow-hidden ${
              isLight ? 'bg-white/95 border-slate-200' : 'bg-slate-900/95 border-slate-700'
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
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                        : 'border-red-500/30 bg-red-500/10 text-red-500'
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
                        <PersonIcon sx={{ fontSize: 14 }} />
                        Patient Name *
                      </label>
                      <input
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all focus:ring-2 ${
                          isLight 
                            ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                            : 'border-slate-700 bg-slate-800/50 focus:border-blue-400 focus:ring-blue-400/20'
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
                        <PhoneIcon sx={{ fontSize: 14 }} />
                        Relative Phone *
                      </label>
                      <input
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all focus:ring-2 ${
                          isLight 
                            ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                            : 'border-slate-700 bg-slate-800/50 focus:border-blue-400 focus:ring-blue-400/20'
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
                        <CalendarTodayIcon sx={{ fontSize: 14 }} />
                        Age
                      </label>
                      <input
                        type="number"
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all focus:ring-2 ${
                          isLight 
                            ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                            : 'border-slate-700 bg-slate-800/50 focus:border-blue-400 focus:ring-blue-400/20'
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
                        <WcIcon sx={{ fontSize: 14 }} />
                        Gender
                      </label>
                      <select
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all focus:ring-2 ${
                          isLight 
                            ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                            : 'border-slate-700 bg-slate-800/50 focus:border-blue-400 focus:ring-blue-400/20'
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
                        <BadgeIcon sx={{ fontSize: 14 }} />
                        ID Type
                      </label>
                      <select
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all focus:ring-2 ${
                          isLight 
                            ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                            : 'border-slate-700 bg-slate-800/50 focus:border-blue-400 focus:ring-blue-400/20'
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
                          className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all focus:ring-2 ${
                            isLight 
                              ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                              : 'border-slate-700 bg-slate-800/50 focus:border-blue-400 focus:ring-blue-400/20'
                          }`}
                          value={form.identity_number}
                          onChange={(e) => setField("identity_number", e.target.value)}
                          placeholder={identityMeta.placeholder}
                        />
                      </div>
                    )}
                  </div>

                  {/* Status */}
                  <div>
                    <label className={`block text-xs font-bold mb-1 flex items-center gap-1 ${
                      isLight ? 'text-slate-700' : 'text-slate-300'
                    }`}>
                      <MedicalServicesIcon sx={{ fontSize: 14 }} />
                      Admission Status
                    </label>
                    <select
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all focus:ring-2 ${
                        isLight 
                          ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                          : 'border-slate-700 bg-slate-800/50 focus:border-blue-400 focus:ring-blue-400/20'
                      }`}
                      value={form.discharge_status}
                      onChange={(e) => setField("discharge_status", e.target.value)}
                    >
                      <option value="ADMITTED">🏥 Admitted</option>
                      <option value="DISCHARGED">✅ Discharged</option>
                      <option value="REFERRED">🔄 Referred</option>
                    </select>
                  </div>

                  {/* Medical Information */}
                  <div>
                    <label className={`block text-xs font-bold mb-1 flex items-center gap-1 ${
                      isLight ? 'text-slate-700' : 'text-slate-300'
                    }`}>
                      <WarningIcon sx={{ fontSize: 14 }} />
                      Symptoms
                    </label>
                    <textarea
                      rows="3"
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all focus:ring-2 resize-none ${
                        isLight 
                          ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                          : 'border-slate-700 bg-slate-800/50 focus:border-blue-400 focus:ring-blue-400/20'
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
                      <HealingIcon sx={{ fontSize: 14 }} />
                      Diagnosis
                    </label>
                    <textarea
                      rows="3"
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all focus:ring-2 resize-none ${
                        isLight 
                          ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                          : 'border-slate-700 bg-slate-800/50 focus:border-blue-400 focus:ring-blue-400/20'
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
                      <MedicationIcon sx={{ fontSize: 14 }} />
                      Treatment Summary
                    </label>
                    <textarea
                      rows="3"
                      className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all focus:ring-2 resize-none ${
                        isLight 
                          ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                          : 'border-slate-700 bg-slate-800/50 focus:border-blue-400 focus:ring-blue-400/20'
                      }`}
                      value={form.treatment_summary}
                      onChange={(e) => setField("treatment_summary", e.target.value)}
                      placeholder="Summarize treatment plan..."
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t ${
                    isLight ? 'border-slate-200' : 'border-slate-700'
                  }">
                    <button
                      onClick={onAssignDoctor}
                      className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold text-sm transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/30 hover:-translate-y-0.5"
                    >
                      <MedicalServicesIcon sx={{ fontSize: 18 }} />
                      Assign Doctor
                    </button>
                    
                    <button
                      onClick={back}
                      className="flex items-center gap-2 px-5 py-3 rounded-xl border text-sm font-bold transition-all duration-300 hover:-translate-y-0.5 ${
                        isLight 
                          ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50' 
                          : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }"
                    >
                      <CancelIcon sx={{ fontSize: 18 }} />
                      Cancel
                    </button>
                    
                    <button
                      onClick={saveAdmission}
                      disabled={saving}
                      className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold text-sm transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/30 hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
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
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
          onClick={() => setDoctorPanelOpen(false)}
        >
          <div
            className={`w-full max-w-md h-screen overflow-y-auto border-l shadow-2xl animate-slideIn ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`sticky top-0 flex items-center justify-between gap-4 p-4 border-b backdrop-blur-xl ${
              isLight ? 'bg-white/80 border-slate-200' : 'bg-slate-900/80 border-slate-700'
            }`}>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <MedicalServicesIcon sx={{ fontSize: 20, color: '#8b5cf6' }} />
                Assign Doctor
              </h3>
              <button
                onClick={() => setDoctorPanelOpen(false)}
                className={`p-2 rounded-lg transition-all hover:scale-110 ${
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
                  className={`w-full rounded-xl border px-4 py-3 pl-10 text-sm outline-none transition-all focus:ring-2 ${
                    isLight 
                      ? 'border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500/20' 
                      : 'border-slate-700 bg-slate-800/50 focus:border-blue-400 focus:ring-blue-400/20'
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
                          className={`p-4 rounded-xl border transition-all duration-300 hover:shadow-lg ${
                            isAssigned
                              ? 'border-emerald-500/50 bg-gradient-to-r from-emerald-500/10 to-green-500/10'
                              : isLight
                                ? 'border-slate-200 bg-white hover:border-slate-300'
                                : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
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
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
                                isAssigned
                                  ? 'bg-gradient-to-r from-emerald-500 to-green-500 text-white cursor-default'
                                  : 'bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:shadow-lg hover:shadow-blue-500/30 hover:-translate-y-0.5 disabled:opacity-50'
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
      `}</style>
    </div>
  );
}