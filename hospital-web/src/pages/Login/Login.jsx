import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";
import logoImg from "../../assets/images/logo.png";
import api from "../../utils/api";

const Login = () => {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState("Hospital");

  const [formData, setFormData] = useState({
    identifier: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    try {
      const res = await api.post("/auth/login", {
        identifier: formData.identifier.trim(),
        password: formData.password,
      });

      const user = res.data.user;
      const token = res.data?.token;

      if (token) {
        localStorage.setItem("token", token);
      }
      if (user) {
        localStorage.setItem("user", JSON.stringify(user));
      }
      const role = res.data?.user?.role;

      if (role === "SUPER_ADMIN") {
        navigate("/super-admin");
      } else if (role === "HOSPITAL_ADMIN") {
        navigate("/dashboard");
      } else if (role === "DOCTOR") {
        navigate("/doctor-dashboard");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Login failed. Please try again.";
      alert(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-overlay">
      <div className="login-box">
        <div className="logo-circle">
          <img src={logoImg} alt="Bellor Logo" />
        </div>

        <h3>LOGIN</h3>

        <div className="role-switch" aria-label="Role selection">
          {["Hospital", "Doctor"].map((role) => (
            <button
              key={role}
              type="button"
              className={`role-btn ${selectedRole === role ? "active" : ""}`}
              onClick={() => setSelectedRole(role)}
              disabled={loading}
              aria-pressed={selectedRole === role}
            >
              {role}
            </button>
          ))}
        </div>

        <div className="login-hint">
          <span className="hint-pill">Selected: {selectedRole}</span>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Email / Phone</label>
            <input
              type="text"
              name="identifier"
              placeholder="Enter email or phone"
              value={formData.identifier}
              onChange={handleChange}
              required
              autoComplete="username"
              disabled={loading}
            />
          </div>

          <div className="input-group">
            <label>Password</label>
            <div className="password-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter password"
                value={formData.password}
                onChange={handleChange}
                required
                autoComplete="current-password"
                disabled={loading}
              />
              <button
                type="button"
                className="show-password-btn"
                onClick={togglePasswordVisibility}
                disabled={loading}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? "Logging in..." : `Login as ${selectedRole}`}
          </button>
        </form>

        <span className="forgot">Forgot password?</span>
      </div>
    </div>
  );
};

export default Login;
