import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

export const Home: React.FC = () => {
  const [quickQuery, setQuickQuery] = useState("");
  const [quickResults, setQuickResults] = useState<any[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  useEffect(() => {
    if (window.location.hash === "#about") {
      const timer = setTimeout(() => {
        const el = document.getElementById("about");
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleQuickSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickError(null);

    const term = quickQuery.trim();
    if (term.length < 2) {
      setQuickError("Please enter at least 2 characters to search.");
      return;
    }

    setSearching(true);
    try {
      const res = await api.searchMembers(term);
      if (res.success) {
        setQuickResults(res.members);
      }
    } catch (err: any) {
      setQuickError(err.message || "Search failed. Please try again.");
      setQuickResults(null);
    } finally {
      setSearching(false);
    }
  };

  const scrollToSearch = (e: React.MouseEvent) => {
    const el = document.getElementById("registry-search");
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div style={{ maxWidth: "1000px", margin: "0.5rem auto 3rem auto" }}>
      {/* Refined Institutional Hero Section */}
      <section className="hero-section">
        <h1 className="hero-headline">
          Association of Medical and Traditional Medicine Practitioners
          <span className="hero-abbr">(AMTMP)</span>
        </h1>

        <p className="hero-copy">
          Official membership registration and practitioner directory for the Association of Medical and Traditional Medicine Practitioners.
        </p>

        <div className="hero-actions">
          <Link to="/register" className="btn-hero-primary">
            Become a Member
          </Link>
          <a href="#registry-search" onClick={scrollToSearch} className="btn-hero-secondary">
            Search Member
          </a>
        </div>
      </section>

      {/* 3 Coherent Primary Action Cards */}
      <section className="action-cards-grid">
        {/* Card 1: Become a Member */}
        <div className="action-card">
          <div>
            <span className="card-category-label">
              New Practitioners
            </span>
            <h2 className="card-heading">
              Become a Member
            </h2>
            <p className="card-description">
              For medical and traditional medicine practitioners to register and submit their formal membership application to AMTMP.
            </p>
          </div>
          <div>
            <Link to="/register" className="card-action-btn">
              Apply for Membership
            </Link>
          </div>
        </div>

        {/* Card 2: Member Login */}
        <div className="action-card">
          <div>
            <span className="card-category-label">
              Registered Members
            </span>
            <h2 className="card-heading">
              Member Login
            </h2>
            <p className="card-description">
              For existing or pending members to log in, review application status, manage dues, and view official registration records.
            </p>
          </div>
          <div>
            <Link to="/member/login" className="card-action-btn">
              Sign In to Member Portal
            </Link>
          </div>
        </div>

        {/* Card 3: Search Member */}
        <div className="action-card">
          <div>
            <span className="card-category-label">
              Public Registry
            </span>
            <h2 className="card-heading">
              Search Member
            </h2>
            <p className="card-description">
              Find verified medical and traditional medicine practitioners in the official national AMTMP membership directory.
            </p>
          </div>
          <div>
            <Link to="/search" className="card-action-btn">
              Search Registered Members
            </Link>
          </div>
        </div>
      </section>

      {/* About AMTMP Section */}
      <section id="about" className="about-section">
        {/* Introduction */}
        <div className="about-intro-block">
          <h2 className="about-section-title">
            About AMTMP
          </h2>
          <p className="about-intro-text">
            The <strong>Association of Medical and Traditional Medicine Practitioners (AMTMP)</strong> was established to promote responsible practice, professional development, and standards within medical and traditional medicine.
          </p>
          <p className="about-intro-text">
            Founded through a long-standing commitment to natural medicine and formally registered in 2026, AMTMP seeks to support practitioners through proper certification guidance, training, professional mentorship, and accountability.
          </p>
        </div>

        <hr className="about-divider" />

        {/* Profile of the Founder and Chairman */}
        <div className="founder-profile-card">
          <div className="founder-meta-header">
            <h3 className="founder-name">
              Profile of the Founder and Chairman
            </h3>
            <div className="founder-subtitle">
              Naturopath Yusuff Akinteye Ajibola (Yaa Shafiy), Founder and Chairman
            </div>
          </div>

          <div className="founder-bio-column">
            <p className="founder-bio-text">
              Naturopath Yusuff Akinteye Ajibola, popularly known as Yaa Shafiy, is a licensed practitioner with over 20 years of experience in natural medicine. He is the founder of Yaa Shafiy Clinic and Maternity Centre, registered with the Oyo State Ministry of Health.
            </p>
            <p className="founder-bio-text">
              Throughout his practice, he has developed herbal preparations for various health concerns and trained and mentored practitioners who have gone on to become licensed natural medicine practitioners.
            </p>
            <p className="founder-bio-text">
              His vision for AMTMP is to encourage responsible practice, improve professional standards, support practitioners in obtaining appropriate certifications, and help distinguish qualified practitioners from unqualified operators.
            </p>
          </div>
        </div>

        <hr className="about-divider" />

        {/* Benefits of AMTMP Membership */}
        <div className="benefits-section-block">
          <h3 className="benefits-heading">Benefits of AMTMP Membership</h3>
          <div className="benefits-grid">
            <div className="benefit-card">
              <div className="benefit-number-badge">1</div>
              <div className="benefit-content">
                <h4 className="benefit-title">Certification Guidance</h4>
                <p className="benefit-description">
                  Guidance on appropriate certification pathways and professional requirements.
                </p>
              </div>
            </div>

            <div className="benefit-card">
              <div className="benefit-number-badge">2</div>
              <div className="benefit-content">
                <h4 className="benefit-title">Training and Professional Development</h4>
                <p className="benefit-description">
                  Access to learning opportunities that strengthen knowledge and responsible practice.
                </p>
              </div>
            </div>

            <div className="benefit-card">
              <div className="benefit-number-badge">3</div>
              <div className="benefit-content">
                <h4 className="benefit-title">Mentorship and Guidance</h4>
                <p className="benefit-description">
                  Support from experienced practitioners to encourage professional growth.
                </p>
              </div>
            </div>

            <div className="benefit-card">
              <div className="benefit-number-badge">4</div>
              <div className="benefit-content">
                <h4 className="benefit-title">Professional Recognition and Networking</h4>
                <p className="benefit-description">
                  Opportunities to connect with fellow practitioners and build professional relationships.
                </p>
              </div>
            </div>

            <div className="benefit-card">
              <div className="benefit-number-badge">5</div>
              <div className="benefit-content">
                <h4 className="benefit-title">Standards and Accountability</h4>
                <p className="benefit-description">
                  Support for ethical practice, professional standards, and efforts to address unqualified practice within the field.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dedicated Search Member Section */}
      <section id="registry-search" className="search-registry-section">
        <h2 className="search-registry-title">
          Search the AMTMP Member Registry
        </h2>
        <p className="search-registry-copy">
          Verify a registered medical or traditional medicine practitioner using their name or official AMTMP registration number.
        </p>

        {quickError && (
          <div style={{ backgroundColor: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca", padding: "0.75rem 1rem", borderRadius: "6px", maxWidth: "640px", margin: "1rem auto 0 auto", fontSize: "0.9rem" }}>
            {quickError}
          </div>
        )}

        <form onSubmit={handleQuickSearch} className="search-form-unified">
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Enter practitioner name or registration number (e.g. AMTMP-26-0001)"
            className="search-field-unified"
            aria-label="Search practitioner by name or registration number"
          />
          <button
            type="submit"
            disabled={searching}
            className="search-btn-unified"
          >
            {searching ? "Searching..." : "Search Registry"}
          </button>
        </form>

        {quickResults !== null && (
          <div style={{ maxWidth: "640px", margin: "1.75rem auto 0 auto" }}>
            {quickResults.length === 0 ? (
              <div
                style={{
                  backgroundColor: "#f8fafc",
                  padding: "1.5rem",
                  borderRadius: "6px",
                  textAlign: "center",
                  color: "#64748b",
                  border: "1px dashed #cbd5e1",
                  fontSize: "0.95rem",
                }}
              >
                No active AMTMP member was found matching "<strong>{quickQuery}</strong>". Please verify the spelling or try searching with the practitioner's registration number.
              </div>
            ) : (
              <div style={{ display: "grid", gap: "0.75rem" }}>
                <div style={{ fontSize: "0.85rem", color: "#64748b", fontWeight: 600 }}>
                  Found {quickResults.length} registered {quickResults.length === 1 ? "practitioner" : "practitioners"}:
                </div>
                {quickResults.map((m, idx) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      padding: "1rem 1.25rem",
                      borderRadius: "6px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "0.75rem",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, color: "#166534", fontSize: "1.05rem" }}>
                        {m.fullName}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "#15803d", marginTop: "2px" }}>
                        Verified AMTMP Practitioner
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 800, color: "#0e623a", fontSize: "0.95rem", fontFamily: "monospace", letterSpacing: "0.5px" }}>
                        {m.registrationNumber}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "#166534", fontWeight: 700, textTransform: "uppercase" }}>
                        Active Member
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
