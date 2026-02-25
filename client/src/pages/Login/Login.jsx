// Login.jsx - Production Ready
import React, { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import logoImg from "../../assets/images/logo.png";
import api from "../../utils/api";

// Material UI Icons
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import LockIcon from '@mui/icons-material/Lock';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import LoginIcon from '@mui/icons-material/Login';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

const Login = () => {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("bellor_theme");
    return saved === "dark" ? "dark" : "light";
  });

  useEffect(() => {
    localStorage.setItem("bellor_theme", theme);
    document.body.className = theme;
  }, [theme]);

  const [formData, setFormData] = useState({
    identifier: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [focusedField, setFocusedField] = useState(null);
  const [rememberMe, setRememberMe] = useState(false);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  }, []);

  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const validateForm = () => {
    if (!formData.identifier.trim()) {
      setError("Email or phone number is required");
      return false;
    }
    if (!formData.password) {
      setError("Password is required");
      return false;
    }
    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    if (!validateForm()) return;

    setLoading(true);
    setError("");

    try {
      const res = await api.post("/auth/login", {
        identifier: formData.identifier.trim(),
        password: formData.password,
      });

      const user = res.data?.user;
      const token = res.data?.token;

      if (token) {
        localStorage.setItem("token", token);
        if (rememberMe) {
          localStorage.setItem("rememberedIdentifier", formData.identifier);
        } else {
          localStorage.removeItem("rememberedIdentifier");
        }
      }
      
      if (user) {
        localStorage.setItem("user", JSON.stringify(user));
      }

      const role = user?.role;
      try {
        if (role) localStorage.setItem("last_role", role);
      } catch {
        // ignore
      }

      // Success animation
      const loginBtn = document.querySelector('.login-btn');
      if (loginBtn) {
        loginBtn.classList.add('success');
      }
      
      setTimeout(() => {
        if (role === "SUPER_ADMIN") {
          navigate("/super-admin");
        } else if (role === "HOSPITAL_ADMIN") {
          navigate("/dashboard");
        } else if (role === "DOCTOR") {
          navigate("/doctor-dashboard");
        } else {
          navigate("/dashboard");
        }
      }, 500);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Login failed. Please check your credentials.";
      setError(msg);
      
      // Shake animation on error
      const loginBox = document.querySelector('.login-box');
      if (loginBox) {
        loginBox.classList.add('shake');
        setTimeout(() => loginBox.classList.remove('shake'), 500);
      }
    } finally {
      setLoading(false);
    }
  };

  // Load remembered identifier
  useEffect(() => {
    const remembered = localStorage.getItem("rememberedIdentifier");
    if (remembered) {
      setFormData(prev => ({ ...prev, identifier: remembered }));
      setRememberMe(true);
    }
  }, []);

  const isLight = theme === "light";

  const isHospitalPortal = (() => {
    try {
      if (typeof window === "undefined") return false;
      const params = new URLSearchParams(window.location.search);
      const portal = (params.get("portal") || "").toLowerCase();
      const lastRole = (localStorage.getItem("last_role") || "").toUpperCase();
      return portal === "hospital" || lastRole === "HOSPITAL_ADMIN";
    } catch {
      return false;
    }
  })();

  useEffect(() => {
    try {
      if (typeof document === "undefined") return;
      if (isHospitalPortal) {
        document.documentElement.dataset.portal = "hospital";
      } else {
        delete document.documentElement.dataset.portal;
      }
    } catch {
      // ignore
    }
  }, [isHospitalPortal]);

  // Determine input icon based on identifier value
  const getIdentifierIcon = () => {
    if (formData.identifier.includes('@') && formData.identifier.includes('.')) {
      return <EmailIcon sx={{ fontSize: 18, color: isLight ? '#64748b' : '#94a3b8' }} />;
    }
    return <PhoneIcon sx={{ fontSize: 18, color: isLight ? '#64748b' : '#94a3b8' }} />;
  };

  return (
    <div className={`relative min-h-screen overflow-hidden ${
      isLight 
        ? 'bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50' 
        : 'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950'
    }`}>
      {/* Animated Background */}
      <div className="fixed inset-0 overflow-hidden">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob" />
        <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000" />
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000" />
        <div className="login-grid" aria-hidden="true" />
        <div className="login-particles" aria-hidden="true">
          {Array.from({ length: 18 }).map((_, idx) => (
            <span key={idx} className="particle" style={{ ["--i"]: idx }} />
          ))}
        </div>
        <div className="hospital-blue-overlay" aria-hidden="true" />
        <div className="hospital-blue-blobs" aria-hidden="true">
          <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-80 h-80 bg-sky-300 rounded-full mix-blend-multiply filter blur-2xl opacity-60 animate-blob" />
          <div className="absolute top-24 -left-16 w-96 h-96 bg-blue-300 rounded-full mix-blend-multiply filter blur-2xl opacity-60 animate-blob animation-delay-2000" />
          <div className="absolute -bottom-16 right-8 w-[26rem] h-[26rem] bg-cyan-300 rounded-full mix-blend-multiply filter blur-2xl opacity-60 animate-blob animation-delay-4000" />
        </div>
      </div>

      {/* Theme Toggle */}
      <button
        onClick={toggleTheme}
        className={`fixed top-4 right-4 z-50 p-3 rounded-xl border transition-all duration-300 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-blue-500/50 ${
          isLight 
            ? 'bg-white/90 border-slate-200 text-slate-700 hover:bg-white' 
            : 'bg-slate-800/90 border-slate-700 text-slate-300 hover:bg-slate-800'
        }`}
        aria-label="Toggle theme"
      >
        {isLight ? <DarkModeIcon sx={{ fontSize: 20 }} /> : <LightModeIcon sx={{ fontSize: 20 }} />}
      </button>

      {/* Main Content */}
      <div className="relative z-10 flex min-h-screen items-center justify-center p-4">
        <div className={`login-box w-full max-w-md rounded-3xl border shadow-2xl backdrop-blur-xl transition-all duration-500 ${
          isLight 
            ? 'bg-white/95 border-slate-200/50' 
            : 'bg-slate-900/95 border-slate-700/50'
        }`}>
          {/* Decorative Top Bar */}
          {/* <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-t-3xl" /> */}

          <div className="p-8">
            {/* Logo Section */}
            <div className="text-center mb-8">
              <div className="relative inline-block group">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-xl" />
                <div className="relative w-24 h-24 mx-auto mb-4">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-3xl animate-pulse" />
                  <img 
                    src={logoImg} 
                    alt="Bellor EMS Logo" 
                    className="relative w-full h-full object-cover rounded-3xl ring-4 ring-white/20"
                  />
                </div>
              </div>
              
              <h2 className="text-3xl font-black mb-2">
                <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Welcome Back
                </span>
              </h2>
              <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Sign in to access your dashboard
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 animate-shake">
                <div className="flex items-center justify-center gap-2">
                  <ErrorOutlineIcon sx={{ fontSize: 18, color: '#ef4444' }} />
                  <p className="text-sm font-bold text-red-500">
                    {error}
                  </p>
                </div>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {/* Identifier Input */}
              <div className="space-y-2">
                <label 
                  htmlFor="identifier"
                  className={`block text-xs font-bold uppercase tracking-wide ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}
                >
                  Email or Phone
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    {getIdentifierIcon()}
                  </div>
                  <input
                    id="identifier"
                    type="text"
                    name="identifier"
                    value={formData.identifier}
                    onChange={handleChange}
                    onFocus={() => setFocusedField('identifier')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Enter your email or phone number"
                    required
                    autoComplete="username"
                    disabled={loading}
                    aria-invalid={!!error}
                    className={`w-full rounded-xl border pl-10 pr-4 py-4 text-sm outline-none transition-all duration-300 
                      focus:ring-2 focus:scale-[1.01] group-hover:shadow-lg
                      ${isLight 
                        ? 'bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20' 
                        : 'bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white placeholder-slate-500'
                      } 
                      ${focusedField === 'identifier' 
                        ? 'border-blue-500 ring-2 ring-blue-500/20' 
                        : ''
                      }
                      ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : ''}
                      ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  />
                  {formData.identifier && !error && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    </div>
                  )}
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <label 
                  htmlFor="password"
                  className={`block text-xs font-bold uppercase tracking-wide ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}
                >
                  Password
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <LockIcon sx={{ fontSize: 18, color: isLight ? '#64748b' : '#94a3b8' }} />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Enter your password"
                    required
                    minLength={6}
                    autoComplete="current-password"
                    disabled={loading}
                    aria-invalid={!!error}
                    className={`w-full rounded-xl border pl-10 pr-12 py-4 text-sm outline-none transition-all duration-300 
                      focus:ring-2 focus:scale-[1.01] group-hover:shadow-lg
                      ${isLight 
                        ? 'bg-white border-slate-200 focus:border-blue-500 focus:ring-blue-500/20' 
                        : 'bg-slate-800/50 border-slate-700 focus:border-blue-400 focus:ring-blue-400/20 text-white placeholder-slate-500'
                      }
                      ${focusedField === 'password' 
                        ? 'border-blue-500 ring-2 ring-blue-500/20' 
                        : ''
                      }
                      ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : ''}
                      ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={togglePasswordVisibility}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    disabled={loading}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <VisibilityOffIcon sx={{ fontSize: 18, color: isLight ? '#64748b' : '#94a3b8' }} />
                    ) : (
                      <VisibilityIcon sx={{ fontSize: 18, color: isLight ? '#64748b' : '#94a3b8' }} />
                    )}
                  </button>
                </div>
                <p className={`text-[10px] mt-1 ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                  Minimum 6 characters
                </p>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between">
                <label className="flex items-center cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-500 focus:ring-blue-500 focus:ring-2"
                    disabled={loading}
                  />
                  <span className={`ml-2 text-xs font-medium transition-colors ${
                    isLight 
                      ? 'text-slate-600 group-hover:text-slate-900' 
                      : 'text-slate-400 group-hover:text-slate-300'
                  }`}>
                    Remember me
                  </span>
                </label>
                
                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="text-xs font-bold text-blue-500 hover:text-blue-600 transition-colors hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500/50 rounded px-2 py-1"
                >
                  Forgot password?
                </button>
              </div>

              {/* Login Button */}
              <button
                type="submit"
                disabled={loading}
                className={`login-btn relative w-full py-4 rounded-xl font-bold text-white overflow-hidden group
                  bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500
                  transition-all duration-300 transform hover:scale-[1.02] hover:shadow-xl hover:shadow-blue-500/25
                  disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-none
                  focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:ring-offset-2
                `}
              >
                <span className="absolute inset-0 bg-white/20 transform -translate-x-full group-hover:translate-x-0 transition-transform duration-500" />
                <span className="relative flex items-center justify-center gap-2">
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <LoginIcon sx={{ fontSize: 18 }} />
                      <span>Sign In</span>
                    </>
                  )}
                </span>
              </button>
            </form>

            {/* Footer */}
            <div className={`mt-8 pt-6 border-t text-center ${
              isLight ? 'border-slate-200' : 'border-slate-700'
            }`}>
              <p className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                © {new Date().getFullYear()} Bellor EMS. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }

        @keyframes gridPan {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-40px, -40px, 0); }
        }

        @keyframes twinkle {
          0%, 100% { opacity: 0.25; transform: translateY(0) scale(0.9); }
          50% { opacity: 0.9; transform: translateY(-10px) scale(1); }
        }

        @keyframes glowPulse {
          0%, 100% { box-shadow: 0 0 0 rgba(59, 130, 246, 0); }
          50% { box-shadow: 0 24px 80px rgba(59, 130, 246, 0.20); }
        }

        @keyframes bgDrift {
          0% { transform: translate3d(0, 0, 0); }
          50% { transform: translate3d(-18px, 14px, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }

        @keyframes logoFloat {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-8px) scale(1.02); }
        }

        @keyframes logoGlow {
          0%, 100% { box-shadow: 0 0 0 rgba(56, 189, 248, 0); }
          50% { box-shadow: 0 0 48px rgba(56, 189, 248, 0.45); }
        }
        
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
          20%, 40%, 60%, 80% { transform: translateX(5px); }
        }
        
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-blob {
          animation: blob 7s infinite;
        }
        
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        
        .animate-shake {
          animation: shake 0.5s ease-in-out;
        }
        
        .login-box {
          animation: fadeIn 0.6s ease-out;
        }

        .login-box {
          position: relative;
          overflow: hidden;
          will-change: transform;
          animation: fadeIn 0.6s ease-out, glowPulse 3.2s ease-in-out infinite;
        }

        .login-box::before {
          content: "";
          position: absolute;
          top: -40%;
          left: -60%;
          width: 60%;
          height: 180%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.35), transparent);
          transform: rotate(18deg);
          opacity: 0;
          transition: opacity 300ms ease;
          pointer-events: none;
        }

        .login-box:hover::before {
          opacity: 1;
          animation: shineSweep 1200ms ease forwards;
        }

        @keyframes shineSweep {
          0% { transform: translateX(0) rotate(18deg); }
          100% { transform: translateX(280%) rotate(18deg); }
        }

        .login-grid {
          position: absolute;
          inset: -40px;
          background-image:
            linear-gradient(rgba(148, 163, 184, 0.08) 1px, transparent 1px),
            linear-gradient(90deg, rgba(148, 163, 184, 0.08) 1px, transparent 1px);
          background-size: 40px 40px;
          mask-image: radial-gradient(circle at 30% 30%, rgba(0, 0, 0, 0.7), transparent 60%);
          opacity: 0.6;
          animation: gridPan 14s linear infinite;
          pointer-events: none;
        }

        .login-particles {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }

        .particle {
          position: absolute;
          width: 6px;
          height: 6px;
          border-radius: 9999px;
          background: rgba(59, 130, 246, 0.35);
          box-shadow: 0 0 18px rgba(59, 130, 246, 0.25);
          top: calc((var(--i) * 11%) + 6%);
          left: calc((var(--i) * 7%) + 10%);
          animation: twinkle calc(2600ms + (var(--i) * 90ms)) ease-in-out infinite;
          opacity: 0.2;
        }

        .hospital-blue-overlay {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(circle at 15% 12%, rgba(56, 189, 248, 0.26), transparent 45%),
            radial-gradient(circle at 85% 18%, rgba(37, 99, 235, 0.22), transparent 48%),
            radial-gradient(circle at 18% 78%, rgba(125, 211, 252, 0.26), transparent 50%),
            radial-gradient(circle at 88% 72%, rgba(14, 165, 233, 0.22), transparent 52%),
            radial-gradient(circle at 52% 52%, rgba(59, 130, 246, 0.12), transparent 58%);
          opacity: 0;
          transition: opacity 500ms ease;
          animation: bgDrift 10s ease-in-out infinite;
          pointer-events: none;
        }

        .hospital-blue-blobs {
          position: absolute;
          inset: 0;
          opacity: 0;
          transition: opacity 500ms ease;
          pointer-events: none;
        }

        .hospital-blue-blobs::before,
        .hospital-blue-blobs::after {
          content: "";
          position: absolute;
          border-radius: 9999px;
          filter: blur(48px);
          opacity: 0.55;
          mix-blend-mode: multiply;
          animation: blob 8s infinite;
          pointer-events: none;
        }

        .hospital-blue-blobs::before {
          width: 520px;
          height: 520px;
          left: -220px;
          top: 36%;
          background: rgba(59, 130, 246, 0.35);
        }

        .hospital-blue-blobs::after {
          width: 460px;
          height: 460px;
          right: -200px;
          top: 46%;
          background: rgba(14, 165, 233, 0.32);
          animation-delay: 1.2s;
        }

        :global(html[data-portal="hospital"]) .hospital-blue-overlay {
          opacity: 1;
        }

        :global(html[data-portal="hospital"]) .hospital-blue-blobs {
          opacity: 1;
        }

        :global(html[data-portal="hospital"]) .login-btn {
          background: linear-gradient(to right, #2563eb, #0ea5e9, #38bdf8) !important;
        }

        :global(html[data-portal="hospital"]) .login-btn.success {
          background: linear-gradient(to right, #22c55e, #10b981) !important;
        }

        :global(html[data-portal="hospital"]) .login-box h2 > span {
          background-image: linear-gradient(to right, #1d4ed8, #0ea5e9, #60a5fa) !important;
        }

        :global(html[data-portal="hospital"]) .login-box img[alt="Bellor EMS Logo"] {
          border-radius: 24px;
          animation: logoFloat 3.2s ease-in-out infinite;
          box-shadow: 0 0 0 rgba(56, 189, 248, 0);
          filter: drop-shadow(0 10px 28px rgba(2, 132, 199, 0.35)) drop-shadow(0 0 22px rgba(56, 189, 248, 0.25));
        }

        :global(html[data-portal="hospital"]) .login-box img[alt="Bellor EMS Logo"]:hover {
          animation: logoFloat 3.2s ease-in-out infinite, logoGlow 1.8s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .animate-blob,
          .login-box,
          .login-box:hover::before,
          .login-grid,
          .particle {
            animation: none !important;
            transition: none !important;
          }
        }
        
        .login-btn.success {
          background: linear-gradient(to right, #22c55e, #10b981);
        }
        
        /* Improve accessibility */
        input:focus-visible {
          outline: 2px solid #3b82f6;
          outline-offset: 2px;
        }
        
        button:focus-visible {
          outline: 2px solid #3b82f6;
          outline-offset: 2px;
        }
      `}</style>
    </div>
  );
};

export default Login;
