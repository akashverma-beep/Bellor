import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";
import logoImg from "../../assets/images/logo.png";
import api from "../../utils/api";

const Login = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    identifier: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(""); // Clear error when user types
  };

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Simple validation
    if (!formData.identifier.trim() || !formData.password.trim()) {
      setError("Please enter both email/phone and password");
      setLoading(false);
      return;
    }

    try {
      const res = await api.post("/auth/login", {
        identifier: formData.identifier.trim(),
        password: formData.password,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));

      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  // Check if logo image exists
  const [logoError, setLogoError] = useState(false);

  const handleLogoError = () => {
    setLogoError(true);
  };

  return (
    <div className="login-page">
      <div className="login-container">
        {/* ENHANCED LOGO SECTION */}
        <div className="logo-section">
          <div className="logo-container">
            <div className="logo-circle">
              <img 
                src={logoImg} 
                alt="BELLOR Logo" 
                onError={handleLogoError}
              />
              {logoError && (
                <div className="fallback-logo">🚑</div>
              )}
            </div>
          </div>
          <h1 className="logo-text">BELLOR</h1>
          <p className="logo-subtext">Emergency Response System</p>
        </div>

        {/* FORM HEADER */}
        <div className="form-header">
          <h2>Welcome Back</h2>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="input-error-message">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* LOGIN FORM */}
        <form className="login-form" onSubmit={handleSubmit}>
          <div className="input-group">
            <div className="input-label">
              <span>📧</span>
              <label>Email or Phone Number</label>
            </div>
            <div className={`input-wrapper ${error && !formData.identifier ? 'input-error' : ''}`}>
              <input
                type="text"
                name="identifier"
                placeholder="Enter your email or phone"
                value={formData.identifier}
                onChange={handleChange}
                autoComplete="username"
                disabled={loading}
              />
            </div>
          </div>

          <div className="input-group password-field">
            <div className="input-label">
              <span>🔒</span>
              <label>Password</label>
            </div>
            <div className={`input-wrapper ${error && !formData.password ? 'input-error' : ''}`}>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                autoComplete="current-password"
                disabled={loading}
              />
              <button
                type="button"
                className="show-password-btn"
                onClick={togglePasswordVisibility}
                disabled={loading}
              >
                {showPassword ? "HIDE" : "SHOW"}
              </button>
            </div>
          </div>

          <button 
            type="submit" 
            className={`login-btn ${loading ? 'loading' : ''}`}
            disabled={loading}
          >
            {loading ? " " : "Login"}
          </button>
        </form>

        {/* FOOTER */}
        <div className="login-footer">
          <p className="footer-text">
            Need help? Contact support at{" "}
            <a href="mailto:support@bellor.com">support@bellor.com</a>
          </p>
          <p className="footer-text" style={{ marginTop: "8px" }}>
            © 2024 BELLOR Emergency Systems. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;