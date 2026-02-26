import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../utils/api";
import { applyTheme, getStoredTheme, setStoredTheme } from "../../utils/theme";

const TABS = {
  SUMMARY: "summary",
  DOCTORS: "doctors",
  PATIENTS: "patients",
};

function normalizeText(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, "_")
    .toUpperCase();
}

function formatGender(value) {
  const v = normalizeText(value);
  if (!v) return "Not Specified";
  if (v === "M" || v === "MALE") return "Male";
  if (v === "F" || v === "FEMALE") return "Female";
  if (v === "O" || v === "OTHER") return "Other";
  return "Not Specified";
}

function formatPatientStatus(value) {
  const v = normalizeText(value);
  const labelMap = {
    ADMITTED: "Admitted",
    DISCHARGED: "Discharged",
    HOSPITAL_REACHED: "Hospital Reached",
    UNDER_OBSERVATION: "Under Observation",
  };
  if (!v) return "Unknown";
  return labelMap[v] || v.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
}

function toTitleCase(value) {
  const raw = String(value || "").trim();
  if (!raw) return "Not Specified";
  return raw
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

function formatDoctorStatus(value) {
  return value ? "Active" : "Inactive";
}

function formatSummaryDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value || "-";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function Pagination({ meta, onPage }) {
  const page = meta?.page || 1;
  const totalPages = meta?.totalPages || 0;
  return (
    <div className="flex items-center justify-between mt-4">
      <div className="text-xs text-slate-500">
        Page {page} / {totalPages || 1} {meta ? `(${meta.total || 0} records)` : ""}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          className="px-3 py-1 text-sm rounded border disabled:opacity-40"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          Prev
        </button>
        <button
          type="button"
          className="px-3 py-1 text-sm rounded border disabled:opacity-40"
          disabled={totalPages === 0 || page >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default function SuperAdminHospitalDetail() {
  const navigate = useNavigate();
  const { hospitalId } = useParams();
  const [theme] = useState(() => getStoredTheme());
  const isLight = theme === "light";

  useEffect(() => {
    const normalized = setStoredTheme(theme);
    applyTheme(normalized);
  }, [theme]);

  const [activeTab, setActiveTab] = useState(TABS.SUMMARY);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const [doctorRows, setDoctorRows] = useState([]);
  const [doctorMeta, setDoctorMeta] = useState(null);
  const [doctorLoading, setDoctorLoading] = useState(false);
  const [doctorQuery, setDoctorQuery] = useState({ page: 1, limit: 20, search: "" });

  const [patientRows, setPatientRows] = useState([]);
  const [patientMeta, setPatientMeta] = useState(null);
  const [patientLoading, setPatientLoading] = useState(false);
  const [patientQuery, setPatientQuery] = useState({
    page: 1,
    limit: 20,
    search: "",
    status: "",
  });

  const [summaryError, setSummaryError] = useState("");
  const [doctorError, setDoctorError] = useState("");
  const [patientError, setPatientError] = useState("");

  useEffect(() => {
    let isMounted = true;
    setSummaryLoading(true);
    setSummaryError("");
    api
      .get(`/admin/hospitals/${hospitalId}/summary`)
      .then((res) => {
        if (!isMounted) return;
        setSummary(res?.data?.data || null);
      })
      .catch((err) => {
        if (!isMounted) return;
        setSummaryError(err?.response?.data?.message || "Failed to load summary");
      })
      .finally(() => {
        if (!isMounted) return;
        setSummaryLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [hospitalId]);

  useEffect(() => {
    if (activeTab !== TABS.DOCTORS) return;
    let isMounted = true;
    setDoctorLoading(true);
    setDoctorError("");

    api
      .get(`/admin/hospitals/${hospitalId}/doctors`, { params: doctorQuery })
      .then((res) => {
        if (!isMounted) return;
        setDoctorRows(res?.data?.data || []);
        setDoctorMeta(res?.data?.meta || null);
      })
      .catch((err) => {
        if (!isMounted) return;
        setDoctorError(err?.response?.data?.message || "Failed to load doctors");
      })
      .finally(() => {
        if (!isMounted) return;
        setDoctorLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeTab, doctorQuery, hospitalId]);

  useEffect(() => {
    if (activeTab !== TABS.PATIENTS) return;
    let isMounted = true;
    setPatientLoading(true);
    setPatientError("");

    api
      .get(`/admin/hospitals/${hospitalId}/patients`, { params: patientQuery })
      .then((res) => {
        if (!isMounted) return;
        setPatientRows(res?.data?.data || []);
        setPatientMeta(res?.data?.meta || null);
      })
      .catch((err) => {
        if (!isMounted) return;
        setPatientError(err?.response?.data?.message || "Failed to load patients");
      })
      .finally(() => {
        if (!isMounted) return;
        setPatientLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeTab, patientQuery, hospitalId]);

  const trendRows = useMemo(() => summary?.admissionsTrend || [], [summary]);

  return (
    <div className={`min-h-screen p-4 md:p-6 ${isLight ? "bg-slate-50" : "bg-slate-950"}`}>
      <div className={`max-w-7xl mx-auto ${isLight ? "text-slate-900" : "text-slate-100"}`}>
        <div className="flex items-center justify-between gap-4 mb-4">
          <h1 className={`text-xl font-bold ${isLight ? "text-slate-900" : "text-white"}`}>Hospital Drill-Down</h1>
          <button
            type="button"
            className={`px-3 py-1.5 rounded border text-sm ${isLight ? "bg-white border-slate-200 text-slate-700" : "bg-slate-900 border-slate-700 text-slate-200"}`}
            onClick={() => navigate("/super-admin")}
          >
            Back to Overview
          </button>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <button
            type="button"
            className={`px-3 py-1.5 text-sm rounded border ${
              activeTab === TABS.SUMMARY
                ? "bg-blue-600 text-white border-blue-600"
                : isLight
                  ? "bg-white border-slate-200 text-slate-700"
                  : "bg-slate-900 border-slate-700 text-slate-200"
            }`}
            onClick={() => setActiveTab(TABS.SUMMARY)}
          >
            Summary
          </button>
          <button
            type="button"
            className={`px-3 py-1.5 text-sm rounded border ${
              activeTab === TABS.DOCTORS
                ? "bg-blue-600 text-white border-blue-600"
                : isLight
                  ? "bg-white border-slate-200 text-slate-700"
                  : "bg-slate-900 border-slate-700 text-slate-200"
            }`}
            onClick={() => setActiveTab(TABS.DOCTORS)}
          >
            Doctors
          </button>
          <button
            type="button"
            className={`px-3 py-1.5 text-sm rounded border ${
              activeTab === TABS.PATIENTS
                ? "bg-blue-600 text-white border-blue-600"
                : isLight
                  ? "bg-white border-slate-200 text-slate-700"
                  : "bg-slate-900 border-slate-700 text-slate-200"
            }`}
            onClick={() => setActiveTab(TABS.PATIENTS)}
          >
            Patients
          </button>
        </div>

        {activeTab === TABS.SUMMARY && (
          <div className={`rounded-xl border p-4 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700"}`}>
            {summaryLoading && <div className={`text-sm ${isLight ? "text-slate-500" : "text-slate-400"}`}>Loading summary...</div>}
            {summaryError && <div className="text-sm text-red-600">{summaryError}</div>}
            {!summaryLoading && !summaryError && summary && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className={`rounded-lg border p-3 ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                    <div className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Total Doctors</div>
                    <div className={`text-xl font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>{summary.totalDoctors || 0}</div>
                  </div>
                  <div className={`rounded-lg border p-3 ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                    <div className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>On-Duty Doctors</div>
                    <div className={`text-xl font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>{summary.onDutyDoctors || 0}</div>
                  </div>
                  <div className={`rounded-lg border p-3 ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                    <div className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Total Patients</div>
                    <div className={`text-xl font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>{summary.totalPatients || 0}</div>
                  </div>
                  <div className={`rounded-lg border p-3 ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                    <div className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Active Patients</div>
                    <div className={`text-xl font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>{summary.activePatients || 0}</div>
                  </div>
                  <div className={`rounded-lg border p-3 ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                    <div className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Admitted Today</div>
                    <div className={`text-xl font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>{summary.admittedToday || 0}</div>
                  </div>
                  <div className={`rounded-lg border p-3 ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                    <div className={`text-xs ${isLight ? "text-slate-500" : "text-slate-400"}`}>Critical Cases</div>
                    <div className={`text-xl font-semibold ${isLight ? "text-slate-900" : "text-white"}`}>{summary.criticalCases || 0}</div>
                  </div>
                </div>

                <div className={`mt-4 rounded-lg border overflow-auto ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                  <table className="w-full text-sm">
                    <thead className={isLight ? "bg-slate-100" : "bg-slate-800"}>
                      <tr>
                        <th className="text-left p-2">Date</th>
                        <th className="text-left p-2">Admissions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trendRows.map((row) => (
                        <tr key={row.date} className="border-t">
                          <td className="p-2">{formatSummaryDate(row.date)}</td>
                          <td className="p-2">{row.admissions}</td>
                        </tr>
                      ))}
                      {trendRows.length === 0 && (
                        <tr>
                          <td className="p-2 text-slate-500" colSpan={2}>
                            No trend data
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === TABS.DOCTORS && (
          <div className={`rounded-xl border p-4 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700"}`}>
            <div className="flex items-center gap-2 mb-3">
              <input
                className={`border rounded px-3 py-2 text-sm w-full md:w-80 ${isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"}`}
                placeholder="Search doctor name/phone/specialization"
                value={doctorQuery.search}
                onChange={(e) =>
                  setDoctorQuery((prev) => ({ ...prev, page: 1, search: e.target.value }))
                }
              />
            </div>

            {doctorLoading && <div className={`text-sm ${isLight ? "text-slate-500" : "text-slate-400"}`}>Loading doctors...</div>}
            {doctorError && <div className="text-sm text-red-600">{doctorError}</div>}

            {!doctorLoading && !doctorError && (
              <>
                <div className={`rounded-lg border overflow-auto ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                  <table className="w-full text-sm">
                    <thead className={isLight ? "bg-slate-100" : "bg-slate-800"}>
                      <tr>
                        <th className="text-left p-2">Name</th>
                        <th className="text-left p-2">Phone</th>
                        <th className="text-left p-2">Specialization</th>
                        <th className="text-left p-2">Department</th>
                        <th className="text-left p-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {doctorRows.map((row) => (
                        <tr key={row.id} className="border-t">
                          <td className="p-2">{toTitleCase(row.name)}</td>
                          <td className="p-2">{row.phone || "-"}</td>
                          <td className="p-2">{toTitleCase(row.specialization)}</td>
                          <td className="p-2">{toTitleCase(row.department)}</td>
                          <td className="p-2">{formatDoctorStatus(row.is_active)}</td>
                        </tr>
                      ))}
                      {doctorRows.length === 0 && (
                        <tr>
                          <td className="p-2 text-slate-500" colSpan={5}>
                            No doctors found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  meta={doctorMeta}
                  onPage={(nextPage) => setDoctorQuery((prev) => ({ ...prev, page: nextPage }))}
                />
              </>
            )}
          </div>
        )}

        {activeTab === TABS.PATIENTS && (
          <div className={`rounded-xl border p-4 ${isLight ? "bg-white border-slate-200" : "bg-slate-900 border-slate-700"}`}>
            <div className="flex flex-col md:flex-row items-start md:items-center gap-2 mb-3">
              <input
                className={`border rounded px-3 py-2 text-sm w-full md:w-80 ${isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"}`}
                placeholder="Search patient name/phone"
                value={patientQuery.search}
                onChange={(e) =>
                  setPatientQuery((prev) => ({ ...prev, page: 1, search: e.target.value }))
                }
              />
              <input
                className={`border rounded px-3 py-2 text-sm w-full md:w-56 ${isLight ? "border-slate-200 bg-white text-slate-900" : "border-slate-700 bg-slate-800 text-slate-100"}`}
                placeholder="Status (e.g. ADMITTED)"
                value={patientQuery.status}
                onChange={(e) =>
                  setPatientQuery((prev) => ({ ...prev, page: 1, status: e.target.value }))
                }
              />
            </div>

            {patientLoading && <div className={`text-sm ${isLight ? "text-slate-500" : "text-slate-400"}`}>Loading patients...</div>}
            {patientError && <div className="text-sm text-red-600">{patientError}</div>}

            {!patientLoading && !patientError && (
              <>
                <div className={`rounded-lg border overflow-auto ${isLight ? "border-slate-200" : "border-slate-700"}`}>
                  <table className="w-full text-sm">
                    <thead className={isLight ? "bg-slate-100" : "bg-slate-800"}>
                      <tr>
                        <th className="text-left p-2">Name</th>
                        <th className="text-left p-2">Relative Phone</th>
                        <th className="text-left p-2">Age</th>
                        <th className="text-left p-2">Gender</th>
                        <th className="text-left p-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patientRows.map((row) => (
                        <tr key={row.id} className="border-t">
                          <td className="p-2">{row.name || "-"}</td>
                          <td className="p-2">{row.relative_phone || "-"}</td>
                          <td className="p-2">{row.age ?? "-"}</td>
                          <td className="p-2">{formatGender(row.gender)}</td>
                          <td className="p-2">{formatPatientStatus(row.discharge_status)}</td>
                        </tr>
                      ))}
                      {patientRows.length === 0 && (
                        <tr>
                          <td className="p-2 text-slate-500" colSpan={5}>
                            No patients found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  meta={patientMeta}
                  onPage={(nextPage) => setPatientQuery((prev) => ({ ...prev, page: nextPage }))}
                />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
