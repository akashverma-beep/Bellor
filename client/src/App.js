import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login/Login.jsx";
import Dashboard from "./pages/HospitalDashboard/HospitalDashboard.jsx";
import NewDoctorDashboard from "./pages/HospitalDashboard/NewDoctorDashboard.jsx";
import DoctorDashboard from "./pages/DoctorDashboard/DoctorDashboard.jsx";
import PatientDetails from "./pages/DoctorDashboard/PatientDetails.jsx";
import AdmissionDashboard from "./pages/HospitalDashboard/AdmissionDashboard.jsx";
import SuperAdminDashboard from "./pages/SuperAdminDashboard/SuperAdminDashboard.jsx";
import SuperAdminHospitalDetail from "./pages/SuperAdminDashboard/SuperAdminHospitalDetail.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import TrackTrip from "./pages/TrackTrip/TrackTrip.jsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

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
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
