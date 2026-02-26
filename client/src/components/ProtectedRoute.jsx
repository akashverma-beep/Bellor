import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import api from "../utils/api";

function getDefaultPathByRole(role) {
  const normalized = String(role || "").toUpperCase();
  if (normalized === "SUPER_ADMIN") return "/super-admin";
  if (normalized === "HOSPITAL_ADMIN") return "/dashboard";
  if (normalized === "DOCTOR") return "/doctor-dashboard";
  return "/login";
}

const ProtectedRoute = ({ children, allowedRoles = null }) => {
  const [state, setState] = useState({ loading: true, user: null });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get("/auth/me");
        if (cancelled) return;
        setState({ loading: false, user: res.data?.user || null });
        if (res.data?.user) localStorage.setItem("user", JSON.stringify(res.data.user));
      } catch {
        if (cancelled) return;
        setState({ loading: false, user: null });
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.loading) return <div>Loading...</div>;
  if (!state.user) return <Navigate to="/login" replace />;

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const role = String(state.user?.role || "").toUpperCase();
    const allowed = new Set(allowedRoles.map((r) => String(r).toUpperCase()));
    if (!allowed.has(role)) {
      return <Navigate to={getDefaultPathByRole(role)} replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
