// NewDoctorDashboard.jsx - Professional Edition
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import { applyTheme, getStoredTheme, setStoredTheme } from "../../utils/theme";

// Material UI Icons
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import PersonIcon from '@mui/icons-material/Person';
import BadgeIcon from '@mui/icons-material/Badge';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import ScheduleIcon from '@mui/icons-material/Schedule';
import VerifiedIcon from '@mui/icons-material/Verified';
import WarningIcon from '@mui/icons-material/Warning';
import InfoIcon from '@mui/icons-material/Info';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import WorkIcon from '@mui/icons-material/Work';

function InputField({
  label,
  icon: Icon,
  field,
  type = "text",
  placeholder,
  required = false,
  pattern,
  maxLength,
  form,
  setField,
  isLight,
  getFieldStatus,
}) {
  const iconColorMapLight = {
    doctorId: "#6366f1",
    name: "#2563eb",
    mobile: "#10b981",
    email: "#06b6d4",
    department: "#8b5cf6",
    address: "#ec4899",
    specialization: "#a855f7",
    qualification: "#f59e0b",
    experience: "#f97316",
    consultationFee: "#22c55e",
    availabilityDays: "#8b5cf6",
  };
  const iconColorMapDark = {
    doctorId: "#a5b4fc",
    name: "#60a5fa",
    mobile: "#34d399",
    email: "#22d3ee",
    department: "#c4b5fd",
    address: "#f472b6",
    specialization: "#d8b4fe",
    qualification: "#fbbf24",
    experience: "#fb923c",
    consultationFee: "#86efac",
    availabilityDays: "#c4b5fd",
  };

  const iconColor = (isLight ? iconColorMapLight : iconColorMapDark)[field];

  return (
    <div className="group">
      <label className={`mb-2 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide ${
        isLight ? 'text-slate-700' : 'text-slate-300'
      }`}>
        {Icon && <Icon sx={{ fontSize: 14, color: iconColor }} />}
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        <input
          type={type}
          value={form[field]}
          onChange={(e) => setField(field, e.target.value)}
          placeholder={placeholder}
          required={required}
          maxLength={maxLength}
          pattern={pattern}
          className={`input-fx w-full rounded-xl border px-4 py-3 text-sm font-medium outline-none transition-colors
            focus:ring-2
            ${isLight
              ? 'bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
              : 'bg-slate-800 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white'
            }
            ${getFieldStatus(field) === "error"
              ? 'input-fx-error border-red-400 focus:ring-red-500/20'
              : getFieldStatus(field) === "valid"
                ? 'input-fx-valid border-emerald-400 focus:ring-emerald-500/20'
                : ''
            }`}
        />
        {getFieldStatus(field) === "valid" && (
          <CheckCircleIcon sx={{ fontSize: 18, color: '#10b981' }} className="absolute right-3 top-1/2 -translate-y-1/2" />
        )}
      </div>
      {getFieldStatus(field) === "error" && (
        <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-red-500">
          <ErrorIcon sx={{ fontSize: 12 }} />
          {field === "mobile" ? "10 digits required" :
           field === "email" ? "Valid email required" :
           "Required field"}
        </span>
      )}
    </div>
  );
}

export default function NewDoctorDashboard() {
  const navigate = useNavigate();

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("dashboard-theme");
    return saved === "dark" ? "dark" : "light";
  });

  React.useLayoutEffect(() => {
    const savedDashboardTheme = localStorage.getItem("dashboard-theme");
    if (savedDashboardTheme === "light" || savedDashboardTheme === "dark") {
      setTheme((prev) => (prev === savedDashboardTheme ? prev : savedDashboardTheme));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("dashboard-theme", theme);
    document.body.className = theme;
  }, [theme]);

  useEffect(() => {
    const savedDashboardTheme = localStorage.getItem("dashboard-theme");
    if (savedDashboardTheme === "light" || savedDashboardTheme === "dark") {
      setTheme((prev) => (prev === savedDashboardTheme ? prev : savedDashboardTheme));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("dashboard-theme", theme);
  }, [theme]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e && e.key === "dashboard-theme" && (e.newValue === "light" || e.newValue === "dark")) {
        setTheme((prev) => (prev === e.newValue ? prev : e.newValue));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    const updateTheme = () => {
      const dashboardTheme = localStorage.getItem("dashboard-theme") || "dark";
      setTheme(dashboardTheme);
    };

    updateTheme(); // Set initial theme
    window.addEventListener("storage", updateTheme);

    return () => {
      window.removeEventListener("storage", updateTheme);
    };
  }, []);

  const [form, setForm] = useState({
    doctorId: "",
    name: "",
    mobile: "",
    department: "",
    email: "",
    address: "",
    availabilityDays: "",
    availabilityFrom: "",
    availabilityTo: "",
    specialization: "",
    qualification: "",
    experience: "",
    consultationFee: "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [interactedFields, setInteractedFields] = useState({});
  const [activeTab, setActiveTab] = useState("basic");
  const [isPageLoaded, setIsPageLoaded] = useState(false);
  const [formProgress, setFormProgress] = useState(0);

  useEffect(() => {
    setIsPageLoaded(true);
    calculateProgress();
  }, [form]);

  const calculateProgress = () => {
    const requiredFields = ['doctorId', 'name', 'mobile', 'department', 'email'];
    const optionalFields = ['specialization', 'qualification', 'experience', 'consultationFee', 'address', 'availabilityDays'];
    
    let completed = 0;
    let total = requiredFields.length + optionalFields.length;
    
    requiredFields.forEach(field => {
      if (form[field]?.trim()) completed++;
    });
    
    optionalFields.forEach(field => {
      if (form[field]?.trim()) completed++;
    });
    
    setFormProgress(Math.round((completed / total) * 100));
  };

  const setField = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    setInteractedFields((prev) => ({ ...prev, [k]: true }));
  };

  const validate = () => {
    if (!form.doctorId.trim()) return "Doctor ID is required.";
    if (!form.name.trim()) return "Full name is required.";
    if (!form.mobile.trim()) return "Mobile number is required.";
    if (!/^\d{10}$/.test(form.mobile)) return "Mobile number must be exactly 10 digits.";
    if (!form.department.trim()) return "Department is required.";
    if (!form.email.trim()) return "Email address is required.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return "Please enter a valid email address.";
    return "";
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const msg = validate();
    if (msg) {
      setError(msg);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    try {
      setSaving(true);

      const res = await api.post("/hospital/doctors", {
        doctorId: form.doctorId.toUpperCase(),
        name: form.name,
        mobile: form.mobile,
        department: form.department,
        email: form.email,
        address: form.address,
        specialization: form.specialization,
        qualification: form.qualification,
        experience: form.experience ? parseInt(form.experience) : null,
        consultationFee: form.consultationFee ? parseFloat(form.consultationFee) : null,
        availability: {
          days: form.availabilityDays,
          from: form.availabilityFrom,
          to: form.availabilityTo,
        },
      });

      const tempPassword = res?.data?.tempPassword;
      setSuccess(
        tempPassword
          ? `✅ Doctor registered successfully! Temporary password: ${tempPassword}`
          : "✅ Doctor registered successfully! Redirecting..."
      );

      setTimeout(() => {
        setForm({
          doctorId: "",
          name: "",
          mobile: "",
          department: "",
          email: "",
          address: "",
          availabilityDays: "",
          availabilityFrom: "",
          availabilityTo: "",
          specialization: "",
          qualification: "",
          experience: "",
          consultationFee: "",
        });
        setInteractedFields({});
      }, 800);

      setTimeout(() => navigate(-1), 2500);
    } catch (err) {
      if (err?.response?.status === 401) {
        try {
          await api.post("/auth/logout");
        } catch (_) {}
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }
      setError(err?.response?.data?.message || "❌ Failed to register doctor. Please try again.");
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const toggleTheme = () => {
    setTheme((t) => (t === "light" ? "dark" : "light"));
  };

  const handleCancel = () => {
    const hasChanges = Object.values(form).some((value) => value?.trim() !== "");
    if (hasChanges && !window.confirm("Are you sure? All unsaved changes will be lost.")) {
      return;
    }
    navigate(-1);
  };

  const getFieldStatus = (fieldName) => {
    if (!interactedFields[fieldName]) return "";
    if (!form[fieldName]?.trim()) return "error";
    if (fieldName === "mobile" && !/^\d{10}$/.test(form.mobile)) return "error";
    if (fieldName === "email" && !/^\S+@\S+\.\S+$/.test(form.email)) return "error";
    return "valid";
  };

  const isLight = theme === "light";
  const inputFieldProps = { form, setField, isLight, getFieldStatus };

  return (
    <div className={`relative min-h-screen ${
      isLight ? "bg-blue-100" : "bg-slate-950"
    }`}>

      {/* Main Content */}
      <div className={`relative z-10 min-h-screen p-4 lg:p-6 transition-opacity duration-300 ${
        isPageLoaded ? "opacity-100" : "opacity-0"
      }`}>
        <div className="mx-auto max-w-[1600px]">
          {/* Header */}
          <div className="mb-6 lg:mb-8 flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={handleCancel}
              className={`btn-glow group flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                isLight 
                  ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50' 
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <ArrowBackIcon sx={{ fontSize: 18 }} />
              Back
            </button>

            <div className="flex items-center gap-3">
              
            </div>
          </div>

          {/* Title Section */}
          <div className="mb-6 lg:mb-8">
            <h1 className={`text-2xl lg:text-3xl font-semibold ${
              isLight ? "text-slate-900" : "text-white"
            }`}>
              Doctor Registration
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                isLight ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-blue-900/30 text-blue-300 border-blue-700"
              }`}>
                <MedicalServicesIcon sx={{ fontSize: 12, mr: 0.5 }} />
                New Registration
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

          {/* Main Form Card */}
          <div className={`rounded-xl border shadow-sm overflow-hidden ${
            isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700'
          }`}>
            {/* Form Header */}
            <div className={`p-4 lg:p-6 border-b ${
              isLight ? 'border-slate-200' : 'border-slate-700'
            }`}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-lg lg:text-xl font-bold flex items-center gap-2">
                  <AssignmentIndIcon sx={{ fontSize: 24, color: '#3b82f6' }} />
                  Doctor Information
                </h2>
                
                {/* Tabs */}
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveTab("basic")}
                    className={`btn-glow px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      activeTab === "basic"
                        ? 'bg-emerald-500 text-white'
                        : isLight
                          ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Basic Info
                  </button>
                  <button
                    onClick={() => setActiveTab("professional")}
                    className={`btn-glow px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      activeTab === "professional"
                        ? 'bg-emerald-500 text-white'
                        : isLight
                          ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Professional
                  </button>
                  <button
                    onClick={() => setActiveTab("availability")}
                    className={`btn-glow px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      activeTab === "availability"
                        ? 'bg-emerald-500 text-white'
                        : isLight
                          ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Availability
                  </button>
                </div>
              </div>
            </div>

            {/* Form Body */}
            <form onSubmit={submit} className="p-4 lg:p-6">
              {/* Messages */}
              {error && (
                <div className="mb-6 flex items-center gap-3 p-4 rounded-xl border border-red-200 bg-red-50">
                  <WarningIcon sx={{ fontSize: 20, color: '#ef4444' }} />
                  <span className="text-sm font-semibold text-red-700">{error}</span>
                </div>
              )}
              
              {success && (
                <div className="mb-6 flex items-center gap-3 p-4 rounded-xl border border-emerald-200 bg-emerald-50">
                  <CheckCircleIcon sx={{ fontSize: 20, color: '#10b981' }} />
                  <span className="text-sm font-semibold text-emerald-700">{success}</span>
                </div>
              )}

              {/* Basic Information Tab */}
              {activeTab === "basic" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InputField {...inputFieldProps}
                      label="Doctor ID"
                      icon={BadgeIcon}
                      field="doctorId"
                      placeholder="e.g. DOC-2024-001"
                      required
                    />
                    
                    <InputField {...inputFieldProps}
                      label="Full Name"
                      icon={PersonIcon}
                      field="name"
                      placeholder="e.g. Dr. Aman Sharma"
                      required
                    />
                    
                    <InputField {...inputFieldProps}
                      label="Mobile Number"
                      icon={PhoneIcon}
                      field="mobile"
                      placeholder="9876543210"
                      required
                      maxLength={10}
                    />
                    
                    <InputField {...inputFieldProps}
                      label="Email Address"
                      icon={EmailIcon}
                      field="email"
                      type="email"
                      placeholder="doctor@hospital.com"
                      required
                    />
                    
                    <InputField {...inputFieldProps}
                      label="Department"
                      icon={LocalHospitalIcon}
                      field="department"
                      placeholder="e.g. Cardiology"
                      required
                    />
                    
                    <InputField {...inputFieldProps}
                      label="Address"
                      icon={LocationOnIcon}
                      field="address"
                      placeholder="e.g. Raipur, Chhattisgarh"
                    />
                  </div>
                </div>
              )}

              {/* Professional Information Tab */}
              {activeTab === "professional" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InputField {...inputFieldProps}
                      label="Specialization"
                      icon={MedicalServicesIcon}
                      field="specialization"
                      placeholder="e.g. Interventional Cardiology"
                    />
                    
                    <InputField {...inputFieldProps}
                      label="Qualification"
                      icon={WorkIcon}
                      field="qualification"
                      placeholder="e.g. MD, DM"
                    />
                    
                    <InputField {...inputFieldProps}
                      label="Years of Experience"
                      icon={AccessTimeIcon}
                      field="experience"
                      type="number"
                      placeholder="e.g. 10"
                    />
                    
                    <InputField {...inputFieldProps}
                      label="Consultation Fee (₹)"
                      icon={LocalHospitalIcon}
                      field="consultationFee"
                      type="number"
                      placeholder="e.g. 500"
                    />
                  </div>

                  {/* Info Card */}
                  <div className={`mt-4 p-4 rounded-xl ${
                    isLight ? 'bg-blue-50' : 'bg-blue-900/20'
                  }`}>
                    <div className="flex items-start gap-3">
                      <InfoIcon sx={{ fontSize: 20, color: '#3b82f6' }} />
                      <div>
                        <p className="text-xs font-bold text-blue-500">Professional Information</p>
                        <p className={`text-xs mt-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          Adding professional details helps in better patient matching and department allocation.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Availability Tab */}
              {activeTab === "availability" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InputField {...inputFieldProps}
                      label="Available Days"
                      icon={ScheduleIcon}
                      field="availabilityDays"
                      placeholder="e.g. Mon-Fri / Tue, Thu, Sat"
                    />
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={`mb-2 block text-xs font-black uppercase tracking-wide ${
                          isLight ? 'text-slate-700' : 'text-slate-300'
                        }`}>
                          From
                        </label>
                        <input
                          type="time"
                          value={form.availabilityFrom}
                          onChange={(e) => setField("availabilityFrom", e.target.value)}
                          className={`input-fx w-full rounded-xl border px-4 py-3 text-sm font-medium outline-none transition-colors
                            focus:ring-2
                            ${isLight 
                              ? 'bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20' 
                              : 'bg-slate-800 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white'
                            }`}
                        />
                      </div>
                      
                      <div>
                        <label className={`mb-2 block text-xs font-black uppercase tracking-wide ${
                          isLight ? 'text-slate-700' : 'text-slate-300'
                        }`}>
                          To
                        </label>
                        <input
                          type="time"
                          value={form.availabilityTo}
                          onChange={(e) => setField("availabilityTo", e.target.value)}
                          className={`input-fx w-full rounded-xl border px-4 py-3 text-sm font-medium outline-none transition-colors
                            focus:ring-2
                            ${isLight 
                              ? 'bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20' 
                              : 'bg-slate-800 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white'
                            }`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Availability Preview */}
                  {(form.availabilityDays || form.availabilityFrom || form.availabilityTo) && (
                    <div className={`mt-4 p-4 rounded-xl ${
                      isLight ? 'bg-purple-50' : 'bg-purple-900/20'
                    }`}>
                      <h3 className="text-sm font-bold flex items-center gap-2 mb-2">
                        <ScheduleIcon sx={{ fontSize: 16, color: '#8b5cf6' }} />
                        Availability Summary
                      </h3>
                      <div className="space-y-1">
                        {form.availabilityDays && (
                          <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                            <span className="font-bold">Days:</span> {form.availabilityDays}
                          </p>
                        )}
                        {(form.availabilityFrom || form.availabilityTo) && (
                          <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                            <span className="font-bold">Time:</span> {form.availabilityFrom || '--'} to {form.availabilityTo || '--'}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Form Actions */}
              <div className={`mt-8 flex flex-col justify-end gap-3 border-t pt-6 sm:flex-row ${
                isLight ? 'border-slate-200' : 'border-slate-700'
              }`}>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className={`btn-glow flex items-center justify-center gap-2 rounded-xl border px-6 py-3 text-sm font-semibold transition-colors disabled:opacity-50 ${
                    isLight 
                      ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50' 
                      : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <CancelIcon sx={{ fontSize: 18 }} />
                  Cancel
                </button>
                
                <button
                  type="submit"
                  disabled={saving || !form.doctorId || !form.name || !form.mobile || !form.department || !form.email}
                  className="btn-glow flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Registering...
                    </>
                  ) : (
                    <>
                      <SaveIcon sx={{ fontSize: 18 }} />
                      Register Doctor
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Quick Tips */}
          {false && (
          <div className={`mt-6 p-4 rounded-xl border ${
            isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700'
          }`}>
            <div className="flex items-start gap-3">
              <InfoIcon sx={{ fontSize: 20, color: '#3b82f6' }} />
              <div>
                <p className="text-sm font-bold">Registration Tips</p>
                <ul className={`mt-2 space-y-1 text-xs ${
                  isLight ? 'text-slate-600' : 'text-slate-400'
                }`}>
                  <li>• Doctor ID should be unique and follow hospital format</li>
                  <li>• Mobile number must be 10 digits without country code</li>
                  <li>• Email will be used for login credentials</li>
                  <li>• Temporary password will be generated automatically</li>
                </ul>
              </div>
            </div>
          </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .btn-glow {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          transform: translateZ(0);
          transition:
            transform 160ms ease,
            box-shadow 200ms ease,
            filter 200ms ease;
          box-shadow:
            0 10px 20px rgba(15, 23, 42, 0.10),
            0 0 0 1px rgba(15, 23, 42, 0.06) inset;
        }

        .btn-glow::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          opacity: 0.85;
          background:
            radial-gradient(70% 120% at 12% 0%, rgba(255, 255, 255, 0.55), rgba(255, 255, 255, 0) 62%),
            radial-gradient(70% 110% at 100% 100%, rgba(59, 130, 246, 0.22), rgba(255, 255, 255, 0) 60%);
          mix-blend-mode: soft-light;
        }

        .btn-glow::after {
          content: "";
          position: absolute;
          top: -50%;
          left: -70%;
          width: 60%;
          height: 220%;
          z-index: 0;
          pointer-events: none;
          background: linear-gradient(
            90deg,
            rgba(255, 255, 255, 0),
            rgba(255, 255, 255, 0.55),
            rgba(255, 255, 255, 0)
          );
          transform: rotate(14deg) translateX(-140%);
          transition: transform 520ms ease;
          opacity: 0.0;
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
            0 14px 28px rgba(15, 23, 42, 0.14),
            0 0 0 1px rgba(255, 255, 255, 0.22) inset,
            0 0 18px rgba(59, 130, 246, ${isLight ? "0.22" : "0.32"});
        }

        .btn-glow:hover::after {
          opacity: 0.9;
          transform: rotate(14deg) translateX(240%);
        }

        .btn-glow:active {
          transform: translateY(0px) scale(0.99);
          box-shadow:
            0 10px 18px rgba(15, 23, 42, 0.14),
            0 0 14px rgba(59, 130, 246, ${isLight ? "0.22" : "0.32"});
        }

        .btn-glow:focus-visible {
          outline: none;
          box-shadow:
            0 0 0 3px rgba(59, 130, 246, 0.25),
            0 14px 28px rgba(15, 23, 42, 0.14),
            0 0 18px rgba(59, 130, 246, ${isLight ? "0.22" : "0.32"});
        }

        .input-fx {
          transition:
            box-shadow 200ms ease,
            border-color 200ms ease,
            transform 160ms ease,
            filter 200ms ease;
          box-shadow:
            0 8px 16px rgba(15, 23, 42, 0.04),
            0 0 0 1px rgba(15, 23, 42, 0.03) inset;
        }

        .input-fx:focus {
          transform: translateY(-1px);
          filter: saturate(1.03);
          box-shadow:
            0 16px 34px rgba(15, 23, 42, 0.10),
            0 0 0 1px rgba(59, 130, 246, 0.18) inset,
            0 0 22px rgba(59, 130, 246, ${isLight ? "0.18" : "0.26"});
        }

        .input-fx:not(:focus):not(:placeholder-shown) {
          box-shadow:
            0 12px 24px rgba(15, 23, 42, 0.08),
            0 0 0 1px rgba(59, 130, 246, 0.10) inset;
        }

        .input-fx-valid {
          box-shadow:
            0 12px 24px rgba(15, 23, 42, 0.08),
            0 0 0 1px rgba(16, 185, 129, 0.20) inset,
            0 0 16px rgba(16, 185, 129, ${isLight ? "0.12" : "0.20"});
        }

        .input-fx-error {
          box-shadow:
            0 12px 24px rgba(15, 23, 42, 0.08),
            0 0 0 1px rgba(239, 68, 68, 0.22) inset,
            0 0 16px rgba(239, 68, 68, ${isLight ? "0.12" : "0.20"});
        }

        @media (prefers-reduced-motion: reduce) {
          .btn-glow,
          .btn-glow::after,
          .input-fx {
            transition: none;
          }
          .btn-glow:hover,
          .btn-glow:active,
          .input-fx:focus {
            transform: none;
          }
        }
      `}</style>
    </div>
  );
}
