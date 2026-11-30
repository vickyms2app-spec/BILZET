import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import Logo from "./Logo";

const POLICY_TABS = [
  { label: "About Us", path: "/about-us" },
  { label: "Contact Us", path: "/contact-us" },
  { label: "Privacy Policy", path: "/privacy-policy" },
  { label: "Terms & Conditions", path: "/terms-and-conditions" },
  { label: "Refund & Cancellation Policy", path: "/refund-policy" },
];

export default function LegalPageLayout({ title, lastUpdated = "November 2026", children }) {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F7] text-[var(--text-heading)] antialiased font-sans">
      {/* Top Bar */}
      <header className="h-16 bg-[var(--canvas)] border-b border-[#F7F8F7] px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text-heading)] transition cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>
          <Link to="/" className="flex items-center">
            <Logo theme="light" size="sm" />
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-2">
          {POLICY_TABS.map((tab) => {
            const active = location.pathname === tab.path;
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  active
                    ? "bg-[#171717] text-white"
                    : "bg-white text-[#737373] hover:bg-[var(--slate-600)] border border-[var(--border)]"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-6 sm:p-10 space-y-6">
          <div className="border-b border-[var(--border)] pb-5 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--slate-50)] text-[var(--brand-green-hover)] text-[11px] font-bold">
              <ShieldCheck size={13} />
              <span>BILZET Legal &amp; Compliance</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-heading)] tracking-tight">
              {title}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Last updated: {lastUpdated} &middot; Operated by Garden Greens Private Limited (BILZET ERP)
            </p>
          </div>

          <div className="space-y-5 text-sm text-[#737373] leading-relaxed">
            {children}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[var(--canvas)] border-t border-[#F7F8F7] px-4 sm:px-8 py-4">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span>&copy; {new Date().getFullYear()} Garden Greens Private Limited (BILZET). All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-4 font-medium">
            <Link to="/about-us" className="hover:bg-[var(--slate-600)] transition">
              About Us
            </Link>
            <Link to="/contact-us" className="hover:bg-[var(--slate-600)] transition">
              Contact Us
            </Link>
            <Link to="/privacy-policy" className="hover:bg-[var(--slate-600)] transition">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="hover:bg-[var(--slate-600)] transition">
              Terms &amp; Conditions
            </Link>
            <Link to="/refund-policy" className="hover:bg-[var(--slate-600)] transition">
              Refund &amp; Cancellation Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
