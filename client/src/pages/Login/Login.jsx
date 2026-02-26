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
  const [showRequiredFieldErrors, setShowRequiredFieldErrors] = useState(false);
  const [brandRef] = useAutoAnimate({ duration: 350, easing: "ease-out" });
  const [cardStackRef] = useAutoAnimate({ duration: 350, easing: "ease-out" });
  const [errorRef] = useAutoAnimate({ duration: 220, easing: "ease-out" });

  useEffect(() => {
    const normalized = setStoredTheme("light");
    applyTheme(normalized);
    localStorage.removeItem("rememberedIdentifier");
  }, []);

  const validateForm = () => {
    if (!formData.identifier.trim()) {
      setShowRequiredFieldErrors(true);
      setError("Email or phone number is required");
      return false;
    }
    if (!formData.password) {
      setShowRequiredFieldErrors(true);
      setError("Password is required");
      return false;
    }
    if (formData.password.length < 6) {
      setShowRequiredFieldErrors(false);
      setError("Password must be at least 6 characters");
      return false;
    }
    setShowRequiredFieldErrors(false);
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
      // Token is now stored in HttpOnly cookie by the backend; avoid persisting in JS storage
      localStorage.removeItem("token");
      if (rememberMe) {
        localStorage.setItem("rememberedIdentifier", formData.identifier);
      } else {
        localStorage.removeItem("rememberedIdentifier");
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
      <div className="bellor-bg-shape bellor-bg-shape-one" />
      <div className="bellor-bg-shape bellor-bg-shape-two" />
      <div className="bellor-bg-shape bellor-bg-shape-three" />

      <main className="bellor-login-layout">
        <span className="bellor-card-glow bellor-card-glow-a" aria-hidden="true" />
        <span className="bellor-card-glow bellor-card-glow-b" aria-hidden="true" />
        <span className="bellor-card-glow bellor-card-glow-c" aria-hidden="true" />
        <section className="bellor-layout-card">
          <span className="bellor-layout-aura" aria-hidden="true" />
          <span className="bellor-layout-spark" aria-hidden="true" />
          <section className="bellor-visual-panel">
            <div className="bellor-visual-copy">
              <span className="bellor-visual-chip">BELLOR EMERGENCY CARE</span>
              <h2>Fast Response, Better Outcomes</h2>
              <p>Manage ambulance assignments and patient transfer workflows with confidence.</p>
            </div>
          </section>

          <section className="bellor-login-shell" ref={cardStackRef}>
            <section className="bellor-card">
              <div className="bellor-card-content">
                <section className="bellor-brand-wrap" ref={brandRef}>
                  <div className="bellor-logo-ring">
                    <img src={logoImg} alt="Bellor logo" className="bellor-logo" />
                  </div>
                  <p className="bellor-brand-text">BELLOR</p>
                  <h1 className="bellor-login-title">Login</h1>
                  <p className="bellor-login-subtitle">Secure Dashboard Access</p>
                </section>

                <div ref={errorRef}>
                  {error && (
                    <div className="bellor-error">
                      <ErrorOutlineIcon sx={{ fontSize: 18 }} />
                      <span>{error}</span>
                    </div>
                  )}
                </div>

                <form onSubmit={handleSubmit} noValidate className="bellor-form" autoComplete="off">
                  <div className="bellor-field-group">
                    <label
                      htmlFor="login-identifier"
                      className={`bellor-label ${showRequiredFieldErrors && !formData.identifier.trim() ? "bellor-label-error" : ""}`}
                    >
                      <span>EMAIL OR PHONE</span>
                    </label>
                    <div
                      className={`bellor-input-wrap ${showRequiredFieldErrors && !formData.identifier.trim() ? "bellor-input-error" : ""}`}
                    >
                      <PersonIcon sx={{ fontSize: 20 }} />
                      <input
                        id="login-identifier"
                        name="login_identifier"
                        type="text"
                        autoComplete="off"
                        inputMode="text"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        data-lpignore="true"
                        data-1p-ignore="true"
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
                    <label
                      htmlFor="login-password"
                      className={`bellor-label ${showRequiredFieldErrors && !formData.password.trim() ? "bellor-label-error" : ""}`}
                    >
                      <span>PASSWORD</span>
                    </label>
                    <div
                      className={`bellor-input-wrap ${showRequiredFieldErrors && !formData.password.trim() ? "bellor-input-error" : ""}`}
                    >
                      <LockIcon sx={{ fontSize: 20 }} />
                      <input
                        id="login-password"
                        name="login_password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        data-lpignore="true"
                        data-1p-ignore="true"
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
                          <VisibilityIcon sx={{ fontSize: 20 }} />
                        ) : (
                          <VisibilityOffIcon sx={{ fontSize: 20 }} />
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
                    {loading ? (
                      <span className="bellor-spinner" aria-hidden="true" />
                    ) : (
                      <span className="bellor-submit-content">
                        <span>LOG IN</span>
                        <ArrowForwardIcon sx={{ fontSize: 18 }} />
                      </span>
                    )}
                  </button>
                </form>
              </div>
            </section>
          </section>
        </section>
      </main>

      <style>{`
        .bellor-login-page {
          position: relative;
          min-height: 100vh;
          min-height: 100dvh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px;
          overflow: hidden;
          background: radial-gradient(circle at 18% 16%, rgba(126, 183, 229, 0.45) 0%, rgba(126, 183, 229, 0) 38%),
            radial-gradient(circle at 84% 12%, rgba(90, 159, 214, 0.28) 0%, rgba(90, 159, 214, 0) 35%),
            linear-gradient(135deg, #eaf5ff 0%, #d8edff 48%, #c7e3ff 100%);
          font-family: "Poppins", "Segoe UI", sans-serif;
        }

        .bellor-login-page::before {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(255, 255, 255, 0.18) 0%,
            rgba(255, 255, 255, 0) 55%,
            rgba(66, 118, 160, 0.08) 100%
          );
          pointer-events: none;
        }

        .bellor-login-page::after {
          content: "";
          position: absolute;
          inset: 0;
          background-image: linear-gradient(
              rgba(255, 255, 255, 0.1) 1px,
              transparent 1px
            ),
            linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px);
          background-size: 42px 42px;
          -webkit-mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 0.5) 0%, transparent 72%);
          mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 0.5) 0%, transparent 72%);
          opacity: 0.18;
          pointer-events: none;
        }

        .bellor-bg-shape {
          position: absolute;
          border-radius: 999px;
          pointer-events: none;
          filter: blur(4px);
        }

        .bellor-bg-shape-one {
          width: 300px;
          height: 300px;
          top: -120px;
          left: -72px;
          background: rgba(99, 166, 218, 0.28);
        }

        .bellor-bg-shape-two {
          width: 260px;
          height: 260px;
          right: -90px;
          top: 190px;
          background: rgba(145, 201, 239, 0.4);
        }

        .bellor-bg-shape-three {
          width: 360px;
          height: 360px;
          left: -160px;
          bottom: -180px;
          background: rgba(113, 173, 221, 0.32);
        }

        .bellor-login-layout {
          position: relative;
          z-index: 1;
          width: min(1220px, 100%);
          animation: bellorShellEnter 560ms ease-out both;
          isolation: isolate;
        }

        .bellor-card-glow {
          position: absolute;
          border-radius: 999px;
          pointer-events: none;
          z-index: -1;
          filter: blur(30px);
          mix-blend-mode: screen;
          opacity: 0.74;
        }

        .bellor-card-glow-a {
          width: 320px;
          height: 320px;
          top: -70px;
          left: -56px;
          background: radial-gradient(circle, rgba(130, 194, 237, 0.72) 0%, rgba(130, 194, 237, 0) 70%);
          animation: bellorOrbFloatOne 9.5s ease-in-out infinite;
        }

        .bellor-card-glow-b {
          width: 360px;
          height: 360px;
          right: -74px;
          bottom: -84px;
          background: radial-gradient(circle, rgba(112, 150, 190, 0.62) 0%, rgba(112, 150, 190, 0) 72%);
          animation: bellorOrbFloatTwo 11.6s ease-in-out infinite;
        }

        .bellor-card-glow-c {
          width: 220px;
          height: 220px;
          left: 42%;
          top: -110px;
          background: radial-gradient(circle, rgba(224, 236, 248, 0.7) 0%, rgba(224, 236, 248, 0) 74%);
          animation: bellorOrbFloatThree 8.4s ease-in-out infinite;
        }

        .bellor-login-layout::before {
          content: "";
          position: absolute;
          inset: -60px -56px -64px;
          z-index: -2;
          border-radius: 54px;
          background: radial-gradient(
              circle at 16% 18%,
              rgba(132, 189, 233, 0.52) 0%,
              rgba(132, 189, 233, 0) 56%
            ),
            radial-gradient(
              circle at 84% 80%,
              rgba(95, 149, 196, 0.5) 0%,
              rgba(95, 149, 196, 0) 58%
            );
          filter: blur(36px);
          opacity: 0.72;
          pointer-events: none;
          animation: bellorGlowPulse 6.8s ease-in-out infinite;
        }

        .bellor-login-layout::after {
          content: "";
          position: absolute;
          inset: -84px -70px -92px;
          z-index: -3;
          border-radius: 72px;
          background: radial-gradient(
              circle at 82% 16%,
              rgba(232, 240, 249, 0.62) 0%,
              rgba(232, 240, 249, 0) 52%
            ),
            radial-gradient(
              circle at 24% 84%,
              rgba(126, 145, 169, 0.44) 0%,
              rgba(126, 145, 169, 0) 56%
            );
          filter: blur(44px);
          opacity: 0.66;
          pointer-events: none;
          animation: bellorBehindDrift 12.4s ease-in-out infinite;
        }

        .bellor-layout-card {
          position: relative;
          display: grid;
          grid-template-columns: minmax(420px, 1.15fr) minmax(360px, 0.85fr);
          min-height: 640px;
          border-radius: 34px;
          overflow: hidden;
          border: 1px solid rgba(229, 235, 243, 0.62);
          background: linear-gradient(
            145deg,
            rgba(255, 255, 255, 0.34) 0%,
            rgba(221, 231, 242, 0.24) 46%,
            rgba(197, 209, 224, 0.22) 100%
          );
          box-shadow: 0 28px 56px rgba(52, 79, 108, 0.28);
          backdrop-filter: blur(16px) saturate(128%);
          isolation: isolate;
          animation: bellorCardFloat 8s ease-in-out infinite;
        }

        .bellor-layout-aura {
          position: absolute;
          inset: -20% -10% -14%;
          z-index: 0;
          border-radius: 40px;
          background: radial-gradient(
              circle at 22% 24%,
              rgba(159, 209, 244, 0.52) 0%,
              rgba(159, 209, 244, 0) 45%
            ),
            radial-gradient(
              circle at 76% 68%,
              rgba(157, 176, 202, 0.5) 0%,
              rgba(157, 176, 202, 0) 48%
            );
          filter: blur(34px);
          opacity: 0.66;
          pointer-events: none;
          animation: bellorInnerAuraDrift 10.2s ease-in-out infinite;
        }

        .bellor-layout-spark {
          position: absolute;
          inset: -26% -24%;
          z-index: 0;
          border-radius: 44px;
          background: conic-gradient(
            from 0deg,
            rgba(255, 255, 255, 0) 0deg,
            rgba(206, 230, 250, 0.22) 54deg,
            rgba(255, 255, 255, 0) 112deg,
            rgba(158, 198, 229, 0.24) 190deg,
            rgba(255, 255, 255, 0) 248deg,
            rgba(221, 238, 252, 0.18) 320deg,
            rgba(255, 255, 255, 0) 360deg
          );
          filter: blur(40px);
          opacity: 0.46;
          mix-blend-mode: screen;
          pointer-events: none;
          animation: bellorAuraSpin 18s linear infinite;
        }

        .bellor-layout-card::before {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            165deg,
            rgba(255, 255, 255, 0.28) 0%,
            rgba(255, 255, 255, 0) 38%
          );
          pointer-events: none;
          animation: bellorCardSheen 7s ease-in-out infinite;
        }

        .bellor-layout-card::after {
          content: "";
          position: absolute;
          top: 24px;
          bottom: 24px;
          left: min(58.5%, calc(100% - 372px));
          width: 1px;
          background: linear-gradient(
            180deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(196, 214, 232, 0.7) 20%,
            rgba(196, 214, 232, 0.7) 80%,
            rgba(255, 255, 255, 0) 100%
          );
          pointer-events: none;
        }

        .bellor-visual-panel {
          position: relative;
          z-index: 1;
          min-height: 100%;
          overflow: hidden;
          background: url("/amb.jpeg") center / cover no-repeat;
          border-right: 1px solid rgba(213, 225, 238, 0.75);
        }

        .bellor-visual-panel::before {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            150deg,
            rgba(7, 28, 58, 0.44) 0%,
            rgba(19, 66, 109, 0.18) 44%,
            rgba(12, 38, 76, 0.64) 100%
          );
        }

        .bellor-visual-panel::after {
          content: "";
          position: absolute;
          left: -12%;
          right: -12%;
          bottom: -28%;
          height: 62%;
          background: radial-gradient(
            ellipse at center,
            rgba(255, 255, 255, 0.36) 0%,
            rgba(255, 255, 255, 0) 68%
          );
          filter: blur(8px);
          pointer-events: none;
          transform: rotate(-4deg);
        }

        .bellor-visual-copy {
          position: absolute;
          z-index: 1;
          left: 34px;
          right: 34px;
          bottom: 34px;
          color: #eef6ff;
          text-shadow: 0 6px 24px rgba(4, 19, 40, 0.44);
        }

        .bellor-visual-chip {
          display: inline-flex;
          padding: 6px 12px;
          border-radius: 999px;
          border: 1px solid rgba(230, 242, 255, 0.66);
          background: rgba(16, 57, 97, 0.32);
          font-size: 11px;
          letter-spacing: 1px;
          font-weight: 700;
        }

        .bellor-visual-copy h2 {
          margin: 14px 0 8px;
          font-size: clamp(1.35rem, 3vw, 1.9rem);
          line-height: 1.2;
          color: #ffffff;
        }

        .bellor-visual-copy p {
          margin: 0;
          font-size: clamp(0.88rem, 1.5vw, 1rem);
          color: rgba(236, 246, 255, 0.9);
          line-height: 1.5;
          max-width: 34ch;
        }

        .bellor-login-shell {
          position: relative;
          z-index: 1;
          min-height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 26px 24px;
          background: linear-gradient(
            155deg,
            rgba(250, 253, 255, 0.46) 0%,
            rgba(227, 235, 245, 0.34) 54%,
            rgba(211, 222, 235, 0.3) 100%
          );
          isolation: isolate;
        }

        .bellor-card {
          position: relative;
          width: min(100%, 430px);
        }

        .bellor-card-content {
          position: relative;
          border-radius: 0;
          padding: 6px 0 2px;
          border: 0;
          background: transparent;
          backdrop-filter: none;
        }

        .bellor-card-content::before {
          display: none;
        }

        .bellor-brand-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          margin-bottom: 20px;
        }

        .bellor-logo-ring {
          width: 84px;
          height: 84px;
          position: relative;
          border-radius: 999px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.82) 0%, rgba(214, 236, 255, 0.76) 100%);
          box-shadow: 0 12px 28px rgba(22, 44, 67, 0.32), 0 0 22px rgba(159, 186, 211, 0.42);
          animation: bellorLogoPulse 3.2s ease-in-out infinite;
          isolation: isolate;
        }

        .bellor-logo-ring::before {
          content: "";
          position: absolute;
          inset: -3px;
          border-radius: inherit;
          background: conic-gradient(
            from 0deg,
            rgba(40, 97, 141, 0.22),
            rgba(214, 235, 252, 0.75),
            rgba(40, 97, 141, 0.28),
            rgba(214, 235, 252, 0.75),
            rgba(40, 97, 141, 0.22)
          );
          filter: blur(0.4px);
          opacity: 0.9;
          z-index: 0;
          animation: bellorLogoSpin 10s linear infinite;
        }

        .bellor-logo-ring::after {
          content: "";
          position: absolute;
          inset: 4px;
          border-radius: inherit;
          background: radial-gradient(
            circle at 30% 22%,
            rgba(255, 255, 255, 0.96) 0%,
            rgba(229, 239, 248, 0.92) 52%,
            rgba(198, 215, 232, 0.9) 100%
          );
          box-shadow: inset 0 2px 6px rgba(255, 255, 255, 0.62), inset 0 -3px 8px rgba(125, 151, 176, 0.3);
          z-index: 1;
        }

        .bellor-logo {
          width: 56px;
          height: 56px;
          position: relative;
          z-index: 2;
          object-fit: contain;
          filter: drop-shadow(0 5px 8px rgba(33, 76, 112, 0.35));
          animation: bellorLogoBreath 2.4s ease-in-out infinite;
        }

        .bellor-brand-text {
          margin: 14px 0 2px;
          letter-spacing: 3px;
          font-size: 0.79rem;
          font-weight: 700;
          color: #295f8a;
        }

        .bellor-login-title {
          margin: 0;
          font-size: clamp(2.05rem, 5vw, 2.35rem);
          font-weight: 800;
          color: #1d4c76;
          line-height: 1.08;
          text-shadow: 0 8px 20px rgba(117, 162, 201, 0.28);
        }

        .bellor-login-subtitle {
          margin: 8px 0 0;
          font-size: 0.9rem;
          font-weight: 500;
          letter-spacing: 0.3px;
          color: #4c708f;
        }

        .bellor-form {
          margin-top: 12px;
        }

        .bellor-error {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #d32f2f;
          background: rgba(255, 235, 238, 0.9);
          border: 1px solid rgba(211, 47, 47, 0.24);
          border-radius: 12px;
          padding: 10px 12px;
          margin-bottom: 16px;
          font-size: 13px;
          font-weight: 600;
        }

        .bellor-field-group + .bellor-field-group {
          margin-top: 18px;
        }

        .bellor-label {
          display: flex;
          align-items: center;
          margin: 0 0 9px 4px;
          color: #2c5f89;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 1.1px;
        }

        .bellor-label-error {
          color: #c62828;
        }

        .bellor-input-wrap {
          display: flex;
          align-items: center;
          gap: 10px;
          min-height: 52px;
          padding: 0 12px;
          border-radius: 14px;
          border: 1px solid rgba(139, 176, 207, 0.58);
          background: linear-gradient(
            150deg,
            rgba(255, 255, 255, 0.16) 0%,
            rgba(224, 236, 247, 0.09) 100%
          );
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
          transition: border-color 180ms ease, box-shadow 180ms ease, background-color 180ms ease,
            transform 180ms ease;
        }

        .bellor-input-wrap svg {
          color: #4a7197;
        }

        .bellor-input-wrap:focus-within {
          border-color: #2b84cd;
          background: linear-gradient(
            150deg,
            rgba(255, 255, 255, 0.23) 0%,
            rgba(224, 236, 247, 0.13) 100%
          );
          box-shadow: 0 0 0 3px rgba(65, 141, 205, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.34);
          transform: translateY(-1px);
        }

        .bellor-input-wrap.bellor-input-error {
          border-color: rgba(211, 47, 47, 0.65);
          box-shadow: 0 0 0 3px rgba(211, 47, 47, 0.12);
        }

        .bellor-input-wrap input {
          width: 100%;
          border: 0;
          outline: 0;
          background: transparent;
          appearance: none;
          -webkit-appearance: none;
          color: #163f66;
          font-size: 15px;
          font-weight: 500;
          font-family: inherit;
        }

        .bellor-input-wrap input:-webkit-autofill,
        .bellor-input-wrap input:-webkit-autofill:hover,
        .bellor-input-wrap input:-webkit-autofill:focus,
        .bellor-input-wrap input:-webkit-autofill:active {
          -webkit-text-fill-color: #163f66;
          -webkit-box-shadow: 0 0 0 1000px rgba(255, 255, 255, 0) inset;
          box-shadow: 0 0 0 1000px rgba(255, 255, 255, 0) inset;
          transition: background-color 9999s ease-in-out 0s;
          caret-color: #163f66;
        }

        .bellor-input-wrap input::placeholder {
          color: #7390ac;
          font-size: 14px;
        }

        .bellor-eye-btn {
          width: 32px;
          height: 32px;
          border: 0;
          border-radius: 10px;
          padding: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: transparent;
          color: #4a7197;
          cursor: pointer;
          transition: background-color 160ms ease, color 160ms ease;
        }

        .bellor-eye-btn:hover:not(:disabled) {
          background: rgba(74, 113, 151, 0.14);
          color: #2f5f89;
        }

        .bellor-submit-btn {
          margin-top: 30px;
          width: 100%;
          min-height: 52px;
          position: relative;
          overflow: hidden;
          border: 0;
          border-radius: 999px;
          background: linear-gradient(135deg, #0066cc 0%, #1a87d8 100%);
          color: #ffffff;
          font-size: 1.05rem;
          font-weight: 700;
          letter-spacing: 0.4px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 10px 22px rgba(45, 141, 216, 0.36);
          cursor: pointer;
          transition: transform 200ms ease, box-shadow 200ms ease, background-color 200ms ease;
        }

        .bellor-submit-btn::before {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(110deg, rgba(255, 255, 255, 0) 24%, rgba(255, 255, 255, 0.28) 52%, rgba(255, 255, 255, 0) 78%);
          transform: translateX(-130%);
          transition: transform 440ms ease;
          pointer-events: none;
        }

        .bellor-submit-btn-hover {
          background: linear-gradient(135deg, #066bce 0%, #1e96de 52%, #31b8e8 100%);
          transform: translateY(-2px);
          box-shadow: 0 16px 28px rgba(45, 141, 216, 0.5);
        }

        .bellor-submit-btn-hover::before {
          transform: translateX(130%);
        }

        .bellor-submit-btn:disabled {
          background: linear-gradient(135deg, #63788f 0%, #4c6178 100%);
          box-shadow: 0 4px 12px rgba(76, 97, 120, 0.2);
          cursor: not-allowed;
        }

        .bellor-submit-content {
          position: relative;
          z-index: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 0 16px;
        }

        .bellor-submit-content span {
          font-size: 1.02rem;
          line-height: 1;
        }

        .bellor-spinner {
          width: 24px;
          height: 24px;
          border: 2px solid rgba(255, 255, 255, 0.35);
          border-top-color: #ffffff;
          border-radius: 50%;
          animation: bellorSpin 0.85s linear infinite;
        }

        @keyframes bellorLogoPulse {
          0% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(-3px) scale(1.04);
          }
          100% {
            transform: translateY(0) scale(1);
          }
        }

        @keyframes bellorLogoSpin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        @keyframes bellorLogoBreath {
          0%,
          100% {
            transform: scale(0.98);
            filter: drop-shadow(0 5px 8px rgba(33, 76, 112, 0.32));
          }
          50% {
            transform: scale(1.05);
            filter: drop-shadow(0 7px 10px rgba(33, 76, 112, 0.4));
          }
        }

        @keyframes bellorGlowPulse {
          0%,
          100% {
            opacity: 0.68;
            transform: scale(0.95);
          }
          50% {
            opacity: 1;
            transform: scale(1.08);
          }
        }

        @keyframes bellorBehindDrift {
          0%,
          100% {
            transform: translate3d(-2%, -1%, 0) scale(0.96);
            opacity: 0.58;
          }
          50% {
            transform: translate3d(3%, 2%, 0) scale(1.08);
            opacity: 0.96;
          }
        }

        @keyframes bellorShellEnter {
          0% {
            opacity: 0;
            transform: translateY(30px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes bellorSpin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        @keyframes bellorCardFloat {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-5px);
          }
        }

        @keyframes bellorCardSheen {
          0%,
          100% {
            opacity: 0.46;
          }
          50% {
            opacity: 0.82;
          }
        }

        @keyframes bellorOrbFloatOne {
          0%,
          100% {
            transform: translate3d(0, 0, 0) scale(0.96);
            opacity: 0.54;
          }
          50% {
            transform: translate3d(16px, 12px, 0) scale(1.1);
            opacity: 0.86;
          }
        }

        @keyframes bellorOrbFloatTwo {
          0%,
          100% {
            transform: translate3d(0, 0, 0) scale(1);
            opacity: 0.44;
          }
          50% {
            transform: translate3d(-20px, -14px, 0) scale(1.12);
            opacity: 0.78;
          }
        }

        @keyframes bellorOrbFloatThree {
          0%,
          100% {
            transform: translate3d(0, 0, 0) scale(0.94);
            opacity: 0.4;
          }
          50% {
            transform: translate3d(10px, -10px, 0) scale(1.08);
            opacity: 0.66;
          }
        }

        @keyframes bellorInnerAuraDrift {
          0%,
          100% {
            transform: translate3d(-3%, -2%, 0) scale(0.96);
            opacity: 0.44;
          }
          50% {
            transform: translate3d(4%, 2%, 0) scale(1.08);
            opacity: 0.78;
          }
        }

        @keyframes bellorAuraSpin {
          0% {
            transform: rotate(0deg) scale(1);
          }
          50% {
            transform: rotate(180deg) scale(1.04);
          }
          100% {
            transform: rotate(360deg) scale(1);
          }
        }

        @media (max-width: 1080px) {
          .bellor-card-glow {
            filter: blur(24px);
            opacity: 0.58;
          }

          .bellor-card-glow-a {
            width: 260px;
            height: 260px;
            top: -44px;
            left: -40px;
          }

          .bellor-card-glow-b {
            width: 300px;
            height: 300px;
            right: -52px;
            bottom: -62px;
          }

          .bellor-card-glow-c {
            width: 180px;
            height: 180px;
            top: -78px;
          }

          .bellor-layout-aura {
            inset: -18% -8% -12%;
            filter: blur(28px);
          }

          .bellor-layout-spark {
            inset: -20% -18%;
            filter: blur(34px);
          }

          .bellor-login-layout::before {
            inset: -42px -34px -46px;
          }

          .bellor-login-layout::after {
            inset: -56px -42px -62px;
          }

          .bellor-layout-card {
            grid-template-columns: minmax(340px, 1fr) minmax(330px, 0.95fr);
            min-height: 590px;
          }

          .bellor-visual-panel {
            min-height: 590px;
          }

          .bellor-visual-copy {
            left: 24px;
            right: 24px;
            bottom: 24px;
          }

          .bellor-login-shell {
            padding: 20px 18px;
          }
        }

        @media (max-width: 920px) {
          .bellor-login-page {
            padding: 14px 12px;
          }

          .bellor-login-layout {
            max-width: 560px;
          }

          .bellor-card-glow {
            filter: blur(18px);
            opacity: 0.46;
          }

          .bellor-card-glow-c {
            display: none;
          }

          .bellor-layout-aura {
            inset: -16% -6% -10%;
            filter: blur(22px);
            opacity: 0.52;
          }

          .bellor-layout-spark {
            inset: -16% -12%;
            filter: blur(28px);
            opacity: 0.34;
          }

          .bellor-login-layout::before {
            inset: -30px -24px -34px;
            filter: blur(26px);
            opacity: 0.62;
          }

          .bellor-login-layout::after {
            inset: -40px -30px -48px;
            filter: blur(34px);
            opacity: 0.54;
          }

          .bellor-layout-card {
            grid-template-columns: 1fr;
            min-height: auto;
            border-radius: 28px;
          }

          .bellor-layout-card::after {
            display: none;
          }

          .bellor-visual-panel {
            min-height: 230px;
            border-right: 0;
            border-bottom: 1px solid rgba(213, 225, 238, 0.75);
          }

          .bellor-visual-copy {
            left: 18px;
            right: 18px;
            bottom: 16px;
          }

          .bellor-visual-copy h2 {
            margin: 10px 0 6px;
            font-size: clamp(1.2rem, 5vw, 1.45rem);
          }

          .bellor-visual-copy p {
            max-width: 100%;
            font-size: 0.86rem;
          }

          .bellor-login-shell {
            min-height: auto;
            padding: 20px 16px 18px;
            background: transparent;
          }
        }

        @media (max-width: 700px) {
          .bellor-bg-shape-one {
            left: -130px;
          }

          .bellor-bg-shape-two {
            right: -130px;
          }

          .bellor-card-glow {
            opacity: 0.34;
          }

          .bellor-visual-panel {
            min-height: 185px;
          }

          .bellor-visual-chip {
            font-size: 10px;
            padding: 5px 10px;
          }

          .bellor-visual-copy h2 {
            font-size: 1.14rem;
            margin-top: 8px;
          }

          .bellor-visual-copy p {
            display: none;
          }

          .bellor-logo-ring {
            width: 76px;
            height: 76px;
          }

          .bellor-logo {
            width: 50px;
            height: 50px;
          }

          .bellor-login-title {
            font-size: clamp(1.82rem, 10vw, 2.1rem);
          }

          .bellor-login-subtitle {
            font-size: 0.82rem;
          }

          .bellor-label {
            font-size: 11px;
            letter-spacing: 0.9px;
          }

          .bellor-input-wrap {
            min-height: 47px;
            padding: 0 10px;
            border-radius: 12px;
          }

          .bellor-input-wrap input {
            font-size: 14px;
          }

          .bellor-submit-btn {
            min-height: 50px;
            margin-top: 26px;
          }
        }

        @media (max-width: 420px) {
          .bellor-login-layout {
            max-width: 100%;
          }

          .bellor-login-layout::before {
            inset: -20px -14px -26px;
            filter: blur(20px);
          }

          .bellor-login-layout::after {
            inset: -28px -18px -34px;
            filter: blur(24px);
          }

          .bellor-layout-card {
            border-radius: 22px;
          }

          .bellor-layout-aura,
          .bellor-layout-spark,
          .bellor-card-glow {
            display: none;
          }

          .bellor-visual-panel {
            min-height: 160px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .bellor-login-layout,
          .bellor-login-layout::before,
          .bellor-login-layout::after,
          .bellor-card-glow,
          .bellor-layout-card,
          .bellor-layout-card::before,
          .bellor-layout-aura,
          .bellor-layout-spark,
          .bellor-logo-ring,
          .bellor-logo-ring::before,
          .bellor-logo {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
};

export default Login;
