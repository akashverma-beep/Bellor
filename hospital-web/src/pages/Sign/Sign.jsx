import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Sign.css";
import logoImg from "../../assets/images/logo.png";
import api from "../../utils/api";

const Sign = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const togglePasswordVisibility = () => setShowPassword((p) => !p);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post("/auth/register", {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        role: "RELATIVE", // ✅ public allowed
      });

      alert("Account created. Please login.");
      navigate("/login");
    } catch (err) {
      alert(err.response?.data?.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sign-page">
      {/* LEFT SECTION */}
      <div className="sign-left">
        <div className="sign-dialogue-box">
          <h2>Welcome!</h2>
          <p>Create your account to continue</p>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="sign-right">
        <div className="sign-box">
          <div className="sign-logo-circle">
            <img src={logoImg} alt="Bellor Logo" />
          </div>

          <h3>SIGN UP</h3>

          <form onSubmit={handleSubmit}>
            <div className="sign-input-group">
              <label>Name</label>
              <input
                type="text"
                name="name"
                placeholder="Enter your name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="sign-input-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
              />
            </div>

            <div className="sign-input-group">
              <label>Phone</label>
              <input
                type="tel"
                name="phone"
                placeholder="Enter your phone number"
                value={formData.phone}
                onChange={handleChange}
                required
              />
            </div>

            <div className="sign-input-group">
              <label>Password</label>
              <div className="sign-password-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Create a password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="sign-show-password-btn"
                  onClick={togglePasswordVisibility}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button type="submit" className="sign-btn" disabled={loading}>
              {loading ? "Creating..." : "Create Account"}
            </button>
          </form>

          <div className="sign-footer">
            <span>Already have an account?</span>
            <button className="sign-link" onClick={() => navigate("/login")}>
              Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sign;
