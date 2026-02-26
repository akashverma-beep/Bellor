import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login/Login.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import TrackTrip from "./pages/TrackTrip/TrackTrip.jsx";

const Dashboard = lazy(() => import("./pages/HospitalDashboard/HospitalDashboard.jsx"));
const NewDoctorDashboard = lazy(() => import("./pages/HospitalDashboard/NewDoctorDashboard.jsx"));
const AdmissionDashboard = lazy(() => import("./pages/HospitalDashboard/AdmissionDashboard.jsx"));

const DoctorDashboard = lazy(() => import("./pages/DoctorDashboard/DoctorDashboard.jsx"));
const PatientDetails = lazy(() => import("./pages/DoctorDashboard/PatientDetails.jsx"));

const SuperAdminDashboard = lazy(() => import("./pages/SuperAdminDashboard/SuperAdminDashboard.jsx"));
const SuperAdminHospitalDetail = lazy(() =>
  import("./pages/SuperAdminDashboard/SuperAdminHospitalDetail.jsx")
);

function getDefaultPathByRole(role) {
  const normalized = String(role || "").toUpperCase();
  if (normalized === "SUPER_ADMIN") return "/super-admin";
  if (normalized === "HOSPITAL_ADMIN") return "/dashboard";
  if (normalized === "DOCTOR") return "/doctor-dashboard";
  return "/dashboard";
}

function getAuthenticatedPath() {
  const token = localStorage.getItem("token");
  if (!token) return null;
  try {
    const raw = localStorage.getItem("user");
    const parsed = raw ? JSON.parse(raw) : null;
    return getDefaultPathByRole(parsed?.role);
  } catch {
    return "/dashboard";
  }
}

function App() {
  const authenticatedPath = getAuthenticatedPath();

  return (
    <BrowserRouter>
      <Suspense fallback={<div style={{ padding: 16 }}>Loading...</div>}>
        <Routes>
          <Route
            path="/"
            element={<Navigate to={authenticatedPath || "/login"} replace />}
          />

        <Route path="/login" element={<Login />} />
        {/* Public live tracking link for relatives */}
        <Route path="/track/:id" element={<TrackTrip />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={["HOSPITAL_ADMIN"]}>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/add-doctor"
            element={
              <ProtectedRoute allowedRoles={["HOSPITAL_ADMIN"]}>
                <NewDoctorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admission/:id"
            element={
              <ProtectedRoute allowedRoles={["HOSPITAL_ADMIN"]}>
                <AdmissionDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor-dashboard"
            element={
              <ProtectedRoute allowedRoles={["DOCTOR"]}>
                <DoctorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor/patient/:id"
            element={
              <ProtectedRoute allowedRoles={["DOCTOR"]}>
                <PatientDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin"
            element={
              <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
                <SuperAdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/superadmin/hospitals/:hospitalId"
            element={
              <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
                <SuperAdminHospitalDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="*"
            element={<Navigate to={authenticatedPath || "/login"} replace />}
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
