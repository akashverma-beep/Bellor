import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

export default function PatientDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();

  const [theme, setTheme] = useState(() => localStorage.getItem("bellor_theme") || "light");

  useEffect(() => {
    const t = localStorage.getItem("bellor_theme") || "light";
    setTheme(t);
  }, []);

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

  const [savedFlash, setSavedFlash] = useState(false);

  const back = () => navigate("/doctor-dashboard");

  const saveVitals = () => {
    setSavedFlash(false);
    requestAnimationFrame(() => setSavedFlash(true));
    setTimeout(() => setSavedFlash(false), 450);
  };

  const addMedicine = () => {
    setPrescription((prev) => [...prev, { name: "New Medicine", dose: "-", freq: "-", days: "-" }]);
  };

  const updateMed = (idx, key, value) => {
    setPrescription((prev) => prev.map((m, i) => (i === idx ? { ...m, [key]: value } : m)));
  };

  const removeMed = (idx) => {
    setPrescription((prev) => prev.filter((_, i) => i !== idx));
  };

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
        </div>
      </div>
    </div>
  );
}
