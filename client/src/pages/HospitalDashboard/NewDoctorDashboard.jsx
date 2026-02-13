import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";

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
    setInteractedFields((prev) => ({ ...prev, [k]: true }));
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
      await new Promise((resolve) => setTimeout(resolve, 600));

      const res = await api.post("/hospital/doctors", {
        doctorId: form.doctorId,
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

      const tempPassword = res?.data?.tempPassword;
      setOk(
        tempPassword
          ? `Doctor registered successfully. Temporary password: ${tempPassword}`
          : "Doctor registered successfully! Redirecting..."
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
      setError(err?.response?.data?.message || "Failed to register doctor. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const toggleTheme = () => {
    setTheme((t) => (t === "light" ? "dark" : "light"));
  };

  const handleCancel = () => {
    const hasChanges = Object.values(form).some((value) => value.trim() !== "");
    if (hasChanges && !window.confirm("Are you sure? All unsaved changes will be lost.")) {
      return;
    }
    navigate(-1);
  };

  const getFieldStatus = (fieldName) => {
    if (!interactedFields[fieldName]) return "";
    if (!form[fieldName]?.trim() && fieldName !== "address" && fieldName !== "availabilityDays") return "error";
    return "valid";
  };

  const isLight = theme === "light";

  return (
    <div
      className={`relative flex min-h-screen flex-col overflow-x-hidden p-6 ${
        isLight
          ? "bg-gradient-to-b from-sky-50 via-blue-50 to-sky-100 text-slate-900"
          : "bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100"
      }`}
      data-theme={theme}
    >
      <header
        className={`relative z-10 mb-7 flex flex-wrap items-center justify-between gap-6 rounded-3xl border p-6 shadow-2xl backdrop-blur-xl ${
          isLight ? "border-slate-900/10 bg-white/90" : "border-white/15 bg-slate-900/80"
        }`}
      >
        <div className="flex flex-1 flex-col items-center">
          <div className="text-center text-3xl font-black">Doctor Registration Form</div>
        </div>

        <div className="flex flex-1 justify-end gap-3">
          <button
            className={`rounded-2xl border px-5 py-3 text-sm font-black transition hover:-translate-y-1 ${
              isLight
                ? "border-blue-400/30 bg-blue-500/10 text-slate-900"
                : "border-blue-400/30 bg-blue-500/20 text-slate-100"
            }`}
            onClick={toggleTheme}
          >
            {theme === "light" ? "Dark Mode" : "Light Mode"}
          </button>
          <button
            className={`rounded-2xl border px-5 py-3 text-sm font-black transition hover:-translate-y-1 ${
              isLight
                ? "border-blue-400/30 bg-blue-500/10 text-slate-900"
                : "border-blue-400/30 bg-blue-500/20 text-slate-100"
            }`}
            onClick={handleCancel}
          >
            Back to Dashboard
          </button>
        </div>
      </header>

      <section
        className={`relative z-10 flex min-h-[600px] flex-1 flex-col rounded-3xl border shadow-2xl backdrop-blur-xl ${
          isLight ? "border-slate-900/10 bg-white/90" : "border-white/15 bg-slate-900/80"
        }`}
      >
        <form className="flex flex-1 flex-col p-8" onSubmit={submit}>
          <div className="grid flex-1 grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-wide">Doctor ID *</label>
              <input
                value={form.doctorId}
                onChange={(e) => set("doctorId", e.target.value.toUpperCase())}
                placeholder="e.g. DOC-102"
                required
                className={`w-full rounded-2xl border px-4 py-4 text-sm font-bold outline-none ${
                  isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"
                } ${getFieldStatus("doctorId") === "error" ? "border-red-400" : ""}`}
              />
              {getFieldStatus("doctorId") === "error" && (
                <span className="mt-1 block text-xs font-semibold text-red-500">Required field</span>
              )}
            </div>

            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-wide">Full Name *</label>
              <input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Dr. Aman Sharma"
                required
                className={`w-full rounded-2xl border px-4 py-4 text-sm font-bold outline-none ${
                  isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"
                } ${getFieldStatus("name") === "error" ? "border-red-400" : ""}`}
              />
              {getFieldStatus("name") === "error" && (
                <span className="mt-1 block text-xs font-semibold text-red-500">Required field</span>
              )}
            </div>

            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-wide">Mobile Number *</label>
              <input
                value={form.mobile}
                onChange={(e) => set("mobile", e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="e.g. 9876543210"
                maxLength="10"
                required
                className={`w-full rounded-2xl border px-4 py-4 text-sm font-bold outline-none ${
                  isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"
                } ${getFieldStatus("mobile") === "error" ? "border-red-400" : ""}`}
              />
              {getFieldStatus("mobile") === "error" && (
                <span className="mt-1 block text-xs font-semibold text-red-500">10 digits required</span>
              )}
            </div>

            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-wide">Department *</label>
              <input
                value={form.department}
                onChange={(e) => set("department", e.target.value)}
                placeholder="e.g. Cardiology"
                required
                className={`w-full rounded-2xl border px-4 py-4 text-sm font-bold outline-none ${
                  isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"
                } ${getFieldStatus("department") === "error" ? "border-red-400" : ""}`}
              />
              {getFieldStatus("department") === "error" && (
                <span className="mt-1 block text-xs font-semibold text-red-500">Required field</span>
              )}
            </div>

            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-wide">Email Address *</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="e.g. doctor@gmail.com"
                required
                className={`w-full rounded-2xl border px-4 py-4 text-sm font-bold outline-none ${
                  isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"
                } ${getFieldStatus("email") === "error" ? "border-red-400" : ""}`}
              />
              {getFieldStatus("email") === "error" && (
                <span className="mt-1 block text-xs font-semibold text-red-500">Valid email required</span>
              )}
            </div>

            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-wide">Address</label>
              <input
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
                placeholder="e.g. Raipur, Chhattisgarh"
                className={`w-full rounded-2xl border px-4 py-4 text-sm font-bold outline-none ${
                  isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"
                }`}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-wide">Availability Days</label>
              <input
                value={form.availabilityDays}
                onChange={(e) => set("availabilityDays", e.target.value)}
                placeholder="e.g. Mon-Fri / Tue, Thu, Sat"
                className={`w-full rounded-2xl border px-4 py-4 text-sm font-bold outline-none ${
                  isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"
                }`}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-wide">Availability From</label>
              <input
                type="time"
                value={form.availabilityFrom}
                onChange={(e) => set("availabilityFrom", e.target.value)}
                className={`w-full rounded-2xl border px-4 py-4 text-sm font-bold outline-none ${
                  isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"
                }`}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-wide">Availability To</label>
              <input
                type="time"
                value={form.availabilityTo}
                onChange={(e) => set("availabilityTo", e.target.value)}
                className={`w-full rounded-2xl border px-4 py-4 text-sm font-bold outline-none ${
                  isLight ? "border-slate-900/10 bg-white" : "border-white/15 bg-slate-950/40"
                }`}
              />
            </div>
          </div>

          {error ? (
            <div className="mt-6 rounded-2xl border border-red-400/30 bg-red-500/15 px-4 py-4 text-sm font-black text-red-500">
              {error}
            </div>
          ) : null}
          {ok ? (
            <div className="mt-6 rounded-2xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-4 text-sm font-black text-emerald-500">
              {ok}
            </div>
          ) : null}

          <div className={`mt-8 flex flex-col justify-end gap-4 border-t pt-6 sm:flex-row ${isLight ? "border-slate-900/10" : "border-white/15"}`}>
            <button
              type="button"
              className={`rounded-2xl border px-8 py-4 text-sm font-black ${
                isLight ? "border-slate-900/10 bg-slate-900/5" : "border-white/15 bg-white/10"
              }`}
              onClick={handleCancel}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-2xl bg-gradient-to-r from-emerald-500 via-green-500 to-green-400 px-10 py-4 text-sm font-black uppercase tracking-wide text-white shadow-lg shadow-emerald-500/30 disabled:opacity-70"
              disabled={saving || !form.doctorId || !form.name || !form.mobile || !form.department || !form.email}
            >
              {saving ? "Saving..." : "Register Doctor"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
