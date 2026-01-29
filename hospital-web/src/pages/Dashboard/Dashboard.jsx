import React, { useEffect, useState } from "react";
import api from "../../utils/api";

const Dashboard = () => {
  const [me, setMe] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/auth/me");
        setMe(res.data.user);
      } catch (e) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
    })();
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Dashboard</h2>
      <p>Protected page ✅</p>

      {me ? (
        <pre style={{ background: "#f5f5f5", padding: 12, borderRadius: 8 }}>
          {JSON.stringify(me, null, 2)}
        </pre>
      ) : (
        <p>Loading...</p>
      )}

      <button onClick={logout}>Logout</button>
    </div>
  );
};

export default Dashboard;
