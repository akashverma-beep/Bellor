import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import PersonIcon from "@mui/icons-material/Person";
import LockIcon from "@mui/icons-material/Lock";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import logoImg from "../../assets/images/logo.png";
import api from "../../utils/api";
import { applyTheme, setStoredTheme } from "../../utils/theme";

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ identifier: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isButtonHovering, setIsButtonHovering] = useState(false);
  const [brandRef] = useAutoAnimate({ duration: 350, easing: "ease-out" });
  const [cardStackRef] = useAutoAnimate({ duration: 350, easing: "ease-out" });
  const [errorRef] = useAutoAnimate({ duration: 220, easing: "ease-out" });

  useEffect(() => {
    const normalized = setStoredTheme("light");
    applyTheme(normalized);
  }, []);

  useEffect(() => {
    const remembered = localStorage.getItem("rememberedIdentifier");
    if (remembered) {
      setFormData((prev) => ({ ...prev, identifier: remembered }));
    }
  }, []);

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
    if (loading || !validateForm()) return;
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
        localStorage.setItem("rememberedIdentifier", formData.identifier.trim());
      }
      if (user) {
        localStorage.setItem("user", JSON.stringify(user));
      }

      const role = user?.role;
      if (role === "SUPER_ADMIN") {
        navigate("/super-admin", { replace: true });
      } else if (role === "HOSPITAL_ADMIN") {
        navigate("/dashboard", { replace: true });
      } else if (role === "DOCTOR") {
        navigate("/doctor-dashboard", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Login failed. Please check your credentials.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bellor-login-page">
      <div className="bellor-bg-circle bellor-bg-circle-top" />
      <div className="bellor-bg-circle bellor-bg-circle-right" />
      <div className="bellor-bg-circle bellor-bg-circle-bottom" />

      <main className="bellor-login-shell">
        <section className="bellor-brand-wrap" ref={brandRef}>
          <div className="bellor-logo-ring">
            <img src={logoImg} alt="Bellor logo" className="bellor-logo" />
          </div>
          <h1 className="bellor-brand-text">BELLOR</h1>
        </section>

        <section className="bellor-card-stack" ref={cardStackRef}>
          <div className="bellor-card-backdrop" aria-hidden="true" />
          <div className="bellor-card">
            <div ref={errorRef}>
              {error && (
                <div className="bellor-error">
                  <ErrorOutlineIcon sx={{ fontSize: 18 }} />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="bellor-field-group">
                <label htmlFor="identifier" className="bellor-label">
                  <PersonIcon sx={{ fontSize: 22 }} />
                  <span>EMAIL OR PHONE</span>
                </label>
                <div className="bellor-input-wrap">
                  <PersonIcon sx={{ fontSize: 22 }} />
                  <input
                    id="identifier"
                    name="identifier"
                    type="text"
                    autoComplete="username"
                    placeholder="Enter your email or phone"
                    value={formData.identifier}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, identifier: e.target.value }));
                      setError("");
                    }}
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="bellor-field-group">
                <label htmlFor="password" className="bellor-label">
                  <LockIcon sx={{ fontSize: 22 }} />
                  <span>PASSWORD</span>
                </label>
                <div className="bellor-input-wrap">
                  <LockIcon sx={{ fontSize: 22 }} />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, password: e.target.value }));
                      setError("");
                    }}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="bellor-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={loading}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <VisibilityIcon sx={{ fontSize: 24 }} />
                    ) : (
                      <VisibilityOffIcon sx={{ fontSize: 24 }} />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className={`bellor-submit-btn ${isButtonHovering ? "bellor-submit-btn-hover" : ""}`}
                disabled={loading}
                onMouseEnter={() => setIsButtonHovering(true)}
                onMouseLeave={() => setIsButtonHovering(false)}
              >
                <span className="bellor-submit-sheen" aria-hidden="true" />
                <span className="bellor-submit-content">
                  <span>{loading ? "LOGGING IN..." : "LOGIN"}</span>
                  <ArrowForwardIcon sx={{ fontSize: 30 }} />
                </span>
              </button>
            </form>
          </div>
        </section>
      </main>

      <style>{`
        .bellor-login-page {
          position: relative;
          min-height: 100vh;
          min-height: 100dvh;
          width: 100%;
          overflow: hidden;
          background: #ddecfb;
          display: flex;
          justify-content: center;
          align-items: center;
          font-family: "Poppins", "Segoe UI", sans-serif;
          padding: clamp(12px, 2vh, 20px) 16px;
        }

        .bellor-bg-circle {
          position: absolute;
          border-radius: 999px;
          background: #c5daf0;
          opacity: 0.7;
          pointer-events: none;
        }

        .bellor-bg-circle-top {
          width: 290px;
          height: 290px;
          left: -70px;
          top: -58px;
        }

        .bellor-bg-circle-right {
          width: 250px;
          height: 250px;
          right: -115px;
          top: 230px;
          opacity: 0.5;
        }

        .bellor-bg-circle-bottom {
          width: 360px;
          height: 360px;
          right: -160px;
          bottom: -130px;
          background: #b1d9f6;
        }

        .bellor-login-shell {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 560px;
        }

        .bellor-brand-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          margin-top: 0;
        }

        .bellor-logo-ring {
          width: clamp(122px, 15vh, 164px);
          height: clamp(122px, 15vh, 164px);
          border-radius: 999px;
          background: #ffffff;
          border: clamp(7px, 0.9vh, 10px) solid #8bbde4;
          box-shadow: 0 12px 24px rgba(67, 126, 173, 0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          animation: bellorLogoPulse 2s ease-in-out infinite;
        }

        .bellor-logo {
          width: clamp(86px, 10.4vh, 112px);
          height: clamp(86px, 10.4vh, 112px);
          object-fit: contain;
        }

        .bellor-brand-text {
          margin: clamp(14px, 1.8vh, 18px) 0 0;
          color: #010b25;
          letter-spacing: 1.8px;
          font-size: clamp(2rem, 5.6vh, 2.85rem);
          font-weight: 800;
          line-height: 1;
        }

        .bellor-card-stack {
          position: relative;
          margin: clamp(18px, 2.7vh, 26px) auto 0;
        }

        .bellor-card-backdrop {
          position: absolute;
          inset: 0;
          transform: translate(10px, 12px);
          border-radius: 30px;
          background: rgba(109, 125, 141, 0.2);
          border: 1px solid rgba(108, 122, 138, 0.22);
          backdrop-filter: blur(2px);
          z-index: 0;
          pointer-events: none;
        }

        .bellor-card {
          position: relative;
          z-index: 1;
          width: 100%;
          border-radius: 30px;
          background: #f9fbfe;
          border: 2px solid rgba(141, 173, 202, 0.3);
          box-shadow: 0 13px 34px rgba(115, 147, 181, 0.2);
          padding: clamp(18px, 2.3vh, 24px) clamp(16px, 3vw, 24px);
          animation: bellorCardBounce 2.8s ease-in-out infinite;
        }

        .bellor-error {
          display: flex;
          gap: 8px;
          align-items: center;
          color: #b42318;
          background: #fee4e2;
          border: 1px solid #fecdca;
          border-radius: 12px;
          padding: 10px 12px;
          margin-bottom: 18px;
          font-size: 13px;
          font-weight: 600;
        }

        .bellor-field-group + .bellor-field-group {
          margin-top: clamp(14px, 1.8vh, 18px);
        }

        .bellor-label {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: clamp(0.84rem, 1.8vh, 0.95rem);
          letter-spacing: 1.4px;
          color: #20476b;
          font-weight: 700;
          margin-bottom: clamp(8px, 1.2vh, 11px);
        }

        .bellor-input-wrap {
          display: flex;
          align-items: center;
          gap: 10px;
          border: 2px solid #c7dce8;
          background: #fbfdff;
          border-radius: 20px;
          padding: 0 14px;
          min-height: clamp(50px, 6.4vh, 58px);
          color: #6f90a8;
        }

        .bellor-input-wrap input {
          width: 100%;
          border: 0;
          outline: 0;
          background: transparent;
          color: #5f788d;
          font-size: clamp(0.9rem, 1.8vh, 0.96rem);
          font-weight: 500;
          font-family: inherit;
        }

        .bellor-input-wrap input::placeholder {
          color: #7a94a9;
        }

        .bellor-eye-btn {
          border: 0;
          padding: 4px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: transparent;
          color: #6f90a8;
          cursor: pointer;
        }

        .bellor-submit-btn {
          margin-top: clamp(18px, 2.4vh, 24px);
          width: 100%;
          min-height: clamp(56px, 7vh, 64px);
          border: 0;
          border-radius: 24px;
          background: linear-gradient(90deg, #086cc5 0%, #2a8ed8 100%);
          color: #ffffff;
          font-size: 2rem;
          letter-spacing: 1.4px;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 16px;
          box-shadow: 0 9px 18px rgba(0, 104, 190, 0.3);
          cursor: pointer;
          position: relative;
          overflow: hidden;
          transition: transform 200ms ease, box-shadow 200ms ease, filter 200ms ease;
        }

        .bellor-submit-btn-hover {
          transform: translateY(-2px);
          box-shadow: 0 14px 24px rgba(0, 104, 190, 0.46);
          filter: saturate(1.08);
        }

        .bellor-submit-btn:disabled {
          opacity: 0.78;
          cursor: not-allowed;
        }

        .bellor-submit-content {
          position: relative;
          z-index: 2;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
        }

        .bellor-submit-content span {
          font-size: clamp(0.95rem, 1.8vh, 1rem);
          line-height: 1;
        }

        .bellor-submit-sheen {
          position: absolute;
          top: -40%;
          bottom: -40%;
          left: -35%;
          width: 36%;
          background: linear-gradient(
            110deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(255, 255, 255, 0.28) 48%,
            rgba(255, 255, 255, 0.5) 54%,
            rgba(255, 255, 255, 0) 100%
          );
          transform: translateX(-220%) skewX(-20deg);
          animation: bellorButtonSweep 2.4s ease-in-out infinite;
          z-index: 1;
          pointer-events: none;
        }

        .bellor-submit-btn:disabled .bellor-submit-sheen {
          opacity: 0.2;
          animation: none;
        }

        @keyframes bellorLogoPulse {
          0%,
          100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.06);
          }
        }

        @keyframes bellorCardBounce {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-5px);
          }
        }

        @keyframes bellorButtonSweep {
          0% {
            transform: translateX(-220%) skewX(-20deg);
          }
          60%,
          100% {
            transform: translateX(520%) skewX(-20deg);
          }
        }

        @media (max-width: 700px) {
          .bellor-login-page {
            padding: clamp(10px, 2vh, 14px) 12px;
          }

          .bellor-logo-ring {
            width: clamp(112px, 16vh, 140px);
            height: clamp(112px, 16vh, 140px);
            border-width: clamp(6px, 0.9vh, 8px);
          }

          .bellor-logo {
            width: clamp(78px, 11.5vh, 98px);
            height: clamp(78px, 11.5vh, 98px);
          }

          .bellor-brand-text {
            margin-top: 12px;
            font-size: clamp(1.85rem, 5vh, 2.45rem);
          }

          .bellor-card {
            border-radius: 24px;
            padding: clamp(16px, 2.2vh, 20px) 14px;
          }

          .bellor-card-stack {
            margin-top: clamp(14px, 2.4vh, 20px);
          }

          .bellor-card-backdrop {
            transform: translate(6px, 8px);
            border-radius: 24px;
          }

          .bellor-label {
            font-size: 0.82rem;
          }

          .bellor-input-wrap {
            min-height: clamp(46px, 6.2vh, 54px);
            border-radius: 18px;
            padding: 0 12px;
          }

          .bellor-input-wrap input {
            font-size: 0.88rem;
          }

          .bellor-submit-btn {
            min-height: clamp(52px, 6.5vh, 58px);
            border-radius: 20px;
            margin-top: clamp(14px, 2.2vh, 18px);
          }
        }
      `}</style>
    </div>
  );
};

export default Login;
