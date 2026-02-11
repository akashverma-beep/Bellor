import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";
import "./NewDoctorDashboard.css";

export default function NewDoctorDashboard() {
  const navigate = useNavigate();

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("bellor_theme");
    return saved === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    localStorage.setItem("bellor_theme", theme);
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
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [interactedFields, setInteractedFields] = useState({});

  const set = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    setInteractedFields(prev => ({ ...prev, [k]: true }));
  };

  const validate = () => {
    if (!form.name.trim()) return "Full name is required.";
    if (!form.mobile.trim()) return "Mobile number is required.";
    if (!form.department.trim()) return "Department is required.";
    if (!form.doctorId.trim()) return "Doctor ID is required.";
    if (!form.email.trim()) return "Email address is required.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return "Please enter a valid email address.";
    if (!/^\d{10}$/.test(form.mobile)) return "Mobile number must be exactly 10 digits.";
    return "";
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setOk("");

    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }

    try {
      setSaving(true);

      // Show saving animation
      await new Promise(resolve => setTimeout(resolve, 600));

      await api.post("/admin/doctors", {
        id: form.doctorId,
        name: form.name,
        mobile: form.mobile,
        department: form.department,
        email: form.email,
        address: form.address,
        availability: {
          days: form.availabilityDays,
          from: form.availabilityFrom,
          to: form.availabilityTo,
        },
      });

      setOk("🎉 Doctor registered successfully! Redirecting...");
      
      // Clear form after successful submission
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
        });
        setInteractedFields({});
      }, 800);
      
      setTimeout(() => navigate(-1), 2000);
    } catch (err) {
      if (err?.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }
      setError(err?.response?.data?.message || "❌ Failed to register doctor. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const toggleTheme = () => {
    setTheme((t) => (t === "light" ? "dark" : "light"));
  };

  const handleCancel = () => {
    const hasChanges = Object.values(form).some(value => value.trim() !== "");
    if (hasChanges && !window.confirm("⚠️ Are you sure? All unsaved changes will be lost.")) {
      return;
    }
    navigate(-1);
  };

  const getFieldStatus = (fieldName) => {
    if (!interactedFields[fieldName]) return "";
    if (!form[fieldName]?.trim() && fieldName !== "address" && fieldName !== "availabilityDays") return "error";
    return "valid";
  };

  return (
    <div className="ndoc-page" data-theme={theme}>
      <header className="ndoc-top">
        <div className="ndoc-left">
          <div className="ndoc-title">
            <span>👨‍⚕️</span>
            Doctor Registration Form
          </div>
        </div>

        <div className="ndoc-right">
          <button className="ndoc-theme" onClick={toggleTheme}>
            {theme === "light" ? "🌙 Dark Mode" : "☀️ Light Mode"}
          </button>
          <button className="ndoc-back" onClick={handleCancel}>
            ← Back to Dashboard
          </button>
        </div>
      </header>

      <section className="ndoc-card">
        <form className="ndoc-form" onSubmit={submit}>
          <div className="ndoc-grid">
            <div className="ndoc-field">
              <label>Doctor ID *</label>
              <input 
                value={form.doctorId} 
                onChange={(e) => set("doctorId", e.target.value.toUpperCase())} 
                placeholder="e.g. DOC-102" 
                required
                className={getFieldStatus("doctorId") === "error" ? "error" : ""}
              />
              {getFieldStatus("doctorId") === "error" && (
                <span className="field-error" style={{color: 'var(--danger)', fontSize: '12px', marginTop: '6px', display: 'block'}}>
                  ⚠️ Required field
                </span>
              )}
            </div>

            <div className="ndoc-field">
              <label>Full Name *</label>
              <input 
                value={form.name} 
                onChange={(e) => set("name", e.target.value)} 
                placeholder="e.g. Dr. Aman Sharma" 
                required
                className={getFieldStatus("name") === "error" ? "error" : ""}
              />
              {getFieldStatus("name") === "error" && (
                <span className="field-error" style={{color: 'var(--danger)', fontSize: '12px', marginTop: '6px', display: 'block'}}>
                  ⚠️ Required field
                </span>
              )}
            </div>

            <div className="ndoc-field">
              <label>Mobile Number *</label>
              <input 
                value={form.mobile} 
                onChange={(e) => set("mobile", e.target.value.replace(/\D/g, '').slice(0, 10))} 
                placeholder="e.g. 9876543210" 
                maxLength="10"
                required
                className={getFieldStatus("mobile") === "error" ? "error" : ""}
              />
              {getFieldStatus("mobile") === "error" && (
                <span className="field-error" style={{color: 'var(--danger)', fontSize: '12px', marginTop: '6px', display: 'block'}}>
                  ⚠️ 10 digits required
                </span>
              )}
            </div>

            <div className="ndoc-field">
              <label>Department *</label>
              <input 
                value={form.department} 
                onChange={(e) => set("department", e.target.value)} 
                placeholder="e.g. Cardiology" 
                required
                className={getFieldStatus("department") === "error" ? "error" : ""}
              />
              {getFieldStatus("department") === "error" && (
                <span className="field-error" style={{color: 'var(--danger)', fontSize: '12px', marginTop: '6px', display: 'block'}}>
                  ⚠️ Required field
                </span>
              )}
            </div>

            <div className="ndoc-field">
              <label>Email Address *</label>
              <input 
                type="email"
                value={form.email} 
                onChange={(e) => set("email", e.target.value)} 
                placeholder="e.g. doctor@gmail.com" 
                required
                className={getFieldStatus("email") === "error" ? "error" : ""}
              />
              {getFieldStatus("email") === "error" && (
                <span className="field-error" style={{color: 'var(--danger)', fontSize: '12px', marginTop: '6px', display: 'block'}}>
                  ⚠️ Valid email required
                </span>
              )}
            </div>

            <div className="ndoc-field">
              <label>Address</label>
              <input 
                value={form.address} 
                onChange={(e) => set("address", e.target.value)} 
                placeholder="e.g. Raipur, Chhattisgarh" 
              />
            </div>

            <div className="ndoc-field">
              <label>Availability Days</label>
              <input
                value={form.availabilityDays}
                onChange={(e) => set("availabilityDays", e.target.value)}
                placeholder="e.g. Mon-Fri / Tue, Thu, Sat"
              />
            </div>

            <div className="ndoc-field">
              <label>Availability From</label>
              <input
                type="time"
                value={form.availabilityFrom}
                onChange={(e) => set("availabilityFrom", e.target.value)}
                className="time-input"
              />
            </div>

            <div className="ndoc-field">
              <label>Availability To</label>
              <input
                type="time"
                value={form.availabilityTo}
                onChange={(e) => set("availabilityTo", e.target.value)}
                className="time-input"
              />
            </div>
          </div>

          {error ? (
            <div className="ndoc-msg ndoc-err">
              <span style={{ fontSize: '18px', marginRight: '8px' }}>⚠️</span>
              {error}
            </div>
          ) : null}
          {ok ? (
            <div className="ndoc-msg ndoc-ok">
              <span style={{ fontSize: '18px', marginRight: '8px' }}>✅</span>
              {ok}
            </div>
          ) : null}

          <div className="ndoc-actions">
            <button 
              type="button" 
              className="ndoc-cancel" 
              onClick={handleCancel} 
              disabled={saving}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="ndoc-save" 
              disabled={saving || !form.doctorId || !form.name || !form.mobile || !form.department || !form.email}
            >
              {saving ? (
                <>
                  <span className="saving-dots">
                    <span>●</span>
                    <span>●</span>
                    <span>●</span>
                  </span>
                  {" Saving"}
                </>
              ) : (
                <>
                  <span style={{ 
                    marginRight: '12px', 
                    fontSize: '22px', 
                    filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.4))',
                    display: 'inline-flex',
                    alignItems: 'center',
                    textShadow: '0 2px 4px rgba(0,0,0,0.5)'
                  }}>
                    👨‍⚕️
                  </span>
                  <span style={{ 
                    fontWeight: '1200',
                    fontSize: '17px',
                    letterSpacing: '1px',
                    textShadow: '0 2px 4px rgba(0,0,0,0.5)'
                  }}>
                    REGISTER DOCTOR
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}