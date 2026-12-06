import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { ErrorAlert } from "../components/ErrorAlert";
import { Logo } from "../components/Logo";
import { useEscapeKey } from "../hooks/useEscapeKey";
import { compressImageForUpload } from "../utils/imageCompress";
import founderSignature from "../assets/founder-signature.png";

const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT - Abuja", "Gombe",
  "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara",
  "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau",
  "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"
];

const EXPERIENCE_OPTIONS = [
  "1 – 3 Years",
  "4 – 7 Years",
  "8 – 15 Years",
  "16 – 25 Years",
  "Over 25 Years"
];

export const MemberDashboard: React.FC = () => {
  const { memberAccount, memberProfile } = useAuth();
  const [profile, setProfile] = useState<any>(memberProfile);
  const [account, setAccount] = useState<any>(memberAccount);
  const [loading, setLoading] = useState(false);
  const [cardData, setCardData] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Self-Service Edit Contact Info state
  const [showEditContactModal, setShowEditContactModal] = useState(false);
  const [editForm, setEditForm] = useState({ email: "", phone: "" });
  const [editLoading, setEditLoading] = useState(false);

  // Self-Service Change Password state
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordModalError, setPasswordModalError] = useState<string | null>(null);
  const [showPasswordFields, setShowPasswordFields] = useState(false);

  // View ID Card Modal state
  const [showCardModal, setShowCardModal] = useState(false);

  // Passport Photo Upload state
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoStatusLabel, setPhotoStatusLabel] = useState<string>("Uploading...");

  // Practice & Licensing Details state
  const [practiceForm, setPracticeForm] = useState({
    isCurrentlyPracticing: true,
    yearsOfExperience: "",
    practiceType: "clinic",
    practiceState: "",
    practiceAddress: "",
    hasLicense: false,
    licenseNumber: "",
    licenseIssuer: "",
    licenseState: "",
    licenseDocumentRef: "",
  });
  const [otherPracticeText, setOtherPracticeText] = useState("");
  const [practiceSaving, setPracticeSaving] = useState(false);
  const [docUploading, setDocUploading] = useState(false);
  const [showPracticeForm, setShowPracticeForm] = useState(false);

  // Keyboard Escape handlers
  useEscapeKey(() => setShowEditContactModal(false), showEditContactModal);
  useEscapeKey(() => setShowChangePasswordModal(false), showChangePasswordModal);
  useEscapeKey(() => setShowCardModal(false), showCardModal);

  const fetchProfileAndCard = async () => {
    try {
      const res = await api.getMemberMe();
      if (res.success) {
        setAccount(res.account);
        setProfile(res.member);
        setEditForm({
          email: res.account.email,
          phone: res.account.phone,
        });

        if (res.member) {
          const rawType = res.member.practiceType || "clinic";
          const isStandard = ["clinic", "shop", "home"].includes(rawType);
          setPracticeForm({
            isCurrentlyPracticing: res.member.isCurrentlyPracticing ?? true,
            yearsOfExperience: res.member.yearsOfExperience || "",
            practiceType: isStandard ? rawType : "other",
            practiceState: res.member.practiceState || "",
            practiceAddress: res.member.practiceAddress || "",
            hasLicense: res.member.hasLicense ?? false,
            licenseNumber: res.member.licenseNumber || "",
            licenseIssuer: res.member.licenseIssuer || "",
            licenseState: res.member.licenseState || "",
            licenseDocumentRef: res.member.licenseDocumentRef || "",
          });
          if (!isStandard && rawType !== "other") {
            setOtherPracticeText(rawType);
          }
        }

        if (res.account?.membershipStatus?.toLowerCase() === "approved") {
          const cRes = await api.getMyIdCard();
          if (cRes.success && (cRes.hasCard || cRes.card)) {
            setCardData(cRes);
          } else {
            setCardData(null);
          }
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to load member profile details.");
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchProfileAndCard().finally(() => setLoading(false));
  }, []);

  const handleUpdateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await api.updateMemberProfile(editForm);
      if (res.success) {
        setSuccessMessage("Your contact information has been updated successfully.");
        setAccount(res.account);
        setShowEditContactModal(false);
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to update contact details.");
    } finally {
      setEditLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordModalError(null);
    setSuccessMessage(null);

    if (passwordForm.newPassword.length < 8) {
      setPasswordModalError("New password must be at least 8 characters long.");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordModalError("New passwords do not match.");
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await api.changeMemberPassword(passwordForm);
      if (res.success) {
        setSuccessMessage("Your password has been changed successfully.");
        setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
        setShowChangePasswordModal(false);
      }
    } catch (err: any) {
      setPasswordModalError(err.message || "Failed to update password. Please check your current password.");
    } finally {
      setPasswordLoading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setPhotoUploading(true);
    setPhotoStatusLabel("Preparing photo...");
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      // Automatically resize & compress large phone camera photos (3-12 MB -> ~150 KB JPEG)
      const preparedFile = await compressImageForUpload(rawFile, {
        maxWidth: 800,
        maxHeight: 1000,
        maxSizeBytes: 1.5 * 1024 * 1024,
        outputFilename: "passport.jpg",
      });

      if (preparedFile.size > 2 * 1024 * 1024) {
        setErrorMessage("Photo is still larger than 2 MB after compression. Please try a closer or simpler photo.");
        return;
      }

      setPhotoStatusLabel("Uploading photo...");
      const res = await api.uploadMemberSelfPhoto(preparedFile);
      if (res.success) {
        if (res.readyForAdminApproval || (profile?.yearsOfExperience && profile?.practiceState && profile?.practiceAddress)) {
          setSuccessMessage("Passport photograph uploaded! Processing, wait for admin approval.");
        } else {
          setSuccessMessage("Passport photograph uploaded successfully.");
        }
        await fetchProfileAndCard();
      }
    } catch (err: any) {
      setErrorMessage(
        err.message || "Could not upload photo. Please check your internet connection and try a clear photo from your gallery."
      );
    } finally {
      setPhotoUploading(false);
      setPhotoStatusLabel("Uploading...");
      e.target.value = "";
    }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setDocUploading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const isPdf = rawFile.type === "application/pdf" || rawFile.name.toLowerCase().endsWith(".pdf");
      const preparedFile = isPdf
        ? rawFile
        : await compressImageForUpload(rawFile, {
            maxWidth: 1400,
            maxHeight: 1800,
            maxSizeBytes: 3.5 * 1024 * 1024,
            outputFilename: "license_document.jpg",
          });

      if (preparedFile.size > 5 * 1024 * 1024) {
        setErrorMessage("License document exceeds the 5 MB limit. Please select a smaller file.");
        return;
      }

      const res = await api.uploadMemberLicenseDocument(preparedFile);
      if (res.success) {
        setPracticeForm((prev) => ({ ...prev, licenseDocumentRef: res.licenseDocumentRef }));
        setSuccessMessage("License / Certificate document uploaded successfully.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to upload document. Only JPG, PNG, WebP, and PDF files under 5 MB are accepted.");
    } finally {
      setDocUploading(false);
      e.target.value = "";
    }
  };

  const handleSavePracticeProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!practiceForm.practiceState) {
      setErrorMessage("Please select your current State of practice.");
      return;
    }

    if (!practiceForm.practiceAddress || practiceForm.practiceAddress.trim().length < 5) {
      setErrorMessage("Please enter your current clinic, shop, or practice address.");
      return;
    }

    if (!practiceForm.yearsOfExperience) {
      setErrorMessage("Please select your years of experience in practice.");
      return;
    }

    if (practiceForm.practiceType === "other" && !otherPracticeText.trim()) {
      setErrorMessage("Please specify your practice setting.");
      return;
    }

    setPracticeSaving(true);
    try {
      const finalPracticeType =
        practiceForm.practiceType === "other"
          ? (otherPracticeText.trim() || "Other Practice")
          : practiceForm.practiceType;

      const res = await api.updateMemberPracticeProfile({
        ...practiceForm,
        practiceType: finalPracticeType,
      });
      if (res.success) {
        if (hasIssuedCard) {
          setSuccessMessage("Practice details updated successfully.");
        } else if (profile?.passportPhotoRef || account?.passportPhotoRef) {
          setSuccessMessage("Profile submitted! Processing, wait for admin approval.");
        } else {
          setSuccessMessage("Practice details recorded. Please upload your passport photograph above so your card can be processed.");
        }
        await fetchProfileAndCard();
        setShowPracticeForm(false);
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to update practice information. Please try again.");
    } finally {
      setPracticeSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading your membership portal..." />;
  }

  const status = account?.membershipStatus?.toLowerCase() || "pending";
  const isApproved = status === "approved";
  const isRejected = status === "rejected";
  const isPending = status === "pending";

  const hasIssuedCard = Boolean(cardData && (cardData.hasCard || cardData.card));
  const hasPhoto = Boolean(profile?.passportPhotoRef || account?.passportPhotoRef);
  const hasPracticeDetails = Boolean(
    profile?.yearsOfExperience && profile?.practiceState && profile?.practiceAddress
  );
  const isProcessingApproval = !hasIssuedCard && hasPhoto && hasPracticeDetails;
  const cardDetails = cardData?.card || {};
  const memberDetails = cardData?.member || profile || {};
  const qrDataUrl = cardData?.qrCodeDataUrl || cardDetails.qrDataUri;

  return (
    <div style={{ maxWidth: "860px", margin: "1rem auto 3rem auto" }}>
      {/* Header Card */}
      <div
        style={{
          backgroundColor: "#ffffff",
          padding: "2rem",
          borderRadius: "8px",
          border: "1px solid #e2e8f0",
          borderLeft: isApproved ? "6px solid #16a34a" : isRejected ? "6px solid #dc2626" : "6px solid #d97706",
          marginBottom: "1.75rem",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1.5rem" }}>
          <div style={{ display: "flex", gap: "1.5rem", alignItems: "center", flexWrap: "wrap" }}>
            {/* Passport Photo Area - Highly Visible & Mobile-Safe Picker */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", position: "relative" }}>
              {isApproved && (
                <input
                  ref={photoInputRef}
                  id="passport-photo-input"
                  type="file"
                  accept="image/*"
                  disabled={photoUploading}
                  style={{
                    position: "absolute",
                    width: "1px",
                    height: "1px",
                    padding: 0,
                    margin: "-1px",
                    overflow: "hidden",
                    clip: "rect(0, 0, 0, 0)",
                    whiteSpace: "nowrap",
                    border: 0,
                    opacity: 0,
                  }}
                  onChange={handlePhotoUpload}
                />
              )}

              <button
                type="button"
                disabled={!isApproved || photoUploading}
                onClick={() => {
                  if (isApproved && !photoUploading) {
                    photoInputRef.current?.click();
                  }
                }}
                style={{
                  position: "relative",
                  cursor: isApproved && !photoUploading ? "pointer" : "default",
                  display: "block",
                  background: "none",
                  border: "none",
                  padding: 0,
                }}
                title={isApproved ? "Tap to upload your passport photograph" : undefined}
              >
                <div
                  style={{
                    width: "105px",
                    height: "128px",
                    borderRadius: "8px",
                    border: (profile?.passportPhotoRef || account?.passportPhotoRef) ? "2px solid #16a34a" : "2px dashed #0e623a",
                    backgroundColor: (profile?.passportPhotoRef || account?.passportPhotoRef) ? "#ffffff" : "#f0fdf4",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 2px 5px rgba(0,0,0,0.08)",
                  }}
                >
                  {profile?.passportPhotoRef || account?.passportPhotoRef ? (
                    <img
                      src={profile?.passportPhotoRef || account?.passportPhotoRef}
                      alt={account?.fullName || "Member"}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    <div style={{ textAlign: "center", padding: "0.5rem" }}>
                      <div style={{ fontSize: "1.8rem", marginBottom: "0.2rem" }}>📷</div>
                      <div style={{ fontSize: "0.72rem", color: "#0e623a", fontWeight: 700, lineHeight: 1.25 }}>
                        Tap to Upload Photo
                      </div>
                    </div>
                  )}
                </div>
              </button>

              {/* Photo Action Button */}
              {isApproved && (
                <button
                  type="button"
                  disabled={photoUploading}
                  onClick={() => photoInputRef.current?.click()}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.35rem",
                    backgroundColor: (profile?.passportPhotoRef || account?.passportPhotoRef) ? "#f1f5f9" : "#0e623a",
                    color: (profile?.passportPhotoRef || account?.passportPhotoRef) ? "#0e623a" : "#ffffff",
                    border: (profile?.passportPhotoRef || account?.passportPhotoRef) ? "1.5px solid #0e623a" : "none",
                    padding: "0.5rem 0.85rem",
                    borderRadius: "6px",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    cursor: photoUploading ? "not-allowed" : "pointer",
                    whiteSpace: "nowrap",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
                    textAlign: "center",
                  }}
                >
                  {photoUploading ? (
                    photoStatusLabel
                  ) : (profile?.passportPhotoRef || account?.passportPhotoRef) ? (
                    "🔄 Change Photo"
                  ) : (
                    "📷 Upload Passport Photo"
                  )}
                </button>
              )}
            </div>

            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <Logo size={36} />
                <span
                  style={{
                    backgroundColor: isApproved ? "#dcfce7" : isRejected ? "#fee2e2" : "#fef3c7",
                    color: isApproved ? "#166534" : isRejected ? "#991b1b" : "#92400e",
                    padding: "0.25rem 0.75rem",
                    borderRadius: "4px",
                    fontSize: "0.8rem",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                  }}
                >
                  {isApproved ? "Approved Member" : isRejected ? "Application Not Approved" : "Application Pending"}
                </span>
              </div>

              <h1 style={{ fontSize: "1.7rem", color: "#0f172a", margin: "0.2rem 0 0.3rem 0", fontWeight: 800 }}>
                {account?.fullName || profile?.fullName || "AMTMP Practitioner"}
              </h1>
              <p style={{ color: "#64748b", margin: 0, fontSize: "0.95rem" }}>
                Email: <strong>{account?.email}</strong> &nbsp;•&nbsp; Phone: <strong>{account?.phone}</strong>
              </p>
            </div>
          </div>

          {/* Registration Number Card (Only if Approved) */}
          {isApproved && profile?.registrationNumber && (
            <div
              style={{
                backgroundColor: "#f0fdf4",
                border: "2px solid #16a34a",
                padding: "1rem 1.25rem",
                borderRadius: "8px",
                textAlign: "center",
                minWidth: "200px",
              }}
            >
              <div style={{ fontSize: "0.75rem", color: "#166534", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.5px" }}>
                Official AMTMP Number
              </div>
              <div style={{ fontSize: "1.35rem", fontWeight: 900, color: "#0e623a", marginTop: "0.35rem", letterSpacing: "1px" }}>
                {profile.registrationNumber}
              </div>
              <div style={{ fontSize: "0.75rem", color: "#15803d", fontWeight: 600, marginTop: "0.25rem" }}>
                ● Active Official Standing
              </div>
            </div>
          )}
        </div>
      </div>

      <ErrorAlert message={errorMessage} onDismiss={() => setErrorMessage(null)} />

      {successMessage && (
        <div
          style={{
            backgroundColor: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderLeft: "5px solid #16a34a",
            color: "#166534",
            padding: "0.85rem 1.25rem",
            borderRadius: "6px",
            marginBottom: "1.5rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>{successMessage}</span>
          <button
            onClick={() => setSuccessMessage(null)}
            style={{ background: "none", border: "none", color: "#166534", fontWeight: 700, cursor: "pointer" }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Pending Application Guidance Box */}
      {isPending && (
        <div
          style={{
            backgroundColor: "#fffbeb",
            border: "1px solid #fef3c7",
            borderLeft: "5px solid #d97706",
            padding: "1.5rem",
            borderRadius: "8px",
            marginBottom: "1.75rem",
          }}
        >
          <h2 style={{ fontSize: "1.15rem", color: "#92400e", margin: "0 0 0.5rem 0", fontWeight: 700 }}>
            Application Under Review
          </h2>
          <p style={{ color: "#78350f", margin: 0, lineHeight: "1.6", fontSize: "0.95rem" }}>
            Your membership registration has been received by AMTMP and is awaiting review. Once approved, your official AMTMP Registration Number and member credentials will appear here.
          </p>
        </div>
      )}

      {/* Rejected Application Notice Box */}
      {isRejected && (
        <div
          style={{
            backgroundColor: "#fef2f2",
            border: "1px solid #fecaca",
            borderLeft: "5px solid #dc2626",
            padding: "1.5rem",
            borderRadius: "8px",
            marginBottom: "1.75rem",
          }}
        >
          <h2 style={{ fontSize: "1.15rem", color: "#991b1b", margin: "0 0 0.5rem 0", fontWeight: 700 }}>
            Application Not Approved
          </h2>
          <p style={{ color: "#7f1d1d", margin: "0 0 0.75rem 0", lineHeight: "1.6", fontSize: "0.95rem" }}>
            Your membership application could not be approved at this time.
          </p>
          {account?.rejectionReason && (
            <div style={{ backgroundColor: "#ffffff", padding: "1rem", borderRadius: "6px", border: "1px solid #fca5a5" }}>
              <div style={{ fontSize: "0.8rem", color: "#991b1b", fontWeight: 700, textTransform: "uppercase" }}>
                Reason provided by Administrator:
              </div>
              <div style={{ marginTop: "0.3rem", color: "#334155", fontSize: "0.95rem" }}>
                "{account.rejectionReason}"
              </div>
            </div>
          )}
        </div>
      )}

      {/* ID Card Status & Download Section (Only for Approved Members) */}
      {isApproved && (
        <div
          style={{
            backgroundColor: "#ffffff",
            padding: "1.75rem",
            borderRadius: "8px",
            border: "1px solid #e2e8f0",
            borderLeft: "6px solid #0e623a",
            marginBottom: "1.75rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1rem" }}>
            <div>
              <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                ID Card Status
              </div>
              <h2 style={{ fontSize: "1.3rem", color: isProcessingApproval ? "#0e623a" : "#0f172a", margin: "0.25rem 0 0 0", fontWeight: 800 }}>
                {hasIssuedCard
                  ? "Card Available"
                  : isProcessingApproval
                  ? "Processing, wait for admin approval"
                  : "Not Yet Issued"}
              </h2>
            </div>

            {hasIssuedCard && (
              <div className="no-print" style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setShowCardModal(true)}
                  style={{
                    backgroundColor: "#f1f5f9",
                    color: "#0e623a",
                    border: "1px solid #0e623a",
                    padding: "0.65rem 1.25rem",
                    borderRadius: "6px",
                    fontWeight: 700,
                    cursor: "pointer",
                    fontSize: "0.95rem",
                  }}
                >
                  VIEW ID CARD
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    backgroundColor: "#0e623a",
                    color: "#ffffff",
                    border: "none",
                    padding: "0.65rem 1.4rem",
                    borderRadius: "6px",
                    fontWeight: 800,
                    cursor: "pointer",
                    fontSize: "0.95rem",
                    boxShadow: "0 2px 4px rgba(14, 98, 58, 0.2)",
                  }}
                >
                  DOWNLOAD ID CARD
                </button>
              </div>
            )}
          </div>

          {hasIssuedCard ? (
            <div>
              <p style={{ color: "#166534", fontSize: "1rem", fontWeight: 600, margin: "0 0 1.25rem 0" }}>
                Your AMTMP Membership ID Card is ready.
              </p>

              {/* Printable ID Card Container (Isolated for print & PDF) */}
              <div
                id="printable-id-card-area"
                style={{
                  display: "flex",
                  gap: "1.5rem",
                  flexWrap: "wrap",
                  alignItems: "flex-start",
                }}
              >
                {/* ID Card Front */}
                <div
                  className="id-card-front"
                  style={{
                    width: "420px",
                    maxWidth: "100%",
                    borderRadius: "10px",
                    backgroundColor: "#ffffff",
                    border: "2px solid #0e623a",
                    boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
                    overflow: "hidden",
                    color: "#1e293b",
                  }}
                >
                  <div
                    style={{
                      backgroundColor: "#0e623a",
                      color: "#ffffff",
                      padding: "0.85rem 1rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                      borderBottom: "3px solid #d4af37",
                    }}
                  >
                    <Logo size={40} />
                    <div>
                      <div style={{ fontSize: "0.72rem", fontWeight: 900, letterSpacing: "0.5px", lineHeight: "1.2" }}>
                        ASSOCIATION OF MEDICAL AND TRADITIONAL MEDICINE PRACTITIONERS
                      </div>
                      <div style={{ fontSize: "0.65rem", color: "#fef08a", fontWeight: 700, letterSpacing: "0.8px", marginTop: "2px" }}>
                        OFFICIAL PRACTITIONER IDENTIFICATION CARD
                      </div>
                    </div>
                  </div>

                  <div style={{ padding: "1.2rem", display: "flex", gap: "1rem", alignItems: "center" }}>
                    <div
                      style={{
                        width: "90px",
                        height: "112px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        backgroundColor: "#f8fafc",
                        overflow: "hidden",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      {memberDetails.passportPhotoRef || profile?.passportPhotoRef ? (
                        <img
                          src={memberDetails.passportPhotoRef || profile?.passportPhotoRef}
                          alt={memberDetails.fullName || profile?.fullName}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <span style={{ fontSize: "0.7rem", color: "#94a3b8", textAlign: "center" }}>Photo</span>
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "0.68rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                        Name of Practitioner
                      </div>
                      <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {memberDetails.fullName || profile?.fullName}
                      </div>

                      <div style={{ marginTop: "0.45rem" }}>
                        <div style={{ fontSize: "0.65rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                          Registration Number
                        </div>
                        <div style={{ fontSize: "1.05rem", fontWeight: 900, color: "#0e623a", letterSpacing: "0.5px" }}>
                          {memberDetails.registrationNumber || profile?.registrationNumber}
                        </div>
                      </div>

                      <div style={{ marginTop: "0.4rem", display: "flex", justifyContent: "space-between" }}>
                        <div>
                          <div style={{ fontSize: "0.62rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                            Status
                          </div>
                          <div style={{ fontSize: "0.75rem", fontWeight: 800, color: "#166534" }}>ACTIVE</div>
                        </div>
                        <div>
                          <div style={{ fontSize: "0.62rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                            Issued
                          </div>
                          <div style={{ fontSize: "0.75rem", color: "#334155", fontWeight: 600 }}>
                            {cardDetails.issuedAt ? new Date(cardDetails.issuedAt).toLocaleDateString() : "—"}
                          </div>
                        </div>
                      </div>
                    </div>

                    {qrDataUrl && (
                      <div style={{ textAlign: "center", flexShrink: 0 }}>
                        <img
                          src={qrDataUrl}
                          alt="Verification QR"
                          style={{ width: "75px", height: "75px", display: "block" }}
                        />
                        <div style={{ fontSize: "0.55rem", color: "#64748b", fontWeight: 700, marginTop: "2px" }}>
                          SCAN TO VERIFY
                        </div>
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      backgroundColor: "#f8fafc",
                      padding: "0.45rem 1rem",
                      borderTop: "1px solid #e2e8f0",
                      display: "flex",
                      justifyContent: "flex-start",
                      alignItems: "center",
                      fontSize: "0.68rem",
                      color: "#64748b",
                    }}
                  >
                    <span>Card Code: <strong>{cardDetails.verificationCode || "—"}</strong></span>
                  </div>
                </div>

                {/* ID Card Back */}
                <div
                  className="id-card-back"
                  style={{
                    width: "420px",
                    maxWidth: "100%",
                    borderRadius: "10px",
                    backgroundColor: "#ffffff",
                    border: "2px solid #0e623a",
                    boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
                    overflow: "hidden",
                    color: "#1e293b",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div
                    style={{
                      backgroundColor: "#0e623a",
                      color: "#ffffff",
                      padding: "0.65rem 1rem",
                      textAlign: "center",
                      borderBottom: "3px solid #d4af37",
                      fontSize: "0.72rem",
                      fontWeight: 800,
                      letterSpacing: "0.5px",
                    }}
                  >
                    ASSOCIATION OF MEDICAL AND TRADITIONAL MEDICINE PRACTITIONERS
                  </div>

                  <div style={{ padding: "1.1rem 1.2rem 0.9rem 1.2rem", fontSize: "0.75rem", color: "#334155", lineHeight: "1.5" }}>
                    <p style={{ margin: "0 0 0.55rem 0", fontWeight: 600 }}>
                      This official credential certifies that the bearer is a registered, approved practitioner in good standing with AMTMP.
                    </p>
                    <p style={{ margin: "0 0 0.55rem 0", color: "#64748b" }}>
                      Any alteration or unauthorized possession of this identification invalidates the credential.
                    </p>
                    <p style={{ margin: 0, color: "#1e293b" }}>
                      <strong>If found, please call 07067090269 or visit amtmpng.com.</strong>
                    </p>
                  </div>

                  <div
                    style={{
                      backgroundColor: "#f8fafc",
                      padding: "0.5rem 1.2rem 0.65rem 1.2rem",
                      borderTop: "1px solid #e2e8f0",
                      display: "flex",
                      justifyContent: "flex-start",
                      alignItems: "flex-end",
                      fontSize: "0.7rem",
                      color: "#334155",
                    }}
                  >
                    <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-start" }}>
                      <img
                        src={founderSignature}
                        alt="Founder Signature"
                        style={{
                          height: "36px",
                          width: "auto",
                          objectFit: "contain",
                          display: "block",
                          marginBottom: "2px",
                        }}
                      />
                      <div style={{ width: "120px", borderTop: "1px solid #94a3b8", paddingTop: "3px", fontWeight: 700, color: "#0f172a" }}>
                        Founder
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Registered Practice Information Summary (Collapsible/Editable) */}
              <div
                style={{
                  marginTop: "2rem",
                  paddingTop: "1.5rem",
                  borderTop: "1px solid #e2e8f0",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
                  <div>
                    <h3 style={{ fontSize: "1.1rem", color: "#0f172a", margin: 0, fontWeight: 700 }}>
                      Your Registered Practice Information
                    </h3>
                    <p style={{ fontSize: "0.85rem", color: "#64748b", margin: "0.2rem 0 0 0" }}>
                      Official clinic and licensing record associated with your AMTMP credential.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPracticeForm(!showPracticeForm)}
                    style={{
                      backgroundColor: "#f1f5f9",
                      color: "#0e623a",
                      border: "1px solid #cbd5e1",
                      padding: "0.45rem 0.9rem",
                      borderRadius: "6px",
                      fontWeight: 700,
                      fontSize: "0.85rem",
                      cursor: "pointer",
                    }}
                  >
                    {showPracticeForm ? "✕ Hide Edit Form" : "✏️ Update Practice Details"}
                  </button>
                </div>

                {!showPracticeForm ? (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: "1rem",
                      backgroundColor: "#f8fafc",
                      padding: "1.25rem",
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>
                        State of Practice
                      </div>
                      <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#0f172a", marginTop: "0.2rem" }}>
                        {profile?.practiceState || "Not Specified"}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>
                        Experience
                      </div>
                      <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#0f172a", marginTop: "0.2rem" }}>
                        {profile?.yearsOfExperience || "Not Specified"}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>
                        Practice Facility
                      </div>
                      <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#0f172a", marginTop: "0.2rem" }}>
                        {profile?.practiceType === "clinic"
                          ? "Clinic / Maternity Centre"
                          : profile?.practiceType === "shop"
                          ? "Herbal Medicine Shop / Store"
                          : profile?.practiceType === "home"
                          ? "Home / Mobile Practice"
                          : profile?.practiceType || "Not Specified"}
                      </div>
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <div style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>
                        Practice / Clinic Address
                      </div>
                      <div style={{ fontSize: "0.95rem", color: "#1e293b", marginTop: "0.2rem", fontWeight: 600 }}>
                        {profile?.practiceAddress || "No physical address provided"}
                      </div>
                    </div>
                    {profile?.hasLicense && (
                      <div style={{ gridColumn: "1 / -1", borderTop: "1px dashed #cbd5e1", paddingTop: "0.75rem" }}>
                        <div style={{ fontSize: "0.75rem", color: "#166534", fontWeight: 700, textTransform: "uppercase" }}>
                          Existing License / Registration
                        </div>
                        <div style={{ fontSize: "0.9rem", color: "#334155", marginTop: "0.2rem" }}>
                          Number: <strong>{profile.licenseNumber || "N/A"}</strong>
                          {profile.licenseIssuer && ` • Issued by: ${profile.licenseIssuer}`}
                          {profile.licenseState && ` (${profile.licenseState})`}
                        </div>
                        {profile.licenseDocumentRef && (
                          <div style={{ marginTop: "0.4rem" }}>
                            <a
                              href={profile.licenseDocumentRef}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: "#0e623a", fontWeight: 700, fontSize: "0.85rem", textDecoration: "underline" }}
                            >
                              📄 View Uploaded License / Certificate Document
                            </a>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div>
              {isProcessingApproval ? (
                <div
                  style={{
                    backgroundColor: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderLeft: "5px solid #0e623a",
                    padding: "1.25rem 1.5rem",
                    borderRadius: "8px",
                    marginBottom: "1rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.5rem" }}>
                    <h3 style={{ fontSize: "1.1rem", color: "#0e623a", margin: 0, fontWeight: 800 }}>
                      ⏳ Processing, wait for admin approval.
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowPracticeForm(!showPracticeForm)}
                      style={{
                        backgroundColor: "#ffffff",
                        color: "#0e623a",
                        border: "1px solid #cbd5e1",
                        padding: "0.4rem 0.85rem",
                        borderRadius: "6px",
                        fontWeight: 700,
                        fontSize: "0.82rem",
                        cursor: "pointer",
                      }}
                    >
                      {showPracticeForm ? "✕ Hide Edit Form" : "✏️ Update Practice Details"}
                    </button>
                  </div>
                  <p style={{ color: "#166534", margin: "0 0 1rem 0", fontSize: "0.92rem", lineHeight: "1.5" }}>
                    Your passport photograph and practice profile have been received. Please wait while the AMTMP administrator reviews your details and assigns your official ID card.
                  </p>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.75rem" }}>
                    <div style={{ backgroundColor: "#ffffff", border: "1.5px solid #86efac", padding: "0.75rem 1rem", borderRadius: "6px", display: "flex", alignItems: "center", gap: "0.65rem" }}>
                      <span style={{ fontSize: "1.2rem" }}>✅</span>
                      <div>
                        <div style={{ fontSize: "0.82rem", fontWeight: 800, color: "#166534" }}>Step 1: Passport Photograph</div>
                        <div style={{ fontSize: "0.75rem", color: "#166534", fontWeight: 600 }}>Photo Uploaded</div>
                      </div>
                    </div>
                    <div style={{ backgroundColor: "#ffffff", border: "1.5px solid #86efac", padding: "0.75rem 1rem", borderRadius: "6px", display: "flex", alignItems: "center", gap: "0.65rem" }}>
                      <span style={{ fontSize: "1.2rem" }}>✅</span>
                      <div>
                        <div style={{ fontSize: "0.82rem", fontWeight: 800, color: "#166534" }}>Step 2: Practice & Address Details</div>
                        <div style={{ fontSize: "0.75rem", color: "#166534", fontWeight: 600 }}>Details Submitted</div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* ID Card Pending - Profile Completion Checklist */
                <div
                  style={{
                    backgroundColor: "#fffbeb",
                    border: "1px solid #fef3c7",
                    borderLeft: "5px solid #d97706",
                    padding: "1.25rem 1.5rem",
                    borderRadius: "8px",
                    marginBottom: "1.5rem",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.4rem" }}>
                    <span style={{ fontSize: "1.2rem" }}>⚠️</span>
                    <h3 style={{ fontSize: "1.1rem", color: "#92400e", margin: 0, fontWeight: 800 }}>
                      Profile Completion Required for ID Card Issuance
                    </h3>
                  </div>
                  <p style={{ color: "#78350f", margin: "0 0 1rem 0", fontSize: "0.92rem", lineHeight: "1.5" }}>
                    Please complete the two steps below so the AMTMP administrator can review and issue your official Identification Card:
                  </p>

                  {/* 2-Step Visual Checklist */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0.75rem" }}>
                    <div
                      style={{
                        backgroundColor: hasPhoto ? "#f0fdf4" : "#ffffff",
                        border: hasPhoto ? "1.5px solid #86efac" : "1.5px dashed #d97706",
                        padding: "0.85rem 1rem",
                        borderRadius: "6px",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                      }}
                    >
                      <span style={{ fontSize: "1.3rem" }}>
                        {hasPhoto ? "✅" : "📷"}
                      </span>
                      <div>
                        <div style={{ fontSize: "0.82rem", fontWeight: 800, color: hasPhoto ? "#166534" : "#92400e" }}>
                          Step 1: Passport Photograph
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "2px" }}>
                          {hasPhoto ? (
                            <strong style={{ color: "#166534" }}>Photo Uploaded</strong>
                          ) : (
                            "Tap the photo box above to upload"
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        backgroundColor: hasPracticeDetails ? "#f0fdf4" : "#ffffff",
                        border: hasPracticeDetails ? "1.5px solid #86efac" : "1.5px dashed #d97706",
                        padding: "0.85rem 1rem",
                        borderRadius: "6px",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                      }}
                    >
                      <span style={{ fontSize: "1.3rem" }}>
                        {hasPracticeDetails ? "✅" : "📝"}
                      </span>
                      <div>
                        <div style={{ fontSize: "0.82rem", fontWeight: 800, color: hasPracticeDetails ? "#166534" : "#92400e" }}>
                          Step 2: Practice & Address Details
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "2px" }}>
                          {hasPracticeDetails ? (
                            <strong style={{ color: "#166534" }}>Details Completed</strong>
                          ) : (
                            "Please fill out the form below"
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Practice Details Form (Shown when profile incomplete OR when user clicks Update) */}
          {((!hasIssuedCard && !isProcessingApproval) || showPracticeForm) && (
            <div
              style={{
                backgroundColor: "#f8fafc",
                border: "1.5px solid #cbd5e1",
                borderRadius: "8px",
                padding: "1.5rem",
                marginTop: hasIssuedCard ? "1.5rem" : "0",
              }}
            >
              <div style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: "0.75rem", marginBottom: "1.25rem" }}>
                <h3 style={{ fontSize: "1.15rem", color: "#0e623a", margin: "0 0 0.3rem 0", fontWeight: 800 }}>
                  Practitioner Practice & Location Information
                </h3>
                <p style={{ fontSize: "0.85rem", color: "#64748b", margin: 0 }}>
                  Please complete the following details. Fields with an asterisk (<span style={{ color: "#dc2626" }}>*</span>) are required.
                </p>
              </div>

              <form onSubmit={handleSavePracticeProfile}>
                {/* 1. Are you currently practicing? */}
                <div style={{ marginBottom: "1.25rem" }}>
                  <label style={{ display: "block", fontSize: "0.88rem", fontWeight: 800, color: "#1e293b", marginBottom: "0.5rem" }}>
                    Are you currently in active practice? <span style={{ color: "#dc2626" }}>*</span>
                  </label>
                  <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => setPracticeForm({ ...practiceForm, isCurrentlyPracticing: true })}
                      style={{
                        flex: 1,
                        minWidth: "160px",
                        padding: "0.65rem 1rem",
                        borderRadius: "6px",
                        border: practiceForm.isCurrentlyPracticing ? "2px solid #0e623a" : "1px solid #cbd5e1",
                        backgroundColor: practiceForm.isCurrentlyPracticing ? "#0e623a" : "#ffffff",
                        color: practiceForm.isCurrentlyPracticing ? "#ffffff" : "#334155",
                        fontWeight: 700,
                        fontSize: "0.9rem",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.4rem",
                      }}
                    >
                      {practiceForm.isCurrentlyPracticing && "✓ "} Yes, Currently Practicing
                    </button>
                    <button
                      type="button"
                      onClick={() => setPracticeForm({ ...practiceForm, isCurrentlyPracticing: false })}
                      style={{
                        flex: 1,
                        minWidth: "160px",
                        padding: "0.65rem 1rem",
                        borderRadius: "6px",
                        border: !practiceForm.isCurrentlyPracticing ? "2px solid #64748b" : "1px solid #cbd5e1",
                        backgroundColor: !practiceForm.isCurrentlyPracticing ? "#64748b" : "#ffffff",
                        color: !practiceForm.isCurrentlyPracticing ? "#ffffff" : "#334155",
                        fontWeight: 700,
                        fontSize: "0.9rem",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.4rem",
                      }}
                    >
                      {!practiceForm.isCurrentlyPracticing && "✓ "} No, Not Currently Active
                    </button>
                  </div>
                </div>

                {/* 2. Experience & State of Practice (2-column grid) */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem", marginBottom: "1.25rem" }}>
                  <div>
                    <label htmlFor="years-experience-select" style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#1e293b", marginBottom: "0.35rem" }}>
                      Years of Experience <span style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <select
                      id="years-experience-select"
                      required
                      value={practiceForm.yearsOfExperience}
                      onChange={(e) => setPracticeForm({ ...practiceForm, yearsOfExperience: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "0.65rem",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        backgroundColor: "#ffffff",
                        fontSize: "0.9rem",
                        boxSizing: "border-box",
                      }}
                    >
                      <option value="">-- Select Your Years of Experience --</option>
                      {EXPERIENCE_OPTIONS.map((exp) => (
                        <option key={exp} value={exp}>
                          {exp}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="practice-state-select" style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#1e293b", marginBottom: "0.35rem" }}>
                      Current State of Practice <span style={{ color: "#dc2626" }}>*</span>
                    </label>
                    <select
                      id="practice-state-select"
                      required
                      value={practiceForm.practiceState}
                      onChange={(e) => setPracticeForm({ ...practiceForm, practiceState: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "0.65rem",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        backgroundColor: "#ffffff",
                        fontSize: "0.9rem",
                        boxSizing: "border-box",
                      }}
                    >
                      <option value="">-- Select State in Nigeria --</option>
                      {NIGERIAN_STATES.map((state) => (
                        <option key={state} value={state}>
                          {state} State
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 3. Practice Setting / Facility Type */}
                <div style={{ marginBottom: "1.25rem" }}>
                  <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#1e293b", marginBottom: "0.45rem" }}>
                    Type of Practice Setting / Facility <span style={{ color: "#dc2626" }}>*</span>
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "0.6rem" }}>
                    {[
                      { key: "clinic", label: "Clinic / Maternity Centre" },
                      { key: "shop", label: "Herbal Medicine Shop / Store" },
                      { key: "home", label: "Home / Mobile Practice" },
                      { key: "other", label: "Other Practice" },
                    ].map((setting) => (
                      <button
                        key={setting.key}
                        type="button"
                        onClick={() => setPracticeForm({ ...practiceForm, practiceType: setting.key })}
                        style={{
                          padding: "0.65rem 0.85rem",
                          borderRadius: "6px",
                          border: practiceForm.practiceType === setting.key ? "2px solid #0e623a" : "1px solid #cbd5e1",
                          backgroundColor: practiceForm.practiceType === setting.key ? "#f0fdf4" : "#ffffff",
                          color: practiceForm.practiceType === setting.key ? "#0e623a" : "#334155",
                          fontWeight: practiceForm.practiceType === setting.key ? 800 : 500,
                          fontSize: "0.85rem",
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        {setting.label}
                      </button>
                    ))}
                  </div>

                  {practiceForm.practiceType === "other" && (
                    <div style={{ marginTop: "0.75rem" }}>
                      <label
                        htmlFor="other-practice-input"
                        style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "#334155", marginBottom: "0.3rem" }}
                      >
                        Specify Practice Type <span style={{ color: "#dc2626" }}>*</span>
                      </label>
                      <input
                        id="other-practice-input"
                        type="text"
                        required
                        placeholder="Please type your practice setting..."
                        value={otherPracticeText}
                        onChange={(e) => setOtherPracticeText(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "0.6rem 0.75rem",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          backgroundColor: "#ffffff",
                          fontSize: "0.9rem",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* 4. Current Practice Address */}
                <div style={{ marginBottom: "1.25rem" }}>
                  <label htmlFor="practice-address-input" style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#1e293b", marginBottom: "0.35rem" }}>
                    Current Physical Address (Clinic, Shop, or Work Location) <span style={{ color: "#dc2626" }}>*</span>
                  </label>
                  <textarea
                    id="practice-address-input"
                    required
                    rows={2}
                    value={practiceForm.practiceAddress}
                    onChange={(e) => setPracticeForm({ ...practiceForm, practiceAddress: e.target.value })}
                    placeholder="e.g. Suite 4, Alafia Traditional Clinic, Beside Central Mosque, Iwo Road, Ibadan"
                    style={{
                      width: "100%",
                      padding: "0.65rem",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      backgroundColor: "#ffffff",
                      fontSize: "0.9rem",
                      boxSizing: "border-box",
                      fontFamily: "inherit",
                      resize: "vertical",
                    }}
                  />
                  <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "3px" }}>
                    Where patients or clients visit you for consultation and treatment.
                  </div>
                </div>

                {/* 5. Existing License or Certificate (Optional) */}
                <div
                  style={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "1.15rem",
                    marginBottom: "1.5rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.6rem" }}>
                    <div>
                      <div style={{ fontSize: "0.88rem", fontWeight: 800, color: "#1e293b" }}>
                        Do you have an existing License or Certificate?
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                        (Optional)
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <button
                        type="button"
                        onClick={() => setPracticeForm({ ...practiceForm, hasLicense: false })}
                        style={{
                          padding: "0.35rem 0.75rem",
                          borderRadius: "4px",
                          border: !practiceForm.hasLicense ? "1.5px solid #64748b" : "1px solid #cbd5e1",
                          backgroundColor: !practiceForm.hasLicense ? "#64748b" : "#f8fafc",
                          color: !practiceForm.hasLicense ? "#ffffff" : "#475569",
                          fontWeight: 700,
                          fontSize: "0.8rem",
                          cursor: "pointer",
                        }}
                      >
                        No License Yet
                      </button>
                      <button
                        type="button"
                        onClick={() => setPracticeForm({ ...practiceForm, hasLicense: true })}
                        style={{
                          padding: "0.35rem 0.75rem",
                          borderRadius: "4px",
                          border: practiceForm.hasLicense ? "1.5px solid #0e623a" : "1px solid #cbd5e1",
                          backgroundColor: practiceForm.hasLicense ? "#0e623a" : "#f8fafc",
                          color: practiceForm.hasLicense ? "#ffffff" : "#475569",
                          fontWeight: 700,
                          fontSize: "0.8rem",
                          cursor: "pointer",
                        }}
                      >
                        Yes, I Have a License
                      </button>
                    </div>
                  </div>

                  {practiceForm.hasLicense && (
                    <div style={{ borderTop: "1px dashed #cbd5e1", paddingTop: "0.85rem", marginTop: "0.75rem" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem", marginBottom: "0.75rem" }}>
                        <div>
                          <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "#334155", marginBottom: "0.25rem" }}>
                            License / Certificate Number (Optional)
                          </label>
                          <input
                            type="text"
                            value={practiceForm.licenseNumber}
                            onChange={(e) => setPracticeForm({ ...practiceForm, licenseNumber: e.target.value })}
                            placeholder="e.g. OYS/TRM/2021/088"
                            style={{
                              width: "100%",
                              padding: "0.5rem",
                              borderRadius: "4px",
                              border: "1px solid #cbd5e1",
                              fontSize: "0.85rem",
                              boxSizing: "border-box",
                            }}
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "#334155", marginBottom: "0.25rem" }}>
                            Issuing Authority (Optional)
                          </label>
                          <input
                            type="text"
                            value={practiceForm.licenseIssuer}
                            onChange={(e) => setPracticeForm({ ...practiceForm, licenseIssuer: e.target.value })}
                            placeholder="e.g. Oyo State Ministry of Health"
                            style={{
                              width: "100%",
                              padding: "0.5rem",
                              borderRadius: "4px",
                              border: "1px solid #cbd5e1",
                              fontSize: "0.85rem",
                              boxSizing: "border-box",
                            }}
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "#334155", marginBottom: "0.25rem" }}>
                            State Where Issued (Optional)
                          </label>
                          <select
                            value={practiceForm.licenseState}
                            onChange={(e) => setPracticeForm({ ...practiceForm, licenseState: e.target.value })}
                            style={{
                              width: "100%",
                              padding: "0.5rem",
                              borderRadius: "4px",
                              border: "1px solid #cbd5e1",
                              fontSize: "0.85rem",
                              backgroundColor: "#ffffff",
                              boxSizing: "border-box",
                            }}
                          >
                            <option value="">-- Select State --</option>
                            {NIGERIAN_STATES.map((state) => (
                              <option key={state} value={state}>
                                {state}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Document Upload for License */}
                      <div>
                        <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "#334155", marginBottom: "0.35rem" }}>
                          Upload Certificate / License Photo or PDF (Optional)
                        </label>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                          <label
                            style={{
                              backgroundColor: "#f1f5f9",
                              color: "#0e623a",
                              border: "1.5px solid #0e623a",
                              padding: "0.5rem 1rem",
                              borderRadius: "6px",
                              fontSize: "0.82rem",
                              fontWeight: 700,
                              cursor: docUploading ? "not-allowed" : "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.35rem",
                            }}
                          >
                            {docUploading ? "Uploading File..." : "📁 Select Certificate File (JPG, PNG, PDF)"}
                            <input
                              type="file"
                              accept="image/*,application/pdf"
                              disabled={docUploading}
                              style={{
                                position: "absolute",
                                width: "1px",
                                height: "1px",
                                opacity: 0,
                                overflow: "hidden",
                              }}
                              onChange={handleDocUpload}
                            />
                          </label>

                          {practiceForm.licenseDocumentRef && (
                            <span style={{ fontSize: "0.8rem", color: "#166534", fontWeight: 700 }}>
                              ✓ Document attached
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: "0.25rem" }}>
                          Take a photo with your smartphone or choose a scanned document (Maximum 5 MB).
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Submit Action Button */}
                <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="submit"
                    disabled={practiceSaving}
                    style={{
                      flex: 1,
                      minWidth: "220px",
                      backgroundColor: "#0e623a",
                      color: "#ffffff",
                      border: "none",
                      padding: "0.85rem 1.5rem",
                      borderRadius: "6px",
                      fontSize: "0.98rem",
                      fontWeight: 800,
                      cursor: practiceSaving ? "not-allowed" : "pointer",
                      boxShadow: "0 2px 4px rgba(14, 98, 58, 0.25)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.5rem",
                    }}
                  >
                    {practiceSaving ? "Processing..." : "Upload to Process Card"}
                  </button>

                  {hasIssuedCard && showPracticeForm && (
                    <button
                      type="button"
                      onClick={() => setShowPracticeForm(false)}
                      style={{
                        backgroundColor: "#f1f5f9",
                        color: "#475569",
                        border: "1px solid #cbd5e1",
                        padding: "0.85rem 1.25rem",
                        borderRadius: "6px",
                        fontSize: "0.9rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Account Details & Self-Service Edit Card */}
      <div
        style={{
          backgroundColor: "#ffffff",
          padding: "1.75rem",
          borderRadius: "8px",
          border: "1px solid #e2e8f0",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.5rem" }}>
          <h3 style={{ fontSize: "1.15rem", color: "#0f172a", margin: 0, fontWeight: 700 }}>
            Practitioner Account Information
          </h3>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => {
                setPasswordModalError(null);
                setShowChangePasswordModal(true);
              }}
              style={{
                backgroundColor: "#ffffff",
                color: "#334155",
                border: "1px solid #cbd5e1",
                padding: "0.4rem 0.9rem",
                borderRadius: "4px",
                fontWeight: 700,
                fontSize: "0.85rem",
                cursor: "pointer",
              }}
            >
              Change Password
            </button>
            <button
              type="button"
              onClick={() => setShowEditContactModal(true)}
              style={{
                backgroundColor: "#f1f5f9",
                color: "#0e623a",
                border: "1px solid #cbd5e1",
                padding: "0.4rem 0.9rem",
                borderRadius: "4px",
                fontWeight: 700,
                fontSize: "0.85rem",
                cursor: "pointer",
              }}
            >
              Edit Contact Details
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.25rem" }}>
          <div>
            <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
              Full Legal Name
            </div>
            <div style={{ fontSize: "1rem", color: "#1e293b", fontWeight: 700, marginTop: "0.25rem" }}>
              {account?.fullName || profile?.fullName || "—"}
            </div>
            <div style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "2px" }}>
              Official name (Admin-managed)
            </div>
          </div>

          <div>
            <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
              Registered Email
            </div>
            <div style={{ fontSize: "1rem", color: "#1e293b", fontWeight: 600, marginTop: "0.25rem" }}>
              {account?.email || "—"}
            </div>
          </div>

          <div>
            <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
              Phone Number
            </div>
            <div style={{ fontSize: "1rem", color: "#1e293b", fontWeight: 600, marginTop: "0.25rem" }}>
              {account?.phone || "—"}
            </div>
          </div>

          <div>
            <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
              Application Standing
            </div>
            <div
              style={{
                fontSize: "1rem",
                fontWeight: 700,
                marginTop: "0.25rem",
                color: isApproved ? "#166534" : isRejected ? "#991b1b" : "#d97706",
              }}
            >
              {isApproved ? "Approved Member" : isRejected ? "Not Approved" : "Under Review (Pending)"}
            </div>
          </div>

          {profile?.practiceState && (
            <div>
              <div style={{ fontSize: "0.8rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                Practice Location
              </div>
              <div style={{ fontSize: "1rem", color: "#1e293b", fontWeight: 600, marginTop: "0.25rem" }}>
                {profile.practiceState} State
              </div>
              {profile.practiceAddress && (
                <div style={{ fontSize: "0.8rem", color: "#64748b", marginTop: "2px" }}>
                  {profile.practiceAddress}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen View ID Card Modal */}
      {showCardModal && hasIssuedCard && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 2000,
            padding: "1rem",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCardModal(false);
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              padding: "2rem",
              borderRadius: "10px",
              maxWidth: "920px",
              width: "100%",
              boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h3 style={{ fontSize: "1.3rem", color: "#0f172a", margin: 0, fontWeight: 800 }}>
                AMTMP Official ID Card Preview
              </h3>
              <button
                type="button"
                onClick={() => setShowCardModal(false)}
                style={{ background: "none", border: "none", fontSize: "1.5rem", color: "#64748b", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap", justifyContent: "center" }}>
              {/* Front Preview */}
              <div
                style={{
                  width: "420px",
                  borderRadius: "10px",
                  backgroundColor: "#ffffff",
                  border: "2px solid #0e623a",
                  boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    backgroundColor: "#0e623a",
                    color: "#ffffff",
                    padding: "0.85rem 1rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    borderBottom: "3px solid #d4af37",
                  }}
                >
                  <Logo size={40} />
                  <div>
                    <div style={{ fontSize: "0.72rem", fontWeight: 900, letterSpacing: "0.5px" }}>
                      ASSOCIATION OF MEDICAL AND TRADITIONAL MEDICINE PRACTITIONERS
                    </div>
                    <div style={{ fontSize: "0.65rem", color: "#fef08a", fontWeight: 700, letterSpacing: "0.8px" }}>
                      OFFICIAL PRACTITIONER IDENTIFICATION CARD
                    </div>
                  </div>
                </div>

                <div style={{ padding: "1.2rem", display: "flex", gap: "1rem", alignItems: "center" }}>
                  <div
                    style={{
                      width: "90px",
                      height: "112px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      backgroundColor: "#f8fafc",
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {memberDetails.passportPhotoRef || profile?.passportPhotoRef ? (
                      <img
                        src={memberDetails.passportPhotoRef || profile?.passportPhotoRef}
                        alt={memberDetails.fullName || profile?.fullName}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>Photo</span>
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "0.68rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                      Name of Practitioner
                    </div>
                    <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {memberDetails.fullName || profile?.fullName}
                    </div>

                    <div style={{ marginTop: "0.45rem" }}>
                      <div style={{ fontSize: "0.65rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                        Registration Number
                      </div>
                      <div style={{ fontSize: "1.05rem", fontWeight: 900, color: "#0e623a", letterSpacing: "0.5px" }}>
                        {memberDetails.registrationNumber || profile?.registrationNumber}
                      </div>
                    </div>

                    <div style={{ marginTop: "0.4rem", display: "flex", justifyContent: "space-between" }}>
                      <div>
                        <div style={{ fontSize: "0.62rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                          Status
                        </div>
                        <div style={{ fontSize: "0.75rem", fontWeight: 800, color: "#166534" }}>ACTIVE</div>
                      </div>
                      <div>
                        <div style={{ fontSize: "0.62rem", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                          Issued
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "#334155", fontWeight: 600 }}>
                          {cardDetails.issuedAt ? new Date(cardDetails.issuedAt).toLocaleDateString() : "—"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {qrDataUrl && (
                    <div style={{ textAlign: "center", flexShrink: 0 }}>
                      <img
                        src={qrDataUrl}
                        alt="Verification QR"
                        style={{ width: "75px", height: "75px", display: "block" }}
                      />
                      <div style={{ fontSize: "0.55rem", color: "#64748b", fontWeight: 700, marginTop: "2px" }}>
                        SCAN TO VERIFY
                      </div>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    backgroundColor: "#f8fafc",
                    padding: "0.45rem 1rem",
                    borderTop: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "flex-start",
                    alignItems: "center",
                    fontSize: "0.68rem",
                    color: "#64748b",
                  }}
                >
                  <span>Card Code: <strong>{cardDetails.verificationCode || "—"}</strong></span>
                </div>
              </div>

              {/* Back Preview */}
              <div
                style={{
                  width: "420px",
                  borderRadius: "10px",
                  backgroundColor: "#ffffff",
                  border: "2px solid #0e623a",
                  boxShadow: "0 4px 15px rgba(0,0,0,0.1)",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div
                  style={{
                    backgroundColor: "#0e623a",
                    color: "#ffffff",
                    padding: "0.65rem 1rem",
                    textAlign: "center",
                    borderBottom: "3px solid #d4af37",
                    fontSize: "0.72rem",
                    fontWeight: 800,
                    letterSpacing: "0.5px",
                  }}
                >
                  ASSOCIATION OF MEDICAL AND TRADITIONAL MEDICINE PRACTITIONERS
                </div>

                <div style={{ padding: "1.1rem 1.2rem 0.9rem 1.2rem", fontSize: "0.75rem", color: "#334155", lineHeight: "1.5" }}>
                  <p style={{ margin: "0 0 0.55rem 0", fontWeight: 600 }}>
                    This official credential certifies that the bearer is a registered, approved practitioner in good standing with AMTMP.
                  </p>
                  <p style={{ margin: "0 0 0.55rem 0", color: "#64748b" }}>
                    Any alteration or unauthorized possession of this identification invalidates the credential.
                  </p>
                  <p style={{ margin: 0, color: "#1e293b" }}>
                    <strong>If found, please call 07067090269 or visit amtmpng.com.</strong>
                  </p>
                </div>

                <div
                  style={{
                    backgroundColor: "#f8fafc",
                    padding: "0.5rem 1.2rem 0.65rem 1.2rem",
                    borderTop: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "flex-start",
                    alignItems: "flex-end",
                    fontSize: "0.7rem",
                    color: "#334155",
                  }}
                >
                  <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-start" }}>
                    <img
                      src={founderSignature}
                      alt="Founder Signature"
                      style={{
                        height: "36px",
                        width: "auto",
                        objectFit: "contain",
                        display: "block",
                        marginBottom: "2px",
                      }}
                    />
                    <div style={{ width: "120px", borderTop: "1px solid #94a3b8", paddingTop: "3px", fontWeight: 700, color: "#0f172a" }}>
                      Founder
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "1rem", marginTop: "1.5rem" }}>
              <button
                type="button"
                onClick={() => setShowCardModal(false)}
                style={{
                  backgroundColor: "#f1f5f9",
                  color: "#475569",
                  border: "1px solid #cbd5e1",
                  padding: "0.6rem 1.25rem",
                  borderRadius: "6px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Close Preview
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  backgroundColor: "#0e623a",
                  color: "#ffffff",
                  border: "none",
                  padding: "0.6rem 1.5rem",
                  borderRadius: "6px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                DOWNLOAD ID CARD
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Contact Modal */}
      {showEditContactModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "1rem",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowEditContactModal(false);
          }}
        >
          <div style={{ backgroundColor: "#ffffff", padding: "2rem", borderRadius: "8px", maxWidth: "440px", width: "100%" }}>
            <h3 style={{ fontSize: "1.2rem", color: "#0f172a", marginTop: 0 }}>
              Update Contact Information
            </h3>
            <p style={{ color: "#64748b", fontSize: "0.85rem", marginTop: "0.25rem" }}>
              In accordance with AMTMP security policy, you may update your email and telephone number. Official legal name and registration numbers can only be changed by executive administrators.
            </p>

            <form onSubmit={handleUpdateContact}>
              <div style={{ marginBottom: "1rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#475569", marginBottom: "0.3rem" }}>
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ marginBottom: "1.5rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#475569", marginBottom: "0.3rem" }}>
                  Phone Number
                </label>
                <input
                  type="text"
                  required
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                <button
                  type="button"
                  onClick={() => setShowEditContactModal(false)}
                  style={{ backgroundColor: "#f1f5f9", color: "#475569", border: "none", padding: "0.5rem 1rem", borderRadius: "4px", cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  style={{ backgroundColor: "#0e623a", color: "#ffffff", border: "none", padding: "0.5rem 1.25rem", borderRadius: "4px", fontWeight: 700, cursor: editLoading ? "not-allowed" : "pointer" }}
                >
                  {editLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Self-Service Change Password Modal */}
      {showChangePasswordModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "1rem",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowChangePasswordModal(false);
          }}
        >
          <div style={{ backgroundColor: "#ffffff", padding: "2rem", borderRadius: "8px", maxWidth: "440px", width: "100%" }}>
            <h3 style={{ fontSize: "1.2rem", color: "#0f172a", marginTop: 0, marginBottom: "0.4rem" }}>
              Change Account Password
            </h3>
            <p style={{ color: "#64748b", fontSize: "0.85rem", marginTop: 0, marginBottom: "1rem" }}>
              Choose a new password with at least 8 characters.
            </p>

            {passwordModalError && (
              <div
                style={{
                  backgroundColor: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  padding: "0.65rem 0.85rem",
                  borderRadius: "6px",
                  fontSize: "0.85rem",
                  marginBottom: "1rem",
                }}
              >
                {passwordModalError}
              </div>
            )}

            <form onSubmit={handleChangePassword}>
              <div style={{ marginBottom: "0.9rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#475569", marginBottom: "0.3rem" }}>
                  Current Password
                </label>
                <input
                  type={showPasswordFields ? "text" : "password"}
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ marginBottom: "0.9rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#475569", marginBottom: "0.3rem" }}>
                  New Password
                </label>
                <input
                  type={showPasswordFields ? "text" : "password"}
                  required
                  minLength={8}
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ marginBottom: "0.9rem" }}>
                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#475569", marginBottom: "0.3rem" }}>
                  Confirm New Password
                </label>
                <input
                  type={showPasswordFields ? "text" : "password"}
                  required
                  minLength={8}
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  style={{ width: "100%", padding: "0.6rem", borderRadius: "4px", border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                />
              </div>

              <label style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", fontSize: "0.82rem", color: "#475569", marginBottom: "1.25rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={showPasswordFields}
                  onChange={(e) => setShowPasswordFields(e.target.checked)}
                />
                Show passwords
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                <button
                  type="button"
                  onClick={() => setShowChangePasswordModal(false)}
                  style={{ backgroundColor: "#f1f5f9", color: "#475569", border: "none", padding: "0.55rem 1rem", borderRadius: "4px", cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passwordLoading}
                  style={{ backgroundColor: "#0e623a", color: "#ffffff", border: "none", padding: "0.55rem 1.25rem", borderRadius: "4px", fontWeight: 700, cursor: passwordLoading ? "not-allowed" : "pointer" }}
                >
                  {passwordLoading ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};