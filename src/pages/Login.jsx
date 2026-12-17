import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import "../App.css";
import "./LoginTypography.css";
import heroImage from "../assets/hero.jpg";

import {
  loginUser,
  saveToken,
  getCurrentUser,
} from "../services/api";

const AUTH_API = "/api/v1/auth";

async function postAuthRequest(endpoint, payload) {
  const response = await fetch(`${AUTH_API}/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    // The API may return an empty response for an error.
  }

  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(
      typeof detail === "string" ? detail : "The request could not be completed. Please try again."
    );
  }

  return data;
}

function Login({ adminOnly = false }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [recoveryMode, setRecoveryMode] = useState("login");
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  const navigate = useNavigate();
  const expectedRole = adminOnly ? "admin" : "user";

  const clearLoginFields = () => {
    setEmail("");
    setPassword("");
    setErrorMessage("");
  };

  const openForgotPassword = () => {
    setRecoveryEmail(email.trim());
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setRecoveryMessage("");
    setRecoveryError("");
    setRecoveryMode("request");
    setErrorMessage("");
  };

  const returnToLogin = () => {
    setRecoveryMode("login");
    setRecoveryMessage("");
    setRecoveryError("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (recoveryLoading) return;

    setRecoveryError("");
    setRecoveryMessage("");
    setRecoveryLoading(true);

    try {
      const result = await postAuthRequest("forgot-password", {
        email: recoveryEmail.trim(),
      });
      setRecoveryMessage(
        result?.message ||
          "If an account exists with this email address, a password reset OTP will be sent."
      );
      setRecoveryMode("verify");
    } catch (error) {
      setRecoveryError(error?.message || "Unable to request an OTP. Please try again.");
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (recoveryLoading) return;

    setRecoveryError("");
    setRecoveryMessage("");

    if (newPassword !== confirmPassword) {
      setRecoveryError("The passwords do not match.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      setRecoveryError("Your new password must contain between 8 and 128 characters.");
      return;
    }

    setRecoveryLoading(true);
    try {
      const result = await postAuthRequest("reset-password", {
        email: recoveryEmail.trim(),
        otp: otp.trim(),
        new_password: newPassword,
      });
      setRecoveryMessage(
        result?.message || "Password reset successfully. Please log in using your new password."
      );
      setPassword("");
      setRecoveryMode("success");
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setRecoveryError(error?.message || "Unable to reset your password. Please try again.");
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return;

    setErrorMessage("");
    setLoading(true);

    try {
      const loginData = await loginUser(email.trim(), password);

      if (!loginData?.access_token) {
        throw new Error("Login was successful, but no access token was received.");
      }

      saveToken(loginData.access_token);
      const currentUser = await getCurrentUser();
      const actualRole = currentUser?.role?.toLowerCase();

      if (!["user", "admin"].includes(actualRole)) {
        throw new Error("Your account has an invalid role. Please contact the administrator.");
      }

      if (actualRole !== expectedRole) {
        if (adminOnly) {
          throw new Error(
            "This login page is exclusively for administrators. Please use the regular User Login page."
          );
        }
        throw new Error("Administrator accounts must use the dedicated Administrator Login page.");
      }

      localStorage.setItem("portal_role", actualRole);
      setPassword("");
      setEmail("");
      navigate(actualRole === "admin" ? "/admin" : "/user", { replace: true });
    } catch (error) {
      console.error("Login error:", error);
      localStorage.removeItem("access_token");
      localStorage.removeItem("portal_role");
      setPassword("");

      const errorText = error?.message?.toLowerCase() || "";
      if (
        errorText.includes("incorrect email") ||
        errorText.includes("invalid email") ||
        errorText.includes("password") ||
        errorText.includes("not approved")
      ) {
        setErrorMessage("Invalid email or password, or your account is not approved.");
      } else if (
        errorText.includes("connect") ||
        errorText.includes("failed to fetch") ||
        errorText.includes("network")
      ) {
        setErrorMessage(
          "Unable to connect to the server. Please check your internet connection and make sure the backend is running."
        );
      } else {
        setErrorMessage(error?.message || "Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const registrationLink = "/register?role=user";

  return (
    <div className="login-page">
      <button
        type="button"
        className="back-to-home"
        onClick={() => navigate("/")}
        aria-label="Back to Veegronex home page"
        disabled={loading || recoveryLoading}
      >
        <span aria-hidden="true">←</span>
        Back to Home
      </button>

      <section
        className="login-hero"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(10, 45, 25, 0.05) 0%, rgba(5, 60, 32, 0.12) 30%, rgba(3, 58, 32, 0.35) 55%, rgba(2, 50, 28, 0.72) 78%, rgba(2, 43, 25, 0.96) 100%), url(${heroImage})`,
        }}
      >
        <div className="hero-overlay">
          <div className="hero-content">
            <span className="hero-label">
              <span className="hero-dot"></span>
              DIRECT FROM SOURCE
            </span>
            <h1>
              Fresh prices,
              <br />
              straight from
              <br />
              the field.
            </h1>
            <p>
              A smarter way to manage daily vegetable prices, monitor market trends, and keep your
              business connected to fresh produce.
            </p>
            <div className="hero-bottom-line">
              <span></span>
              LIVE VEGETABLE PRICE MANAGEMENT
            </div>
          </div>
        </div>
      </section>

      <section className="login-section">
        <div className="login-container">
          <div className="logo-placeholder">VG</div>
          <h2 className="company-name">Veegronex FreshFlow</h2>

          <div className="login-card">
            {recoveryMode === "login" && (
              <>
                <div className="login-portal-label">
                  {adminOnly ? "ADMINISTRATOR ACCESS" : "USER PORTAL ACCESS"}
                </div>
                <h3>{adminOnly ? "Administrator Login" : "Welcome back"}</h3>
                <p className="login-description">
                  {adminOnly
                    ? "Sign in with your authorized administrator credentials."
                    : "Sign in to access your vegetable management portal."}
                </p>

                {errorMessage && (
                  <div className="login-error" role="alert" aria-live="polite">
                    {errorMessage}
                  </div>
                )}

                <form onSubmit={handleLogin} autoComplete="off">
                  <div className="input-group">
                    <label htmlFor="login-email">EMAIL</label>
                    <input
                      id="login-email"
                      name="login-email"
                      type="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setErrorMessage("");
                      }}
                      required
                      disabled={loading}
                      autoComplete="username"
                      spellCheck="false"
                    />
                  </div>

                  <div className="input-group">
                    <label htmlFor="login-password">PASSWORD</label>
                    <input
                      id="login-password"
                      name="login-password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrorMessage("");
                      }}
                      required
                      disabled={loading}
                      autoComplete="current-password"
                    />
                  </div>

                  <div className="forgot-password">
                    <button type="button" onClick={openForgotPassword} disabled={loading}>
                      Forgot password?
                    </button>
                  </div>

                  <button type="submit" className="login-button" disabled={loading}>
                    {loading
                      ? "Signing in..."
                      : adminOnly
                        ? "Sign in as Administrator"
                        : "Sign in to Portal"}
                  </button>
                </form>

                {!adminOnly && (
                  <div className="register-link">
                    <span>Don't have an account?</span>
                    <Link to={registrationLink}>Create an account</Link>
                  </div>
                )}

                <div className="demo-box">
                  <strong>{adminOnly ? "ADMINISTRATOR ACCESS" : "USER PORTAL ACCESS"}</strong>
                  <p>
                    {adminOnly
                      ? "This page is reserved for authorized Veegronex administrators. Administrator accounts cannot be created through public registration."
                      : "Use your approved Veegronex FreshFlow user account credentials to access the vegetable management portal."}
                  </p>
                </div>
              </>
            )}

            {recoveryMode === "request" && (
              <>
                <div className="login-portal-label">ACCOUNT RECOVERY</div>
                <h3>Forgot password?</h3>
                <p className="login-description">
                  Enter the email address registered to your FreshFlow account. We'll send a six-digit
                  verification code if an account matches.
                </p>
                {recoveryError && <div className="login-error" role="alert">{recoveryError}</div>}
                <form onSubmit={handleRequestOtp}>
                  <div className="input-group">
                    <label htmlFor="recovery-email">REGISTERED EMAIL</label>
                    <input
                      id="recovery-email"
                      type="email"
                      value={recoveryEmail}
                      onChange={(e) => setRecoveryEmail(e.target.value)}
                      placeholder="Enter your registered email"
                      autoComplete="email"
                      required
                      disabled={recoveryLoading}
                    />
                  </div>
                  <button type="submit" className="login-button" disabled={recoveryLoading}>
                    {recoveryLoading ? "Sending code..." : "Send verification code"}
                  </button>
                </form>
                <div className="register-link">
                  <button type="button" onClick={returnToLogin} disabled={recoveryLoading}>
                    Back to login
                  </button>
                </div>
              </>
            )}

            {recoveryMode === "verify" && (
              <>
                <div className="login-portal-label">VERIFY YOUR EMAIL</div>
                <h3>Reset your password</h3>
                <p className="login-description">
                  Enter the six-digit code sent to <strong>{recoveryEmail}</strong>. The code expires
                  after five minutes.
                </p>
                {recoveryMessage && <div className="demo-box" role="status">{recoveryMessage}</div>}
                {recoveryError && <div className="login-error" role="alert">{recoveryError}</div>}
                <form onSubmit={handleResetPassword}>
                  <div className="input-group">
                    <label htmlFor="recovery-otp">SIX-DIGIT OTP</label>
                    <input
                      id="recovery-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="Enter verification code"
                      required
                      disabled={recoveryLoading}
                    />
                  </div>
                  <div className="input-group">
                    <label htmlFor="new-password">NEW PASSWORD</label>
                    <input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter your new password"
                      required
                      disabled={recoveryLoading}
                    />
                  </div>
                  <div className="input-group">
                    <label htmlFor="confirm-new-password">CONFIRM NEW PASSWORD</label>
                    <input
                      id="confirm-new-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      required
                      disabled={recoveryLoading}
                    />
                  </div>
                  <button type="submit" className="login-button" disabled={recoveryLoading}>
                    {recoveryLoading ? "Resetting password..." : "Verify code and reset password"}
                  </button>
                </form>
                <div className="register-link">
                  <button type="button" onClick={() => setRecoveryMode("request")} disabled={recoveryLoading}>
                    Request another code
                  </button>
                  <button type="button" onClick={returnToLogin} disabled={recoveryLoading}>
                    Back to login
                  </button>
                </div>
              </>
            )}

            {recoveryMode === "success" && (
              <>
                <div className="login-portal-label">PASSWORD UPDATED</div>
                <h3>Password reset successful</h3>
                <p className="login-description" role="status">
                  {recoveryMessage} You can now sign in with your new password.
                </p>
                <button type="button" className="login-button" onClick={returnToLogin}>
                  Return to login
                </button>
              </>
            )}
          </div>

          <div className="security-info">
            <span>🔒 Secure connection</span>
            <span className="system-status">● System operational</span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Login;
