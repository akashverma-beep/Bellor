// NewDoctorDashboard.jsx - Professional Edition
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";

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

export default function NewDoctorDashboard() {
  const navigate = useNavigate();

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("bellor_theme");
    return saved === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    localStorage.setItem("bellor_theme", theme);
    document.body.className = theme;
  }, [theme]);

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

  const InputField = ({ label, icon: Icon, field, type = "text", placeholder, required = false, pattern, maxLength }) => (
    <div className="group">
      <label className={`mb-2 flex items-center gap-1 text-xs font-black uppercase tracking-wide ${
        isLight ? 'text-slate-700' : 'text-slate-300'
      }`}>
        {Icon && <Icon sx={{ fontSize: 14 }} />}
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
          className={`w-full rounded-xl border px-4 py-3.5 text-sm font-bold outline-none transition-all duration-300 
            focus:ring-2 focus:scale-[1.01] group-hover:shadow-md
            ${isLight 
              ? 'bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20' 
              : 'bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white'
            } 
            ${getFieldStatus(field) === "error" 
              ? 'border-red-400 focus:ring-red-500/20' 
              : getFieldStatus(field) === "valid" 
                ? 'border-emerald-400 focus:ring-emerald-500/20' 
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

  return (
    <div className={`relative min-h-screen overflow-hidden ${
      isLight 
        ? 'bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100' 
        : 'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950'
    }`}>
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob" />
        <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000" />
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000" />
      </div>

      {/* Main Content */}
      <div className={`relative z-10 min-h-screen p-4 lg:p-6 transition-opacity duration-700 ${
        isPageLoaded ? "opacity-100" : "opacity-0"
      }`}>
        <div className="mx-auto max-w-[1600px]">
          {/* Header */}
          <div className="mb-6 lg:mb-8 flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={handleCancel}
              className={`group flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-all duration-300 hover:-translate-x-1 hover:shadow-lg ${
                isLight 
                  ? 'border-slate-200 bg-white/90 text-slate-700 hover:bg-white' 
                  : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <ArrowBackIcon sx={{ fontSize: 18 }} className="group-hover:-translate-x-1 transition-transform" />
              Back
            </button>

            <div className="flex items-center gap-3">
              <button
                onClick={toggleTheme}
                className={`p-2.5 rounded-xl border transition-all duration-300 hover:scale-110 ${
                  isLight 
                    ? 'border-slate-200 bg-white/90 text-slate-700 hover:bg-white' 
                    : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {theme === "light" ? <DarkModeIcon sx={{ fontSize: 20 }} /> : <LightModeIcon sx={{ fontSize: 20 }} />}
              </button>
            </div>
          </div>

          {/* Title Section */}
          <div className="mb-6 lg:mb-8">
            <h1 className="text-3xl lg:text-4xl font-black bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              Doctor Registration
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-blue-500 to-purple-500 text-white`}>
                <MedicalServicesIcon sx={{ fontSize: 12, mr: 0.5 }} />
                New Registration
              </span>
              <span className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                <AccessTimeIcon sx={{ fontSize: 14, mr: 0.5 }} />
                {new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}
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

          {/* Main Form Card */}
          <div className={`rounded-2xl border shadow-2xl backdrop-blur-xl overflow-hidden ${
            isLight ? 'bg-white/95 border-slate-200' : 'bg-slate-900/95 border-slate-700'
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
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
                      activeTab === "basic"
                        ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                        : isLight
                          ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Basic Info
                  </button>
                  <button
                    onClick={() => setActiveTab("professional")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
                      activeTab === "professional"
                        ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                        : isLight
                          ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Professional
                  </button>
                  <button
                    onClick={() => setActiveTab("availability")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${
                      activeTab === "availability"
                        ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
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
                <div className="mb-6 flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30">
                  <WarningIcon sx={{ fontSize: 20, color: '#ef4444' }} />
                  <span className="text-sm font-bold text-red-500">{error}</span>
                </div>
              )}
              
              {success && (
                <div className="mb-6 flex items-center gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                  <CheckCircleIcon sx={{ fontSize: 20, color: '#10b981' }} />
                  <span className="text-sm font-bold text-emerald-500">{success}</span>
                </div>
              )}

              {/* Basic Information Tab */}
              {activeTab === "basic" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <InputField
                      label="Doctor ID"
                      icon={BadgeIcon}
                      field="doctorId"
                      placeholder="e.g. DOC-2024-001"
                      required
                    />
                    
                    <InputField
                      label="Full Name"
                      icon={PersonIcon}
                      field="name"
                      placeholder="e.g. Dr. Aman Sharma"
                      required
                    />
                    
                    <InputField
                      label="Mobile Number"
                      icon={PhoneIcon}
                      field="mobile"
                      placeholder="9876543210"
                      required
                      maxLength={10}
                    />
                    
                    <InputField
                      label="Email Address"
                      icon={EmailIcon}
                      field="email"
                      type="email"
                      placeholder="doctor@hospital.com"
                      required
                    />
                    
                    <InputField
                      label="Department"
                      icon={LocalHospitalIcon}
                      field="department"
                      placeholder="e.g. Cardiology"
                      required
                    />
                    
                    <InputField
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
                    <InputField
                      label="Specialization"
                      icon={MedicalServicesIcon}
                      field="specialization"
                      placeholder="e.g. Interventional Cardiology"
                    />
                    
                    <InputField
                      label="Qualification"
                      icon={WorkIcon}
                      field="qualification"
                      placeholder="e.g. MD, DM"
                    />
                    
                    <InputField
                      label="Years of Experience"
                      icon={AccessTimeIcon}
                      field="experience"
                      type="number"
                      placeholder="e.g. 10"
                    />
                    
                    <InputField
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
                    <InputField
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
                          className={`w-full rounded-xl border px-4 py-3.5 text-sm font-bold outline-none transition-all duration-300 
                            focus:ring-2 focus:scale-[1.01]
                            ${isLight 
                              ? 'bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20' 
                              : 'bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white'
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
                          className={`w-full rounded-xl border px-4 py-3.5 text-sm font-bold outline-none transition-all duration-300 
                            focus:ring-2 focus:scale-[1.01]
                            ${isLight 
                              ? 'bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20' 
                              : 'bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white'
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
                  className="flex items-center justify-center gap-2 rounded-xl border px-6 py-3.5 text-sm font-bold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50 ${
                    isLight 
                      ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50' 
                      : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }"
                >
                  <CancelIcon sx={{ fontSize: 18 }} />
                  Cancel
                </button>
                
                <button
                  type="submit"
                  disabled={saving || !form.doctorId || !form.name || !form.mobile || !form.department || !form.email}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 px-8 py-3.5 text-sm font-bold text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-50 disabled:hover:translate-y-0"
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
          <div className={`mt-6 p-4 rounded-xl border ${
            isLight ? 'bg-white/80 border-slate-200' : 'bg-slate-800/80 border-slate-700'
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
        </div>
      </div>

      <style jsx>{`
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
      `}</style>
    </div>
  );
}