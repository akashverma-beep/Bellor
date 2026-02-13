import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login/Login.jsx";
import Dashboard from "./pages/HospitalDashboard/HospitalDashboard.jsx";
import NewDoctorDashboard from "./pages/HospitalDashboard/NewDoctorDashboard.jsx";
import DoctorDashboard from "./pages/DoctorDashboard/DoctorDashboard.jsx";
import PatientDetails from "./pages/DoctorDashboard/PatientDetails.jsx";
import AdmissionDashboard from "./pages/HospitalDashboard/AdmissionDashboard.jsx";
import SuperAdminDashboard from "./pages/SuperAdminDashboard/SuperAdminDashboard.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login" element={<Login />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/add-doctor"
          element={
            <ProtectedRoute>
              <NewDoctorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admission/:id"
          element={
            <ProtectedRoute>
              <AdmissionDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor-dashboard"
          element={
            <ProtectedRoute>
              <DoctorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/patient/:id"
          element={
            <ProtectedRoute>
              <PatientDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="/super-admin"
          element={
            <ProtectedRoute>
              <SuperAdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
