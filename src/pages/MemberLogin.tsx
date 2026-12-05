import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { ErrorAlert } from "../components/ErrorAlert";
import { Logo } from "../components/Logo";
import { useEscapeKey } from "../hooks/useEscapeKey";

export const MemberLogin: React.FC = () => {
  const { loginMember } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loginSuccessNotice, setLoginSuccessNotice] = useState<string | null>(null);

  // Interactive Forgot Password / Reset Modal state
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");
  const [showResetPasswords, setShowResetPasswords] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const closeForgotModal = () => {
    setShowForgotPassword(false);
    setResetError(null);
  };

  // Pressing Escape closes Forgot Password modal
  useEscapeKey(closeForgotModal, showForgotPassword);

  const openForgotModal = () => {
    setResetEmail(email.trim());
    setResetCode("");
    setResetNewPassword("");
    setResetConfirmPassword("");
    setResetError(null);
    setShowForgotPassword(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoginSuccessNotice(null);

    if (!email.trim() || !password.trim()) {
      setErrorMessage("Please enter both your registered email address and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      await loginMember({ email: email.trim(), password });
      navigate("/member/dashboard");
    } catch (err: any) {
      setErrorMessage(err.message || "The email or password is incorrect. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteCodeReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);

    if (!resetEmail.trim() || !/^\d{6}$/.test(resetCode.trim())) {
      setResetError("Please enter your registered email and the 6-digit reset code.");
      return;
    }

    if (resetNewPassword.length < 8) {
      setResetError("New password must be at least 8 characters long.");
      return;
    }

    if (resetNewPassword !== resetConfirmPassword) {
      setResetError("Passwords do not match. Please enter the same password in both fields.");
      return;
    }

    setResetLoading(true);
    try {
      const res = await api.resetMemberPassword({
        email: resetEmail.trim(),
        code: resetCode.trim(),
        newPassword: resetNewPassword,
        confirmPassword: resetConfirmPassword,
      });
      if (res.success) {
        setEmail(resetEmail.trim());
        setPassword("");
        setLoginSuccessNotice("Your password has been reset successfully. Please sign in with your new password.");
        closeForgotModal();
      }
    } catch (err: any) {
      setResetError(err.message || "Invalid or expired 6-digit code. Please try again.");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "460px", margin: "2rem auto 3rem auto" }}>
      <div
        style={{
          backgroundColor: "#ffffff",
          padding: "2.25rem 2rem",
          borderRadius: "8px",
          boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
          border: "1px solid #e2e8f0",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
          <Logo size={60} style={{ margin: "0 auto 0.75rem auto" }} />
          <h1 style={{ fontSize: "1.6rem", color: "#0f172a", marginTop: "0.4rem", marginBottom: "0.25rem", fontWeight: 800 }}>
            Member Login
          </h1>
          <p style={{ color: "#64748b", fontSize: "0.95rem", margin: 0 }}>
            Sign in to access your membership status and association profile.
          </p>
        </div>

        <ErrorAlert message={errorMessage} onDismiss={() => setErrorMessage(null)} />

        {loginSuccessNotice && (
          <div
            style={{
              backgroundColor: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderLeft: "5px solid #16a34a",
              color: "#166534",
              padding: "0.85rem 1rem",
              borderRadius: "6px",
              marginBottom: "1.25rem",
              fontSize: "0.9rem",
              lineHeight: 1.5,
            }}
          >
            {loginSuccessNotice}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "1.25rem" }}>
            <label style={{ display: "block", fontSize: "0.9rem", fontWeight: 600, color: "#334155", marginBottom: "0.4rem" }}>
              Registered Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="practitioner@example.com"
              required
              style={{
                width: "100%",
                padding: "0.75rem",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                fontSize: "1rem",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div style={{ marginBottom: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
              <label style={{ fontSize: "0.9rem", fontWeight: 600, color: "#334155" }}>
                Password
              </label>
              <button
                type="button"
                onClick={openForgotModal}
                style={{
                  background: "none",
                  border: "none",
                  color: "#0e623a",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  padding: 0,
                  textDecoration: "underline",
                }}
              >
                Forgot Password?
              </button>
            </div>
            <div style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={{
                  width: "100%",
                  padding: "0.75rem",
                  paddingRight: "2.75rem",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "1rem",
                  boxSizing: "border-box",
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute",
                  right: "0.75rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "#64748b",
                  fontSize: "1.1rem",
                  padding: "0.25rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {showPassword ? "👁️" : "👁️‍🗨️"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              width: "100%",
              padding: "0.85rem",
              backgroundColor: isSubmitting ? "#64748b" : "#0e623a",
              color: "#ffffff",
              border: "none",
              borderRadius: "6px",
              fontWeight: 800,
              fontSize: "1rem",
              cursor: isSubmitting ? "not-allowed" : "pointer",
              letterSpacing: "0.5px",
              marginTop: "0.5rem",
            }}
          >
            {isSubmitting ? "SIGNING IN..." : "LOGIN"}
          </button>
        </form>

        <div style={{ marginTop: "1.5rem", textAlign: "center", borderTop: "1px solid #f1f5f9", paddingTop: "1rem", fontSize: "0.9rem" }}>
          <span style={{ color: "#64748b" }}>Not yet registered? </span>
          <Link to="/register" style={{ color: "#0e623a", fontWeight: 700, textDecoration: "none" }}>
            Apply for Membership
          </Link>
        </div>
      </div>

      {/* Interactive Member Password Reset Modal */}
      {showForgotPassword && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "1rem",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeForgotModal();
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              padding: "1.75rem",
              borderRadius: "8px",
              maxWidth: "460px",
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <h3 style={{ fontSize: "1.2rem", color: "#0f172a", margin: 0, fontWeight: 800 }}>
                Reset Member Password
              </h3>
              <button
                type="button"
                onClick={closeForgotModal}
                aria-label="Close"
                style={{ background: "none", border: "none", fontSize: "1.3rem", color: "#64748b", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                backgroundColor: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderLeft: "4px solid #0e623a",
                color: "#166534",
                padding: "0.8rem 0.95rem",
                borderRadius: "6px",
                fontSize: "0.86rem",
                marginBottom: "1rem",
                lineHeight: 1.5,
              }}
            >
              <strong>How to reset your password:</strong> Contact the AMTMP Administrator via WhatsApp or phone to get your <strong>6-digit reset code</strong> (or reset link), then enter it below.
            </div>

            {resetError && (
              <div
                style={{
                  backgroundColor: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  padding: "0.7rem 0.9rem",
                  borderRadius: "6px",
                  fontSize: "0.86rem",
                  marginBottom: "1rem",
                  lineHeight: 1.45,
                }}
              >
                {resetError}
              </div>
            )}

            <form onSubmit={handleCompleteCodeReset}>
              <div style={{ marginBottom: "0.85rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#334155", marginBottom: "0.3rem" }}>
                  Registered Email Address
                </label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="practitioner@example.com"
                  style={{
                    width: "100%",
                    padding: "0.65rem",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.92rem",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ marginBottom: "0.85rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#334155", marginBottom: "0.3rem" }}>
                  6-Digit Reset Code (from AMTMP Admin)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  style={{
                    width: "100%",
                    padding: "0.65rem",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "1.1rem",
                    letterSpacing: "4px",
                    fontWeight: 700,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ marginBottom: "0.85rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#334155", marginBottom: "0.3rem" }}>
                  New Password (at least 8 characters)
                </label>
                <input
                  type={showResetPasswords ? "text" : "password"}
                  required
                  minLength={8}
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.65rem",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.92rem",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ marginBottom: "0.75rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#334155", marginBottom: "0.3rem" }}>
                  Confirm New Password
                </label>
                <input
                  type={showResetPasswords ? "text" : "password"}
                  required
                  minLength={8}
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.65rem",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.92rem",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <label style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", fontSize: "0.82rem", color: "#475569", marginBottom: "1rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={showResetPasswords}
                  onChange={(e) => setShowResetPasswords(e.target.checked)}
                />
                Show passwords
              </label>

              <button
                type="submit"
                disabled={resetLoading}
                style={{
                  width: "100%",
                  backgroundColor: resetLoading ? "#64748b" : "#0e623a",
                  color: "#ffffff",
                  border: "none",
                  padding: "0.75rem",
                  borderRadius: "6px",
                  fontWeight: 700,
                  fontSize: "0.95rem",
                  cursor: resetLoading ? "not-allowed" : "pointer",
                }}
              >
                {resetLoading ? "Updating Password..." : "Reset Password"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
