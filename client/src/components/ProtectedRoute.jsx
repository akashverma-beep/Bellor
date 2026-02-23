import React from "react";
import { Navigate } from "react-router-dom";

function getDefaultPathByRole(role) {
  const normalized = String(role || "").toUpperCase();
  if (normalized === "SUPER_ADMIN") return "/super-admin";
  if (normalized === "HOSPITAL_ADMIN") return "/dashboard";
  if (normalized === "DOCTOR") return "/doctor-dashboard";
  return "/login";
}

const ProtectedRoute = ({ children, allowedRoles = null }) => {
  const token = localStorage.getItem("token");
  if (!token) return <Navigate to="/login" replace />;

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    try {
      const raw = localStorage.getItem("user");
      const parsed = raw ? JSON.parse(raw) : null;
      const role = String(parsed?.role || "").toUpperCase();
      const allowed = new Set(allowedRoles.map((r) => String(r).toUpperCase()));
      if (!allowed.has(role)) {
        return <Navigate to={getDefaultPathByRole(role)} replace />;
      }
    } catch {
      return <Navigate to="/login" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
