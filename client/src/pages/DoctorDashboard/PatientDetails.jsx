import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import "./PatientDetails.css";

export default function PatientDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();

  // keep same theme used in dashboard
  const [theme, setTheme] = useState(() => localStorage.getItem("bellor_theme") || "light");

  useEffect(() => {
    const t = localStorage.getItem("bellor_theme") || "light";
    setTheme(t);
  }, []);

  // patient comes from DoctorDashboard state: { state: { patient: p } }
  const passedPatient = location?.state?.patient || null;

  // fallback dummy if opened directly via URL
  const patient = useMemo(() => {
    if (passedPatient) return passedPatient;

    // fallback mock by id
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

  const [activeTab, setActiveTab] = useState("vitals"); // vitals | diagnosis | prescription | reports

  // vitals form (dummy interactive)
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

  const back = () => navigate("/doctor-dashboard");

  const pillClass = isCritical ? "pd-pill pd-pill-red" : "pd-pill pd-pill-green";

  const saveVitals = () => {
    // dummy save + small success toast feel (CSS pulse)
    const btn = document.querySelector(".pd-primary");
    if (!btn) return;
    btn.classList.remove("pd-saved");
    void btn.offsetWidth;
    btn.classList.add("pd-saved");
  };

  const addMedicine = () => {
    setPrescription((prev) => [
      ...prev,
      { name: "New Medicine", dose: "—", freq: "—", days: "—" },
    ]);
  };

  const updateMed = (idx, key, value) => {
    setPrescription((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [key]: value } : m))
    );
  };

  const removeMed = (idx) => {
    setPrescription((prev) => prev.filter((_, i) => i !== idx));
  };

  const uploadReport = () => {
    setReports((prev) => [
      { name: `Report ${prev.length + 1}`, date: "Today", status: "Uploaded" },
      ...prev,
    ]);
  };

  return (
    <div className="pd-page" data-theme={theme}>
      {/* top blur background */}
      <div className="pd-glow pd-glow-1" />
      <div className="pd-glow pd-glow-2" />

      <div className="pd-wrap">
        {/* Back */}
        <button className="pd-back" onClick={back}>
          ← Back to Dashboard
        </button>

        {/* Header */}
        <div className="pd-head">
          <div className="pd-titleBlock">
            <div className="pd-name">{patient.name}</div>
            <div className="pd-sub">Patient ID: {patient.id}</div>
          </div>

          <div className="pd-badges">
            <span className={pillClass}>{patient.status}</span>
            <span className="pd-pill pd-pill-gray">{patient.caseType}</span>
          </div>
        </div>

        {/* Info bar (like figma) */}
        <div className="pd-infoBar">
          <div className="pd-info">
            <div className="pd-k">Age</div>
            <div className="pd-v">{patient.age} years</div>
          </div>
          <div className="pd-info">
            <div className="pd-k">Gender</div>
            <div className="pd-v">{patient.gender}</div>
          </div>
          <div className="pd-info">
            <div className="pd-k">Ward - Bed</div>
            <div className="pd-v">
              {patient.ward} • {patient.bed}
            </div>
          </div>
          <div className="pd-info">
            <div className="pd-k">Admission</div>
            <div className="pd-v">Today, 12:30 PM</div>
          </div>
          <div className="pd-info">
            <div className="pd-k">Doctor</div>
            <div className="pd-v">Dr. Mehta</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="pd-tabs">
          <button
            className={`pd-tab ${activeTab === "vitals" ? "pd-tab-active" : ""}`}
            onClick={() => setActiveTab("vitals")}
          >
            <span className="pd-tabDot" />
            Vitals
          </button>

          <button
            className={`pd-tab ${activeTab === "diagnosis" ? "pd-tab-active" : ""}`}
            onClick={() => setActiveTab("diagnosis")}
          >
            <span className="pd-tabDot" />
            Diagnosis
          </button>

          <button
            className={`pd-tab ${activeTab === "prescription" ? "pd-tab-active" : ""}`}
            onClick={() => setActiveTab("prescription")}
          >
            <span className="pd-tabDot" />
            Prescription
          </button>

          <button
            className={`pd-tab ${activeTab === "reports" ? "pd-tab-active" : ""}`}
            onClick={() => setActiveTab("reports")}
          >
            <span className="pd-tabDot" />
            Reports
          </button>
        </div>

        {/* Content */}
        <div className="pd-card">
          {activeTab === "vitals" && (
            <div className="pd-animIn">
              <div className="pd-cardTitle">Patient Vitals</div>

              <div className="pd-grid2">
                <div className="pd-field">
                  <label>Blood Pressure</label>
                  <input
                    value={vitals.bp}
                    onChange={(e) => setVitals({ ...vitals, bp: e.target.value })}
                    placeholder="140/90"
                  />
                </div>
                <div className="pd-field">
                  <label>Pulse Rate (bpm)</label>
                  <input
                    value={vitals.pulse}
                    onChange={(e) => setVitals({ ...vitals, pulse: e.target.value })}
                    placeholder="95"
                  />
                </div>
                <div className="pd-field">
                  <label>SPO2 (%)</label>
                  <input
                    value={vitals.spo2}
                    onChange={(e) => setVitals({ ...vitals, spo2: e.target.value })}
                    placeholder="94"
                  />
                </div>
                <div className="pd-field">
                  <label>Temperature (°F)</label>
                  <input
                    value={vitals.temp}
                    onChange={(e) => setVitals({ ...vitals, temp: e.target.value })}
                    placeholder="99.2"
                  />
                </div>
              </div>

              <div className="pd-sync">
                <div className="pd-syncIcon">📡</div>
                <div>
                  <div className="pd-syncTitle">Live Sync to Relative App</div>
                  <div className="pd-syncText">
                    All vital updates are instantly synchronized to patient's relatives through the mobile app.
                  </div>
                </div>
              </div>

              <button className="pd-primary" onClick={saveVitals}>
                Save Vitals & Sync
              </button>
            </div>
          )}

          {activeTab === "diagnosis" && (
            <div className="pd-animIn">
              <div className="pd-cardTitle">Diagnosis</div>

              <div className="pd-grid1">
                <div className="pd-field">
                  <label>Chief Complaint</label>
                  <input
                    value={diagnosis.chiefComplaint}
                    onChange={(e) => setDiagnosis({ ...diagnosis, chiefComplaint: e.target.value })}
                  />
                </div>

                <div className="pd-field">
                  <label>Clinical Notes</label>
                  <textarea
                    value={diagnosis.notes}
                    onChange={(e) => setDiagnosis({ ...diagnosis, notes: e.target.value })}
                    rows={5}
                  />
                </div>
              </div>

              <button className="pd-primary" onClick={() => saveVitals()}>
                Save Diagnosis
              </button>
            </div>
          )}

          {activeTab === "prescription" && (
            <div className="pd-animIn">
              <div className="pd-cardTitle pd-rowBetween">
                <span>Prescription</span>
                <button className="pd-ghost" onClick={addMedicine}>
                  + Add Medicine
                </button>
              </div>

              <div className="pd-table">
                <div className="pd-thead">
                  <div>Medicine</div>
                  <div>Dose</div>
                  <div>Frequency</div>
                  <div>Days</div>
                  <div />
                </div>

                {prescription.map((m, idx) => (
                  <div className="pd-tr" key={idx}>
                    <input value={m.name} onChange={(e) => updateMed(idx, "name", e.target.value)} />
                    <input value={m.dose} onChange={(e) => updateMed(idx, "dose", e.target.value)} />
                    <input value={m.freq} onChange={(e) => updateMed(idx, "freq", e.target.value)} />
                    <input value={m.days} onChange={(e) => updateMed(idx, "days", e.target.value)} />
                    <button className="pd-danger" onClick={() => removeMed(idx)}>
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <button className="pd-primary" onClick={() => saveVitals()}>
                Save Prescription
              </button>
            </div>
          )}

          {activeTab === "reports" && (
            <div className="pd-animIn">
              <div className="pd-cardTitle pd-rowBetween">
                <span>Reports</span>
                <button className="pd-ghost" onClick={uploadReport}>
                  ⬆ Upload Report
                </button>
              </div>

              <div className="pd-reportList">
                {reports.map((r, idx) => (
                  <div className="pd-report" key={idx}>
                    <div>
                      <div className="pd-reportName">{r.name}</div>
                      <div className="pd-reportMeta">{r.date}</div>
                    </div>
                    <span className={`pd-tag ${r.status === "Uploaded" ? "pd-tag-ok" : "pd-tag-warn"}`}>
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>

              <button className="pd-primary" onClick={() => saveVitals()}>
                Save Reports
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
