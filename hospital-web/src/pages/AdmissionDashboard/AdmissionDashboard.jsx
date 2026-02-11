import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../../utils/api";
import "./AdmissionDashboard.css";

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
    // keep consistent
    localStorage.setItem("dashboard-theme", theme);
    
    // Add body class for theme
    document.body.className = theme;
  }, [theme]);

  const patient = useMemo(() => {
    if (passed) return passed;

    // fallback safe (if opened directly)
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
  const [hoveredStep, setHoveredStep] = useState(null);
  const [isPageLoaded, setIsPageLoaded] = useState(false);

  useEffect(() => {
    setIsPageLoaded(true);
  }, []);

  const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const etaText = useMemo(() => {
    const sec = Number(patient.etaSec || 0);
    if (!sec) return "—";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  }, [patient.etaSec]);

  const isCritical = patient.severity === "CRITICAL";

  const identityMeta = useMemo(() => {
    const t = (form.identity_type || "").toUpperCase();
    const map = {
      AADHAR: { label: "Aadhar Number", placeholder: "Enter Aadhar number" },
      PAN: { label: "PAN Number", placeholder: "Enter PAN number" },
      DRIVING_LICENSE: {
        label: "Driving License Number",
        placeholder: "Enter driving license number",
      },
      VOTER_ID: { label: "Voter ID Number", placeholder: "Enter voter id number" },
      PASSPORT: { label: "Passport Number", placeholder: "Enter passport number" },
    };
    return map[t] || { label: "Identity Number", placeholder: "Enter identity number" };
  }, [form.identity_type]);

  const validate = () => {
    if (!form.name.trim()) return "Patient name is required";
    if (!form.relative_phone.trim()) return "Relative phone is required";
    if (form.relative_phone.trim().length < 8) return "Enter valid phone number";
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
      // Patient.js model fields only
      const payload = {
        name: form.name.trim(),
        relative_phone: form.relative_phone.trim(),
        age: form.age === "" ? null : Number(form.age),
        gender: form.gender || null,
        symptoms: form.symptoms || null,
        diagnosis: form.diagnosis || null,
        treatment_summary: form.treatment_summary || null,
        discharge_status: form.discharge_status || null,
      };

      await api.post("/patients", payload);

      setToast({ type: "success", msg: "✅ Admission saved successfully!" });
      setTimeout(() => navigate("/dashboard"), 1200);
    } catch (e) {
      setToast({
        type: "error",
        msg: "❌ Save failed (check backend route). UI is ready — connect correct API endpoint for patients.",
      });
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const onAssignDoctor = () => {
    setToast({ type: "success", msg: "👨‍⚕️ Assign Doctor: select & assign doctor (connect API)" });
    setTimeout(() => setToast(null), 3000);
  };

  const back = () => {
    navigate("/dashboard");
  };

  const handleStepClick = (step) => {
    setHoveredStep(step);
    // Scroll to form
    document.querySelector('.ad-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className={`ad-page ${theme} ${isPageLoaded ? 'loaded' : ''}`}>
      <div className="ad-glow ad-glow-1" />
      <div className="ad-glow ad-glow-2" />

      <div className="ad-wrap">
        <div className="ad-top">
          <button className="ad-back" onClick={back}>
            ← Back
          </button>

          <div className="ad-topRight">
            <button
              className="ad-theme"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            >
              {theme === "light" ? "🌙 Dark" : "☀️ Light"}
            </button>
          </div>
        </div>

        <div className="ad-head">
          <div className="ad-titleBlock">
            <div className="ad-title">Admission Dashboard</div>
            <div className="ad-sub">{passedHospital}</div>
          </div>

          <div className={`ad-pill ${isCritical ? "ad-pill-red" : "ad-pill-green"}`}>
            {isCritical ? "🚨 RED EMERGENCY" : "✅ GREEN EMERGENCY"} •{" "}
            {patient.status?.replace("_", " ")}
          </div>
        </div>

        <div className="ad-grid">
          {/* Left summary */}
          <div className="ad-card ad-summary">
            <div className="ad-cardTitle">Incoming Details</div>

            <div 
              className="ad-mini"
              onMouseEnter={() => setHoveredStep('patient')}
              onMouseLeave={() => setHoveredStep(null)}
            >
              <div className="ad-k">Patient</div>
              <div className="ad-v">{patient.name || "—"}</div>
            </div>
            <div 
              className="ad-mini"
              onMouseEnter={() => setHoveredStep('ambulance')}
              onMouseLeave={() => setHoveredStep(null)}
            >
              <div className="ad-k">Ambulance</div>
              <div className="ad-v">{patient.vehicle || "—"}</div>
            </div>
            <div 
              className="ad-mini"
              onMouseEnter={() => setHoveredStep('distance')}
              onMouseLeave={() => setHoveredStep(null)}
            >
              <div className="ad-k">Distance</div>
              <div className="ad-v">
                {patient.distanceKm ? `${patient.distanceKm} km` : "—"}
              </div>
            </div>
            <div 
              className="ad-mini"
              onMouseEnter={() => setHoveredStep('eta')}
              onMouseLeave={() => setHoveredStep(null)}
            >
              <div className="ad-k">ETA</div>
              <div className="ad-v">{etaText}</div>
            </div>

            <div className="ad-divider" />

            <div 
              className="ad-step"
              onClick={() => handleStepClick(1)}
              onMouseEnter={() => setHoveredStep(1)}
              onMouseLeave={() => setHoveredStep(null)}
            >
              <div className="ad-stepDot" />
              <div>
                <div className="ad-stepT">Step 1</div>
                <div className="ad-stepS">Confirm patient basics</div>
              </div>
            </div>
            <div 
              className="ad-step"
              onClick={() => handleStepClick(2)}
              onMouseEnter={() => setHoveredStep(2)}
              onMouseLeave={() => setHoveredStep(null)}
            >
              <div className="ad-stepDot" />
              <div>
                <div className="ad-stepT">Step 2</div>
                <div className="ad-stepS">Fill symptoms & diagnosis</div>
              </div>
            </div>
            <div 
              className="ad-step"
              onClick={() => handleStepClick(3)}
              onMouseEnter={() => setHoveredStep(3)}
              onMouseLeave={() => setHoveredStep(null)}
            >
              <div className="ad-stepDot" />
              <div>
                <div className="ad-stepT">Step 3</div>
                <div className="ad-stepS">Save admission</div>
              </div>
            </div>
          </div>

          {/* Right form */}
          <div className="ad-card ad-form">
            <div className="ad-cardTitle">Admission Form</div>

            {toast ? <div className={`ad-toast ${toast.type}`}>{toast.msg}</div> : null}

            <div className="ad-row">
              <div className="ad-field">
                <label>Patient Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => setField("name", e.target.value)}
                  placeholder="Enter patient name"
                />
              </div>

              <div className="ad-field">
                <label>Relative Phone *</label>
                <input
                  value={form.relative_phone}
                  onChange={(e) => setField("relative_phone", e.target.value)}
                  placeholder="Enter relative mobile number"
                />
              </div>
            </div>

            <div className="ad-row">
              <div className="ad-field">
                <label>Age</label>
                <input
                  type="number"
                  value={form.age}
                  onChange={(e) => setField("age", e.target.value)}
                  placeholder="Age"
                />
              </div>

              <div className="ad-field">
                <label>Gender</label>
                <select value={form.gender} onChange={(e) => setField("gender", e.target.value)}>
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="ad-row">
              <div className="ad-field">
                <label>Status</label>
                <select
                  value={form.discharge_status}
                  onChange={(e) => setField("discharge_status", e.target.value)}
                >
                  <option value="ADMITTED">ADMITTED</option>
                  <option value="DISCHARGED">DISCHARGED</option>
                  <option value="REFERRED">REFERRED</option>
                </select>
              </div>

              <div className="ad-field">
                <label>Patient Identity</label>
                <select
                  value={form.identity_type}
                  onChange={(e) => {
                    const v = e.target.value;
                    setField("identity_type", v);
                    setField("identity_number", "");
                  }}
                >
                  <option value="">Select</option>
                  <option value="AADHAR">Aadhar Card</option>
                  <option value="PAN">PAN Card</option>
                  <option value="DRIVING_LICENSE">Driving License</option>
                  <option value="VOTER_ID">Voter ID</option>
                  <option value="PASSPORT">Passport</option>
                </select>
              </div>
            </div>

            {form.identity_type ? (
              <div className="ad-row">
                <div className="ad-field full">
                  <label>{identityMeta.label}</label>
                  <input
                    value={form.identity_number}
                    onChange={(e) => setField("identity_number", e.target.value)}
                    placeholder={identityMeta.placeholder}
                    inputMode="text"
                  />
                </div>
              </div>
            ) : null}

            <div className="ad-row">
              <div className="ad-field full">
                <label>Symptoms</label>
                <textarea
                  rows="3"
                  value={form.symptoms}
                  onChange={(e) => setField("symptoms", e.target.value)}
                  placeholder="Write symptoms..."
                />
              </div>
            </div>

            <div className="ad-row">
              <div className="ad-field full">
                <label>Diagnosis</label>
                <textarea
                  rows="3"
                  value={form.diagnosis}
                  onChange={(e) => setField("diagnosis", e.target.value)}
                  placeholder="Write diagnosis..."
                />
              </div>
            </div>

            <div className="ad-row">
              <div className="ad-field full">
                <label>Treatment Summary</label>
                <textarea
                  rows="3"
                  value={form.treatment_summary}
                  onChange={(e) => setField("treatment_summary", e.target.value)}
                  placeholder="Write treatment summary..."
                />
              </div>
            </div>

            {/* Assign Doctor on left side, Cancel/Save on right */}
            <div className="ad-actions">
              <button className="ad-btn assign" onClick={onAssignDoctor} type="button">
                Assign Doctor
              </button>
              <button className="ad-btn ghost" onClick={back}>
                Cancel
              </button>
              <button className="ad-btn solid" onClick={saveAdmission} disabled={saving}>
                {saving ? "Saving..." : "Save Admission"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}