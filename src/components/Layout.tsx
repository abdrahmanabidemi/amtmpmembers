import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Logo } from "./Logo";

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userType, admin, memberAccount, logoutAdmin, logoutMember } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [homeDropdownOpen, setHomeDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    if (userType === "admin") {
      await logoutAdmin();
      navigate("/admin/login");
    } else if (userType === "member_account") {
      await logoutMember();
      navigate("/member/login");
    }
  };

  const closeMenu = () => {
    setMobileMenuOpen(false);
    setHomeDropdownOpen(false);
  };

  const handleHomeClick = (e: React.MouseEvent) => {
    closeMenu();
    setHomeDropdownOpen(false);
    if (location.pathname === "/") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleAboutClick = (e: React.MouseEvent) => {
    e.preventDefault();
    closeMenu();
    setHomeDropdownOpen(false);
    if (location.pathname === "/") {
      const el = document.getElementById("about");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      navigate("/");
      setTimeout(() => {
        const el = document.getElementById("about");
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        }
      }, 150);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", backgroundColor: "#f8fafc", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif", color: "#1e293b" }}>
      {/* Association Header */}
      <header className="site-header">
        <div className="header-container">
          
          {/* Logo and Association Name */}
          <Link to="/" onClick={closeMenu} className="header-brand">
            <Logo size={44} />
            <div>
              <div className="header-brand-title">
                Association of Medical and Traditional Medicine Practitioners
              </div>
              <div className="header-brand-abbr">
                (AMTMP)
              </div>
            </div>
          </Link>

          {/* Hamburger toggle for mobile devices */}
          <button
            type="button"
            className="mobile-nav-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? "✕" : "☰"}
          </button>

          {/* Unified Navigation Links */}
          <nav className={`desktop-nav ${mobileMenuOpen ? "is-open" : ""}`}>
            {/* Home with dropdown submenu */}
            <div
              className="nav-dropdown-container"
              onMouseEnter={() => setHomeDropdownOpen(true)}
              onMouseLeave={() => setHomeDropdownOpen(false)}
            >
              <Link
                to="/"
                onClick={handleHomeClick}
                className={`nav-link nav-dropdown-btn ${location.pathname === "/" ? "is-active" : ""}`}
                aria-expanded={homeDropdownOpen}
                aria-haspopup="true"
              >
                <span>Home</span>
                <span className="nav-caret" aria-hidden="true">▾</span>
              </Link>

              {homeDropdownOpen && (
                <div className="nav-dropdown-menu" role="menu">
                  <Link
                    to="/"
                    role="menuitem"
                    onClick={handleHomeClick}
                    className="nav-dropdown-item"
                  >
                    Home Overview
                  </Link>
                  <a
                    href="#about"
                    role="menuitem"
                    onClick={handleAboutClick}
                    className="nav-dropdown-item"
                  >
                    About AMTMP
                  </a>
                </div>
              )}
            </div>

            {/* Mobile-only sublink beneath Home */}
            <a
              href="#about"
              onClick={handleAboutClick}
              className="nav-link mobile-nav-sublink"
            >
              ↳ About AMTMP
            </a>

            <Link
              to="/search"
              onClick={closeMenu}
              className={`nav-link ${location.pathname === "/search" ? "is-active" : ""}`}
            >
              Search Member
            </Link>

            {userType === "admin" ? (
              <>
                <Link
                  to="/admin/dashboard"
                  onClick={closeMenu}
                  className={`nav-link ${location.pathname.startsWith("/admin") ? "is-active" : ""}`}
                >
                  Admin ({admin?.name || "Admin"})
                </Link>
                <button
                  onClick={() => { closeMenu(); handleLogout(); }}
                  style={{
                    backgroundColor: "transparent",
                    color: "#fecaca",
                    border: "1px solid rgba(239, 68, 68, 0.4)",
                    padding: "0.5rem 0.85rem",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    minHeight: "38px",
                  }}
                >
                  Log Out
                </button>
              </>
            ) : userType === "member_account" ? (
              <>
                <Link
                  to="/member/dashboard"
                  onClick={closeMenu}
                  className={`nav-link ${location.pathname.startsWith("/member/dashboard") ? "is-active" : ""}`}
                >
                  Member Dashboard {memberAccount?.fullName ? `(${memberAccount.fullName.split(" ")[0]})` : ""}
                </Link>
                <button
                  onClick={() => { closeMenu(); handleLogout(); }}
                  style={{
                    backgroundColor: "transparent",
                    color: "#fecaca",
                    border: "1px solid rgba(239, 68, 68, 0.4)",
                    padding: "0.5rem 0.85rem",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    minHeight: "38px",
                  }}
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/register"
                  onClick={closeMenu}
                  className={`nav-link nav-link-cta ${location.pathname === "/register" ? "is-active" : ""}`}
                >
                  Become a Member
                </Link>
                <Link
                  to="/member/login"
                  onClick={closeMenu}
                  className={`nav-link ${location.pathname === "/member/login" ? "is-active" : ""}`}
                >
                  Member Login
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Main Container */}
      <main style={{ flex: 1, maxWidth: "1200px", width: "100%", margin: "0 auto", padding: "1.5rem 1.25rem", boxSizing: "border-box" }}>
        {children}
      </main>

      {/* Professional Institutional Footer */}
      <footer style={{ backgroundColor: "#0f172a", color: "#94a3b8", padding: "2.5rem 1.25rem 1.5rem 1.25rem", borderTop: "1px solid #334155", marginTop: "auto", fontSize: "0.875rem" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "2rem", marginBottom: "2rem" }}>
            {/* Column 1: Association Info */}
            <div>
              <div style={{ color: "#ffffff", fontWeight: 800, fontSize: "1rem", lineHeight: "1.4" }}>
                Association of Medical and Traditional Medicine Practitioners
                <div style={{ color: "#d4af37", fontSize: "0.85rem", fontWeight: 700, marginTop: "2px" }}>
                  (AMTMP)
                </div>
              </div>
              <div style={{ marginTop: "6px", color: "#64748b", fontSize: "0.85rem", lineHeight: "1.5" }}>
                Official national membership management, accreditation registry, and practitioner credential verification system.
              </div>
            </div>

            {/* Column 2: Quick Links */}
            <div>
              <div style={{ color: "#ffffff", fontWeight: 700, fontSize: "0.95rem", marginBottom: "0.75rem" }}>
                Quick Links
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <Link to="/" onClick={handleHomeClick} style={{ color: "#94a3b8", textDecoration: "none" }}>Home</Link>
                <a href="#about" onClick={handleAboutClick} style={{ color: "#94a3b8", textDecoration: "none" }}>About AMTMP</a>
                <Link to="/search" style={{ color: "#94a3b8", textDecoration: "none" }}>Search Member</Link>
                <Link to="/register" style={{ color: "#94a3b8", textDecoration: "none" }}>Become a Member</Link>
                <Link to="/member/login" style={{ color: "#94a3b8", textDecoration: "none" }}>Member Login</Link>
              </div>
            </div>

            {/* Column 3: Legal & Support */}
            <div>
              <div style={{ color: "#ffffff", fontWeight: 700, fontSize: "0.95rem", marginBottom: "0.75rem" }}>
                Legal & Governance
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <Link to="/privacy" style={{ color: "#94a3b8", textDecoration: "none" }}>Privacy Policy</Link>
                <Link to="/terms" style={{ color: "#94a3b8", textDecoration: "none" }}>Terms of Service</Link>
                <a href="mailto:contact@amtmp.org" style={{ color: "#94a3b8", textDecoration: "none" }}>
                  Contact: contact@amtmp.org
                </a>
              </div>
            </div>
          </div>

          <div style={{ borderTop: "1px solid #1e293b", paddingTop: "1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", fontSize: "0.8rem", color: "#64748b" }}>
            <div>
              © {new Date().getFullYear()} Association of Medical and Traditional Medicine Practitioners (AMTMP). All rights reserved.
            </div>
            <div>
              Official Registry Portal
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
