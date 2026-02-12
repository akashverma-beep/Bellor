import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../../utils/api";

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
  const [doctorPanelOpen, setDoctorPanelOpen] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [doctorSearch, setDoctorSearch] = useState("");
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [doctorError, setDoctorError] = useState("");
  const [assigningDoctorId, setAssigningDoctorId] = useState("");
  const [assignedDoctorId, setAssignedDoctorId] = useState("");

  useEffect(() => {
    setIsPageLoaded(true);
  }, []);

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
      [d.name, d.phone, d.email].some((v) =>
        String(v || "").toLowerCase().includes(q)
      )
    );
  }, [doctors, doctorSearch]);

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

      setToast({ type: "success", msg: "Admission saved successfully!" });
      setTimeout(() => navigate("/dashboard"), 1200);
    } catch (e) {
      setToast({
        type: "error",
        msg: e?.response?.data?.message || "Save failed. Please check input and try again.",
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
      setToast({ type: "success", msg: `Doctor assigned: ${doctor.name || "Doctor"}` });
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
    setHoveredStep(step);
    document.querySelector(".ad-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const isLight = theme === "light";
  const shellCls = isLight
    ? "bg-gradient-to-b from-sky-50 to-blue-50 text-slate-900"
    : "bg-gradient-to-b from-slate-950 to-slate-900 text-slate-100";

  return (
    <div className={`min-h-screen overflow-y-auto p-4 ${shellCls} ${isPageLoaded ? "opacity-100" : "opacity-95"}`}>
      <div className="mx-auto max-w-[1700px]">
        <div className="mb-3 flex items-center justify-between">
          <button
            className={`rounded-xl border px-3 py-2 text-sm font-extrabold transition hover:-translate-y-0.5 ${
              isLight ? "border-slate-900/10 bg-white/90" : "border-white/15 bg-white/10"
            }`}
            onClick={back}
          >
            Back
          </button>

          <div>
            <button
              className={`rounded-xl border px-3 py-2 text-sm font-extrabold transition hover:-translate-y-0.5 ${
                isLight ? "border-slate-900/10 bg-white/90" : "border-white/15 bg-white/10"
              }`}
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            >
              {theme === "light" ? "Dark" : "Light"}
            </button>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-3xl font-black">Admission Dashboard</div>
            <div className={`mt-1 text-xs font-bold ${isLight ? "text-slate-600" : "text-slate-300"}`}>{passedHospital}</div>
          </div>

          <div
            className={`rounded-full border px-3 py-2 text-xs font-black ${
              isCritical
                ? "border-red-400/30 bg-red-500/20 text-red-500"
                : "border-emerald-400/30 bg-emerald-500/20 text-emerald-500"
            }`}
          >
            {isCritical ? "RED EMERGENCY" : "GREEN EMERGENCY"} {patient.status?.replace("_", " ")}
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
                }`}
              >
                {toast.msg}
              </div>
            ) : null}

            <div className="mb-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className={`mb-1 block text-xs font-black ${isLight ? "text-slate-700" : "text-slate-200"}`}>Patient Name *</label>
                <input
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-bold outline-none ${isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"}`}
                  value={form.name}
                  onChange={(e) => setField("name", e.target.value)}
                  placeholder="Enter patient name"
                />
              </div>

              <div>
                <label className={`mb-1 block text-xs font-black ${isLight ? "text-slate-700" : "text-slate-200"}`}>Relative Phone *</label>
                <input
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-bold outline-none ${isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"}`}
                  value={form.relative_phone}
                  onChange={(e) => setField("relative_phone", e.target.value)}
                  placeholder="Enter relative mobile number"
                />
              </div>
            </div>

            <div className="mb-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className={`mb-1 block text-xs font-black ${isLight ? "text-slate-700" : "text-slate-200"}`}>Age</label>
                <input
                  type="number"
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-bold outline-none ${isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"}`}
                  value={form.age}
                  onChange={(e) => setField("age", e.target.value)}
                  placeholder="Age"
                />
              </div>

              <div>
                <label className={`mb-1 block text-xs font-black ${isLight ? "text-slate-700" : "text-slate-200"}`}>Gender</label>
                <select
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-bold outline-none ${isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"}`}
                  value={form.gender}
                  onChange={(e) => setField("gender", e.target.value)}
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="mb-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className={`mb-1 block text-xs font-black ${isLight ? "text-slate-700" : "text-slate-200"}`}>Status</label>
                <select
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-bold outline-none ${isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"}`}
                  value={form.discharge_status}
                  onChange={(e) => setField("discharge_status", e.target.value)}
                >
                  <option value="ADMITTED">ADMITTED</option>
                  <option value="DISCHARGED">DISCHARGED</option>
                  <option value="REFERRED">REFERRED</option>
                </select>
              </div>

              <div>
                <label className={`mb-1 block text-xs font-black ${isLight ? "text-slate-700" : "text-slate-200"}`}>Patient Identity</label>
                <select
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-bold outline-none ${isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"}`}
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
              <div className="mb-3 grid grid-cols-1 gap-3">
                <div>
                  <label className={`mb-1 block text-xs font-black ${isLight ? "text-slate-700" : "text-slate-200"}`}>{identityMeta.label}</label>
                  <input
                    className={`w-full rounded-xl border px-3 py-2 text-sm font-bold outline-none ${isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"}`}
                    value={form.identity_number}
                    onChange={(e) => setField("identity_number", e.target.value)}
                    placeholder={identityMeta.placeholder}
                    inputMode="text"
                  />
                </div>
              </div>
            ) : null}

            <div className="mb-3 grid grid-cols-1 gap-3">
              <div>
                <label className={`mb-1 block text-xs font-black ${isLight ? "text-slate-700" : "text-slate-200"}`}>Symptoms</label>
                <textarea
                  rows="3"
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-bold outline-none ${isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"}`}
                  value={form.symptoms}
                  onChange={(e) => setField("symptoms", e.target.value)}
                  placeholder="Write symptoms..."
                />
              </div>
            </div>

            <div className="mb-3 grid grid-cols-1 gap-3">
              <div>
                <label className={`mb-1 block text-xs font-black ${isLight ? "text-slate-700" : "text-slate-200"}`}>Diagnosis</label>
                <textarea
                  rows="3"
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-bold outline-none ${isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"}`}
                  value={form.diagnosis}
                  onChange={(e) => setField("diagnosis", e.target.value)}
                  placeholder="Write diagnosis..."
                />
              </div>
            </div>

            <div className="mb-3 grid grid-cols-1 gap-3">
              <div>
                <label className={`mb-1 block text-xs font-black ${isLight ? "text-slate-700" : "text-slate-200"}`}>Treatment Summary</label>
                <textarea
                  rows="3"
                  className={`w-full rounded-xl border px-3 py-2 text-sm font-bold outline-none ${isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"}`}
                  value={form.treatment_summary}
                  onChange={(e) => setField("treatment_summary", e.target.value)}
                  placeholder="Write treatment summary..."
                />
              </div>
            </div>

            <div className="mt-2 flex flex-wrap justify-end gap-2">
              <button className="mr-auto rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2 text-sm font-black text-white" onClick={onAssignDoctor} type="button">
                Assign Doctor
              </button>
              <button className={`rounded-xl border px-4 py-2 text-sm font-black ${isLight ? "border-slate-900/10 bg-white/80" : "border-white/15 bg-white/10"}`} onClick={back}>
                Cancel
              </button>
              <button className="rounded-xl bg-gradient-to-r from-blue-600 to-blue-800 px-4 py-2 text-sm font-black text-white disabled:opacity-60" onClick={saveAdmission} disabled={saving}>
                {saving ? "Saving..." : "Save Admission"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {doctorPanelOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-sm" onClick={() => setDoctorPanelOpen(false)}>
          <aside
            className={`h-screen w-[min(420px,95vw)] overflow-y-auto border-l p-4 shadow-2xl ${
              isLight ? "border-slate-900/10 bg-white" : "border-white/10 bg-slate-900"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="text-lg font-black">Assign Doctor</div>
              <button
                type="button"
                className={`rounded-lg border px-3 py-2 text-sm font-extrabold ${
                  isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-white/10"
                }`}
                onClick={() => setDoctorPanelOpen(false)}
              >
                Close
              </button>
            </div>

            <input
              className={`mb-3 w-full rounded-xl border px-3 py-2 text-sm font-bold outline-none ${
                isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"
              }`}
              type="search"
              placeholder="Search by name, phone, or email"
              value={doctorSearch}
              onChange={(e) => setDoctorSearch(e.target.value)}
            />

            {doctorError ? (
              <div className="mb-3 rounded-xl bg-red-500/15 px-3 py-2 text-sm font-bold text-red-500">{doctorError}</div>
            ) : null}
            {loadingDoctors ? (
              <div className={`mb-3 rounded-xl px-3 py-2 text-sm font-bold ${isLight ? "bg-slate-900/5" : "bg-white/10"}`}>
                Loading doctors...
              </div>
            ) : null}

            {!loadingDoctors && filteredDoctors.length === 0 ? (
              <div className={`mb-3 rounded-xl px-3 py-2 text-sm font-bold ${isLight ? "bg-slate-900/5" : "bg-white/10"}`}>
                No doctors found.
              </div>
            ) : null}

            <div className="grid gap-2">
              {filteredDoctors.map((doctor) => {
                const isAssigned = assignedDoctorId === doctor.id;
                const isWorking = assigningDoctorId === doctor.id;

                return (
                  <div
                    key={doctor.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                      isAssigned
                        ? "border-emerald-400/50 bg-emerald-500/10"
                        : isLight
                          ? "border-slate-900/10 bg-white"
                          : "border-white/15 bg-white/5"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-black">{doctor.name || "Doctor"}</div>
                      <div className="truncate text-xs opacity-80">{doctor.phone || "No phone"}</div>
                      <div className="truncate text-xs opacity-80">{doctor.email || "No email"}</div>
                    </div>
                    <button
                      type="button"
                      className="rounded-lg bg-gradient-to-r from-blue-600 to-blue-900 px-3 py-2 text-xs font-black text-white disabled:opacity-60"
                      onClick={() => assignDoctor(doctor)}
                      disabled={isWorking}
                    >
                      {isWorking ? "Assigning..." : isAssigned ? "Assigned" : "Assign"}
                    </button>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
