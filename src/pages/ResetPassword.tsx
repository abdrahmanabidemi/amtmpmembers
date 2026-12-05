import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../services/api";
import { ErrorAlert } from "../components/ErrorAlert";
import { Logo } from "../components/Logo";

export const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const urlToken = (searchParams.get("token") || "").trim();

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (newPassword.length < 8) {
      setErrorMessage("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match. Please enter the same password in both fields.");
      return;
    }

    if (!urlToken && (!email.trim() || !/^\d{6}$/.test(code.trim()))) {
      setErrorMessage("Please enter your registered email address and 6-digit reset code.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = urlToken
        ? { token: urlToken, newPassword, confirmPassword }
        : { email: email.trim(), code: code.trim(), newPassword, confirmPassword };

      const res = await api.resetMemberPassword(payload);
      if (res.success) {
        setSuccessMessage(
          res.message || "Your password has been reset successfully. You can now sign in."
        );
      }
    } catch (err: any) {
      setErrorMessage(
        err.message || "Unable to reset password. Your reset link or code may have expired."
      );
    } finally {
      setIsSubmitting(false);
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
          <Logo size={56} style={{ margin: "0 auto 0.75rem auto" }} />
          <h1 style={{ fontSize: "1.5rem", color: "#0f172a", marginTop: "0.4rem", marginBottom: "0.25rem", fontWeight: 800 }}>
            Set New Password
          </h1>
          <p style={{ color: "#64748b", fontSize: "0.92rem", margin: 0 }}>
            {urlToken
              ? "Enter a new password for your AMTMP Member Portal account."
              : "Enter your registered email, 6-digit reset code, and new password."}
          </p>
        </div>

        <ErrorAlert message={errorMessage} onDismiss={() => setErrorMessage(null)} />

        {successMessage ? (
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                backgroundColor: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderLeft: "5px solid #16a34a",
                color: "#166534",
                padding: "1rem 1.15rem",
                borderRadius: "6px",
                marginBottom: "1.5rem",
                textAlign: "left",
                fontSize: "0.95rem",
                lineHeight: 1.5,
              }}
            >
              {successMessage}
            </div>
            <Link
              to="/member/login"
              style={{
                display: "inline-block",
                width: "100%",
                padding: "0.85rem",
                backgroundColor: "#0e623a",
                color: "#ffffff",
                borderRadius: "6px",
                fontWeight: 800,
                fontSize: "0.98rem",
                textDecoration: "none",
                boxSizing: "border-box",
              }}
            >
              PROCEED TO MEMBER LOGIN
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {!urlToken && (
              <>
                <div style={{ marginBottom: "1.1rem" }}>
                  <label style={{ display: "block", fontSize: "0.9rem", fontWeight: 600, color: "#334155", marginBottom: "0.35rem" }}>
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

                <div style={{ marginBottom: "1.1rem" }}>
                  <label style={{ display: "block", fontSize: "0.9rem", fontWeight: 600, color: "#334155", marginBottom: "0.35rem" }}>
                    6-Digit Reset Code
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    required
                    style={{
                      width: "100%",
                      padding: "0.75rem",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "1.15rem",
                      letterSpacing: "4px",
                      fontWeight: 700,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </>
            )}

            <div style={{ marginBottom: "1.1rem" }}>
              <label style={{ display: "block", fontSize: "0.9rem", fontWeight: 600, color: "#334155", marginBottom: "0.35rem" }}>
                New Password (at least 8 characters)
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                minLength={8}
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

            <div style={{ marginBottom: "0.9rem" }}>
              <label style={{ display: "block", fontSize: "0.9rem", fontWeight: 600, color: "#334155", marginBottom: "0.35rem" }}>
                Confirm New Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                minLength={8}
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

            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                fontSize: "0.85rem",
                color: "#475569",
                marginBottom: "1.25rem",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />
              Show password
            </label>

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
              }}
            >
              {isSubmitting ? "UPDATING PASSWORD..." : "RESET PASSWORD"}
            </button>
          </form>
        )}

        <div style={{ marginTop: "1.5rem", textAlign: "center", borderTop: "1px solid #f1f5f9", paddingTop: "1rem", fontSize: "0.9rem" }}>
          <Link to="/member/login" style={{ color: "#0e623a", fontWeight: 700, textDecoration: "none" }}>
            ← Return to Member Login
          </Link>
        </div>
      </div>
    </div>
  );
};
