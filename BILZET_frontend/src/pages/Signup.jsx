import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../store/auth";
import { apiError } from "../api/http";
import { referralApi, roleInvitationApi } from "../api";
import { getWorkspaceRedirectPath } from "../utils/workspaceRouter";
import { ClerkGoogleButton } from "../components/auth/ClerkAuth";
import { hasClerk } from "../config/clerk";
import WaveBackground from "../components/auth/WaveBackground";
import {
  FileText,
  Boxes,
  Box,
  Users,
  ShieldCheck,
  Store,
  UserCheck,
  User,
  Building2,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  Check,
  AlertCircle,
  Globe,
  MapPin,
  ChevronDown,
  X,
  CheckCircle,
  Shield,
  Cloud,
  Sparkles,
  Landmark,
} from "lucide-react";

// Official BILZET Brand Header with High-Resolution Logo & Subtitle
function BrandHeader({ className = "", logoHeight = "h-10" }) {
  return (
    <div className={`flex flex-col items-start select-none ${className}`}>
      <img
        src="/assets/bilzet-logo-dark.png"
        alt="BILZET"
        className={`${logoHeight} w-auto object-contain shrink-0`}
        onError={(e) => {
          e.target.src = "/assets/bilzet-logo-transparent.png";
        }}
        loading="eager"
      />
      <span className="text-[9px] font-bold tracking-[0.22em] text-[#737373] mt-1.5 uppercase pl-0.5 font-macos">
        BUSINESS MADE SIMPLE
      </span>
    </div>
  );
}

import {
  getCountries,
  getStatesForCountry,
  isValidStateForCountry,
  getCountryPhoneCode,
  getDefaultStateForCountry,
} from "../utils/countryStateData";

// Native SVG Flag of India for cross-platform fidelity (prevents OS emoji fallback like "IN")
function IndiaFlag({ className = "w-5 h-3.5" }) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`${className} rounded-[2px] object-cover border border-[var(--border)] shrink-0 inline-block`}
      aria-hidden="true"
    >
      <rect width="24" height="5.33" fill="#111111" />
      <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <rect y="10.67" width="24" height="5.33" fill="#111111" />
      <circle cx="12" cy="8" r="2.1" fill="none" stroke="#111111" strokeWidth="0.5" />
      <circle cx="12" cy="8" r="0.45" fill="#111111" />
    </svg>
  );
}

const COUNTRY_CODES = [
  { code: "+91", label: "+91" },
  { code: "+1", label: "+1" },
  { code: "+44", label: "+44" },
  { code: "+971", label: "+971" },
  { code: "+65", label: "+65" },
  { code: "+61", label: "+61" },
  { code: "+966", label: "+966" },
];

export default function Signup() {
  const nav = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialRefCode = searchParams.get("ref") || "";
  const returnUrl = searchParams.get("returnUrl") || "";
  const queryEmail = searchParams.get("email") || "";

  const inviteToken = searchParams.get("invitation") || searchParams.get("token") || "";
  const [verifiedInvite, setVerifiedInvite] = useState(null);
  const [inviteVerifying, setInviteVerifying] = useState(Boolean(inviteToken));
  const [inviteError, setInviteError] = useState("");

  useEffect(() => {
    if (!inviteToken) return;
    let isCancelled = false;
    setInviteVerifying(true);
    setInviteError("");

    roleInvitationApi
      .verify(inviteToken)
      .then((res) => {
        if (isCancelled) return;
        if (res?.valid && res.invitation) {
          setVerifiedInvite(res.invitation);
          if (res.invitation.email) {
            setEmail(res.invitation.email);
          }
          if (res.invitation.name) {
            setName(res.invitation.name);
          }
        } else {
          setInviteError(res?.message || "This registration link is invalid, expired, or has reached its usage limit.");
        }
      })
      .catch((err) => {
        if (isCancelled) return;
        setInviteError(err?.response?.data?.message || err?.message || "Invalid or expired registration link.");
      })
      .finally(() => {
        if (!isCancelled) setInviteVerifying(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [inviteToken]);

  const isInvitedFlow = Boolean(
    returnUrl.includes("accept-invitation") ||
    returnUrl.includes("join-team") ||
    searchParams.get("role") ||
    searchParams.get("token")
  );

  // Auth store
  const user = useAuth((s) => s.user);
  const loading = useAuth((s) => s.loading);
  const register = useAuth((s) => s.register);
  const googleLogin = useAuth((s) => s.googleLogin);

  // Form State - Strict RBAC: No predefined role. Universal account creation.
  const [name, setName] = useState("");
  const [email, setEmail] = useState(queryEmail);
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [country, setCountry] = useState("India");
  const [state, setState] = useState("Tamil Nadu");
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Handle Country selection change - resets dependent State and syncs dial code
  const handleCountryChange = (newCountry) => {
    setCountry(newCountry);
    // Requirement 2: Whenever the selected country changes, immediately clear the previously selected state
    setState("");
    const dialCode = getCountryPhoneCode(newCountry);
    if (dialCode) {
      setCountryCode(dialCode);
    }
  };

  // Referral code from URL
  const [referralCode, setReferralCode] = useState(initialRefCode);
  const [referralValid, setReferralValid] = useState(false);

  // Status & UI
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalContent, setModalContent] = useState(null); // 'terms' | 'privacy' | null

  // Redirect if already authenticated — honour returnUrl if present and safe
  useEffect(() => {
    if (!loading && user) {
      const isAuthPath = (p) =>
        !p ||
        p.startsWith("/sign-in") ||
        p.startsWith("/sign-up") ||
        p === "/login" ||
        p === "/register";

      const safeReturnUrl = isAuthPath(returnUrl) ? null : returnUrl;
      const target = safeReturnUrl || getWorkspaceRedirectPath(user);

      if (target && !isAuthPath(target) && target !== location.pathname) {
        nav(target, { replace: true });
      }
    }
  }, [user, loading, nav, returnUrl, location.pathname]);

  // Validate referral code if present
  useEffect(() => {
    if (initialRefCode) {
      referralApi
        .validate(initialRefCode.trim().toUpperCase())
        .then(() => setReferralValid(true))
        .catch(() => setReferralValid(false));
    }
  }, [initialRefCode]);

  // Google Identity Services client (GIS fallback if Clerk is inactive)
  useEffect(() => {
    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!googleClientId || hasClerk) return;

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async (response) => {
            if (response?.credential) {
              setBusy(true);
              setError("");
              try {
                await googleLogin(response.credential);
                nav("/dashboard");
              } catch (err) {
                setError(apiError(err));
              } finally {
                setBusy(false);
              }
            }
          },
        });
      }
    };
    document.body.appendChild(script);

    return () => {
      try {
        document.body.removeChild(script);
      } catch (_) {}
    };
  }, [googleLogin, nav]);

  // Form Submission
  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setSuccess("");

    // Validations
    if (name.trim().length < 2) {
      return setError("Please enter your full name.");
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError("Please enter a valid email address.");
    }
    if (!phone.trim() || phone.replace(/\D/g, "").length < 7) {
      return setError("Please enter a valid mobile number.");
    }
    if (password.length < 6) {
      return setError("Password must be at least 6 characters long.");
    }
    if (!country || !country.trim()) {
      return setError("Please select your country.");
    }
    if (!state || !state.trim()) {
      return setError(`Please select a valid state or region for ${country}.`);
    }
    if (!isValidStateForCountry(country, state)) {
      return setError(`Selected state is not valid for ${country}. Please select a valid state.`);
    }
    if (!agreedToTerms) {
      return setError("Please agree to the Terms of Service and Privacy Policy to continue.");
    }

    setBusy(true);
    try {
      const fullPhone = `${countryCode} ${phone.trim()}`;

      const payload = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: fullPhone,
        password,
        country: country.trim(),
        state: state.trim(),
        referralCode: referralCode.trim().toUpperCase() || undefined,
        invitationToken: inviteToken ? inviteToken.trim() : undefined,
      };

      const regUser = await register(payload);
      setSuccess("Account created successfully! Redirecting\u2026");
      // If user came from an invitation link, send them back there; otherwise go to their workspace
      const isAuthPath = (p) =>
        !p ||
        p.startsWith("/sign-in") ||
        p.startsWith("/sign-up") ||
        p === "/login" ||
        p === "/register";
      const safeReturnUrl = isAuthPath(returnUrl) ? null : returnUrl;
      const targetPath = safeReturnUrl || getWorkspaceRedirectPath(regUser?.user || useAuth.getState().user);
      const destination = (!targetPath || isAuthPath(targetPath)) ? "/dashboard" : targetPath;
      setTimeout(() => nav(destination, { replace: true }), 400);
    } catch (err) {
      setError(apiError(err) || "Failed to create account. Please verify your details.");
    } finally {
      setBusy(false);
    }
  }



  return (
    <div
      className="min-h-screen w-full relative overflow-x-hidden font-sans antialiased text-[var(--text-heading)] bg-[var(--canvas)] flex flex-col lg:flex-row selection:bg-[#F7F8F7] selection:text-[#111111]"
    >
      {/* Dynamic Layered Organic Wave Gradient Background */}
      <WaveBackground />
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          LEFT MARKETING PANEL — ~60% Width Desktop
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="w-full lg:w-[59%] xl:w-[60%] relative z-10 flex flex-col justify-between p-6 sm:p-10 lg:pl-16 lg:pr-10 lg:py-10 shrink-0 min-h-screen">
        <div className="flex flex-col h-full justify-between max-w-xl">
          {/* Top Brand Logo & Compact Pill Badge */}
          <div className="mb-6 lg:mb-8">
            <BrandHeader logoHeight="h-10" />

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--canvas)] border border-[var(--border)] text-[12px] font-semibold tracking-tight mt-4 select-none">
              <span className="w-2 h-2 rounded-full bg-[var(--ink)] animate-pulse" />
              <span className="text-[var(--text-heading)]">Smart Billing</span>
              <span className="text-[var(--text-secondary)]">&middot; Inventory &middot; GST &middot; CA Connect</span>
            </div>
          </div>

          {/* Main Headline & Supporting Paragraph */}
          <div className="my-auto py-4">
            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.15] text-[var(--text-heading)] mb-4 font-heading">
              Manage Billing,<br />
              Inventory and GST<br />
              <span className="text-[var(--text-heading)] underline text-[var(--brand-green)] decoration-4 underline-offset-4">
                in One Place.
              </span>
            </h1>

            <p className="text-[14.5px] sm:text-[15.5px] text-[var(--text-secondary)] leading-relaxed font-normal mb-8 max-w-md">
              Join thousands of smart businesses running compliant invoicing, stock tracking, and automated GST reporting with BILZET.
            </p>

            {/* Four Feature Bento Rows */}
            <div className="space-y-3.5">
              {/* Feature 1: GST Ready Invoicing */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--border)] transition-all">
                <div className="w-10 h-10 rounded-[var(--radius-panel)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0">
                  <FileText size={18} strokeWidth={2} />
                </div>
                <div className="pt-0.5">
                  <h2 className="text-[14px] font-bold text-[var(--text-heading)] tracking-tight leading-snug">
                    GST Ready Invoicing
                  </h2>
                  <p className="text-[12.5px] text-[var(--text-secondary)] leading-normal mt-0.5">
                    Create, print and share GST-compliant invoices in under 5 seconds.
                  </p>
                </div>
              </div>

              {/* Feature 2: Inventory Management */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--border)] transition-all">
                <div className="w-10 h-10 rounded-[var(--radius-panel)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0">
                  <Box size={18} strokeWidth={2} />
                </div>
                <div className="pt-0.5">
                  <h2 className="text-[14px] font-bold text-[var(--text-heading)] tracking-tight leading-snug">
                    Real-time Inventory
                  </h2>
                  <p className="text-[12.5px] text-[var(--text-secondary)] leading-normal mt-0.5">
                    Barcode scanning, low-stock alerts, and multi-warehouse stock sync.
                  </p>
                </div>
              </div>

              {/* Feature 3: CA Connect */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--border)] transition-all">
                <div className="w-10 h-10 rounded-[var(--radius-panel)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0">
                  <Users size={18} strokeWidth={2} />
                </div>
                <div className="pt-0.5">
                  <h2 className="text-[14px] font-bold text-[var(--text-heading)] tracking-tight leading-snug">
                    CA Audit Workspace
                  </h2>
                  <p className="text-[12.5px] text-[var(--text-secondary)] leading-normal mt-0.5">
                    One-click GSTR-1, GSTR-3B audit review and error resolution with your CA.
                  </p>
                </div>
              </div>

              {/* Feature 4: Bank-Grade Security */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--border)] transition-all">
                <div className="w-10 h-10 rounded-[var(--radius-panel)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0">
                  <ShieldCheck size={18} strokeWidth={2} />
                </div>
                <div className="pt-0.5">
                  <h2 className="text-[14px] font-bold text-[var(--text-heading)] tracking-tight leading-snug">
                    Bank-Grade Cloud ERP
                  </h2>
                  <p className="text-[12.5px] text-[var(--text-secondary)] leading-normal mt-0.5">
                    End-to-end encrypted ledger data with automated daily backups.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Left Panel Footer */}
          <div className="pt-5 border-t border-[#F7F8F7] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
            <span>&copy; {new Date().getFullYear()} BILZET. All rights reserved.</span>
            <div className="flex items-center gap-3 text-[11.5px] font-medium text-[var(--text-heading)]">
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-[var(--brand-green-hover)]" strokeWidth={2} />
                GST Ready
              </span>
              <span className="text-[#E7EAE8]">|</span>
              <span className="flex items-center gap-1.5">
                <Landmark size={14} className="text-[var(--brand-green-hover)]" strokeWidth={2} />
                256-bit Security
              </span>
              <span className="text-[#E7EAE8]">|</span>
              <span className="flex items-center gap-1.5">
                <Cloud size={14} className="text-[var(--brand-green-hover)]" strokeWidth={2} />
                Real-time Sync
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          RIGHT SIGNUP PANEL — ~41% Width Desktop
          Premium Card: Black Border & Concentric Circular Rings
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="w-full lg:w-[41%] xl:w-[40%] relative z-10 flex flex-col justify-center items-center lg:items-end p-4 sm:p-6 lg:pr-14 lg:py-8 min-h-screen">
        <div
          className="w-full max-w-[calc(100%-16px)] sm:max-w-[495px] rounded-[var(--radius-panel)] sm:rounded-[var(--radius-panel)] animate-card-enter relative overflow-hidden bg-white"
          style={{
            border: "2.5px solid var(--slate-600)",
            boxShadow: "0 18px 45px rgba(10,10,10,0.08)",
            padding: "clamp(24px, 4vw, 36px)",
          }}
        >
          {/* â”€â”€ 1. Top-Right Concentric Rings (4 rings) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <div
            className="absolute top-0 right-0 w-[190px] h-[190px] sm:w-[230px] sm:h-[230px] pointer-events-none select-none z-0 overflow-hidden"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Ring 1 (outermost): Thin charcoal outline */}
              <circle cx="200" cy="0" r="170" stroke="var(--slate-600)" strokeWidth="1.8" strokeOpacity="0.25" />
              {/* Ring 2: Intermediate light-grey outline */}
              <circle cx="200" cy="0" r="126" stroke="#F7F8F7" strokeWidth="1.6" strokeOpacity="0.85" />
              {/* Ring 3: Mint-green accent outline */}
              <circle cx="200" cy="0" r="82" stroke="var(--slate-600)" strokeWidth="2" strokeOpacity="0.95" />
              {/* Ring 4 (innermost): Thin charcoal outline with soft pale-mint circular fill */}
              <circle cx="200" cy="0" r="42" stroke="var(--slate-600)" strokeWidth="1.8" fill="var(--slate-50)" fillOpacity="0.85" />
            </svg>
          </div>

          {/* â”€â”€ 2. Bottom-Left Concentric Rings (4 rings) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <div
            className="absolute bottom-0 left-0 w-[180px] h-[180px] sm:w-[220px] sm:h-[220px] pointer-events-none select-none z-0 overflow-hidden"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <radialGradient id="blSignupMintGradient" cx="20%" cy="80%" r="70%">
                  <stop offset="0%" stopColor="var(--slate-600)" stopOpacity="0.45" />
                  <stop offset="65%" stopColor="var(--slate-50)" stopOpacity="0.75" />
                  <stop offset="100%" stopColor="var(--slate-50)" stopOpacity="0.25" />
                </radialGradient>
              </defs>
              {/* Ring 1 (outermost): Light-grey outline */}
              <circle cx="0" cy="200" r="165" stroke="#F7F8F7" strokeWidth="1.6" strokeOpacity="0.8" />
              {/* Ring 2: Thin charcoal outline */}
              <circle cx="0" cy="200" r="122" stroke="var(--slate-600)" strokeWidth="1.8" strokeOpacity="0.25" />
              {/* Ring 3: Mint-green accent outline */}
              <circle cx="0" cy="200" r="80" stroke="var(--slate-600)" strokeWidth="2" strokeOpacity="0.95" />
              {/* Ring 4 (innermost): Black outline with subtle mint-green circular gradient */}
              <circle cx="0" cy="200" r="40" stroke="var(--slate-600)" strokeWidth="1.8" fill="url(#blSignupMintGradient)" />
            </svg>
          </div>

          {/* â”€â”€ 3. Content Area Protected by relative z-10 â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <div className="relative z-10">
            {/* Top Header: Logo on Left, Login Link on Top-Right */}
            <div className="flex items-center justify-between mb-4">
              <BrandHeader logoHeight="h-7.5" />
              <div className="text-right">
                <span className="text-[12px] text-[var(--text-secondary)]">
                  Already registered?{" "}
                </span>
                <Link
                  to="/sign-in"
                  className="text-[12px] font-bold text-[#111111] hover:underline transition-colors"
                >
                  Log in
                </Link>
              </div>
            </div>

            {/* Heading and Supporting Text */}
            <div className="mb-4">
              <h1
                className="font-bold text-[var(--text-heading)] leading-[1.15] mb-2 font-sans"
                style={{ fontSize: "clamp(22px, 3.8vw, 30px)" }}
              >
                Create your account
              </h1>
              {/* Mint-Green Gradient Underline */}
              <div
                className="w-[140px] h-[5px] rounded-full mb-3 bg-[var(--slate-50)]"
              />
              <p className="text-[13.5px] text-[var(--text-secondary)] leading-normal font-normal">
                Get started with BILZET and manage your business smarter.
              </p>
            </div>

            {/* Referral Badge if Active */}
            {referralCode && (
              <div className="mb-4 px-3.5 py-2 rounded-full bg-[var(--slate-50)] border border-[var(--ink)]/30 text-[var(--brand-green-hover)] text-xs font-semibold flex items-center justify-between">
                <span>
                  Referral code applied: <strong>{referralCode}</strong>
                </span>
                <span className="text-[var(--text-heading)] text-[10px] font-bold uppercase">
                  10% Discount
                </span>
              </div>
            )}

            {/* Error / Success Alerts */}
            {error && (
              <div
                role="alert"
                className="mb-4 p-3.5 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[#111111]/30 text-[var(--text-heading)] text-xs sm:text-[13px] flex items-start gap-2.5 animate-fadeIn"
              >
                <AlertCircle size={15} className="shrink-0 text-[var(--text-heading)] mt-0.5" />
                <div className="flex-1 font-semibold">
                  <div>{error}</div>
                  {(String(error).toLowerCase().includes("already exists") || String(error).toLowerCase().includes("sign in instead")) && (
                    <div className="mt-2">
                      <Link
                        to={`/sign-in?email=${encodeURIComponent(email)}`}
                        className="inline-flex items-center gap-1 font-bold text-[#111111] hover:underline text-xs"
                      >
                        Click here to sign in with this email &rarr;
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            )}

            {success && (
              <div
                role="alert"
                className="mb-4 p-3.5 rounded-[var(--radius-control)] bg-[var(--slate-50)] border border-[var(--ink)]/30 text-[var(--brand-green-hover)] text-xs sm:text-[13px] flex items-start gap-2.5 animate-fadeIn"
              >
                <Check size={15} className="shrink-0 text-[var(--brand-green-hover)] mt-0.5" />
                <div className="flex-1 font-semibold">{success}</div>
              </div>
            )}

            {/* Registration Form */}
            <form onSubmit={handleSubmit} noValidate className="space-y-3">
              {/* Verified Team Invitation Notice (if arrived with invitation link) */}
              {verifiedInvite && (
                <div className="p-3 rounded-[var(--radius-panel)] bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-heading)] flex items-start gap-2.5">
                  <ShieldCheck size={18} className="text-[var(--text-heading)] shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-[12.5px] font-bold text-[var(--text-heading)]">
                      Joining {verifiedInvite.business?.name || "Business Store"}
                    </p>
                    <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
                      Role assigned by business owner: <strong className="text-[var(--text-heading)]">{verifiedInvite.role}</strong>
                    </p>
                  </div>
                </div>
              )}

              {/* â”€â”€â”€ Field 1: Full Name â”€â”€â”€ */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[var(--text-secondary)]">
                  <User size={16} strokeWidth={1.8} />
                </div>
                <input
                  id="signup-full-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full h-[50px] pl-11 pr-4 rounded-[var(--radius-control)] border border-[#F7F8F7] bg-[#F7F8F7] text-[13.5px] text-[var(--text-heading)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/30 transition-all font-sans"
                />
              </div>

              {/* â”€â”€â”€ Field 2: Email Address â”€â”€â”€ */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[var(--text-secondary)]">
                  <Mail size={16} strokeWidth={1.8} />
                </div>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full h-[50px] pl-11 pr-4 rounded-[var(--radius-control)] border border-[#F7F8F7] bg-[#F7F8F7] text-[13.5px] text-[var(--text-heading)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/30 transition-all font-sans"
                />
              </div>

              {/* â”€â”€â”€ Field 3: Combined Mobile Number with Country Code â”€â”€â”€ */}
              <div className="flex h-[50px] rounded-[var(--radius-control)] border border-[#F7F8F7] bg-[#F7F8F7] overflow-hidden focus-within:border-[var(--ink)] focus-within:ring-2 focus-within:border-[var(--slate-600)]/30 transition-all">
                <div className="relative flex items-center pl-3.5 pr-2.5 shrink-0 border-r border-[#F7F8F7] text-[var(--text-secondary)] gap-2">
                  <Phone size={15} strokeWidth={1.8} />
                  <IndiaFlag />
                  <select
                    id="signup-country-code"
                    aria-label="Country Code"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="bg-transparent text-[13px] font-semibold text-[var(--text-heading)] focus:outline-none cursor-pointer pr-3.5 appearance-none"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={12} className="text-[var(--text-secondary)] pointer-events-none absolute right-1" />
                </div>
                <input
                  id="signup-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile Number"
                  className="w-full h-full px-3 text-[13.5px] text-[var(--text-heading)] placeholder:text-[var(--text-muted)] focus:outline-none bg-transparent font-sans"
                />
              </div>

              {/* â”€â”€â”€ Field 4: Password with Show/Hide Control â”€â”€â”€ */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[var(--text-secondary)]">
                  <Lock size={16} strokeWidth={1.8} />
                </div>
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full h-[50px] pl-11 pr-12 rounded-[var(--radius-control)] border border-[#F7F8F7] bg-[#F7F8F7] text-[13.5px] text-[var(--text-heading)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/30 transition-all font-sans"
                />
                <button
                  type="button"
                  id="toggle-password-visibility"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors focus:outline-none cursor-pointer"
                >
                  {showPassword ? <Eye size={17} /> : <EyeOff size={17} />}
                </button>
              </div>

              {/* â”€â”€â”€ Field 5: Country and State Dropdowns Side by Side â”€â”€â”€ */}
              <div className="grid grid-cols-2 gap-2.5">
                {/* Country */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-secondary)]">
                    <Globe size={15} strokeWidth={1.8} />
                  </div>
                  <select
                    id="signup-country"
                    value={country}
                    onChange={(e) => handleCountryChange(e.target.value)}
                    className="w-full h-[50px] pl-9 pr-7 rounded-[var(--radius-control)] border border-[#F7F8F7] bg-[#F7F8F7] text-[13px] font-semibold text-[var(--text-heading)] focus:outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/30 transition-all appearance-none cursor-pointer"
                  >
                    {getCountries().map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.label || c.name}
                      </option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[var(--text-secondary)]">
                    <ChevronDown size={13} />
                  </div>
                </div>

                {/* State */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-secondary)]">
                    <MapPin size={15} strokeWidth={1.8} />
                  </div>
                  <select
                    id="signup-state"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full h-[50px] pl-9 pr-7 rounded-[var(--radius-control)] border border-[#F7F8F7] bg-[#F7F8F7] text-[13px] font-semibold text-[var(--text-heading)] focus:outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/30 transition-all appearance-none cursor-pointer"
                  >
                    <option value="" disabled>
                      {getStatesForCountry(country).length > 0 ? "Select State / Region" : "No regions available"}
                    </option>
                    {getStatesForCountry(country).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[var(--text-secondary)]">
                    <ChevronDown size={13} />
                  </div>
                </div>
              </div>

              {/* â”€â”€â”€ Terms & Privacy Consent Checkbox â”€â”€â”€ */}
              <div className="pt-0.5">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    id="signup-consent-checkbox"
                    type="checkbox"
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className="w-4 h-4 rounded border-[#F7F8F7] text-[#111111] accent-[#111111] cursor-pointer"
                  />
                  <span className="text-[12px] text-[var(--text-secondary)] leading-tight">
                    I agree to the{" "}
                    <button
                      type="button"
                      onClick={() => setModalContent("terms")}
                      className="text-[var(--text-heading)] font-bold underline hover:text-[#111111] focus:outline-none"
                    >
                      Terms of Service
                    </button>{" "}
                    and{" "}
                    <button
                      type="button"
                      onClick={() => setModalContent("privacy")}
                      className="text-[var(--text-heading)] font-bold underline hover:text-[#111111] focus:outline-none"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </label>
              </div>

              {/* â”€â”€â”€ Primary CTA Button â”€â”€â”€ */}
              <button
                type="submit"
                id="signup-submit-btn"
                disabled={busy}
                className="w-full h-[54px] rounded-full font-bold text-[15px] text-[var(--brand-green-text)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-2"
              >
                {busy ? (
                  <>
                    <Loader2 size={17} className="animate-spin text-[var(--text-heading)]" />
                    <span>Creating your account...</span>
                  </>
                ) : (
                  <>
                    <span>Create my account</span>
                    <ArrowRight size={16} strokeWidth={2.4} className="text-[var(--text-heading)]" />
                  </>
                )}
              </button>

              {/* â”€â”€â”€ Divider: "or continue with" â”€â”€â”€ */}
              <div className="relative flex items-center justify-center my-2.5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#F7F8F7]" />
                </div>
                <span className="relative px-3 bg-white text-[11px] text-[var(--text-muted)] font-semibold uppercase tracking-wider">
                  or continue with
                </span>
              </div>

              {/* â”€â”€â”€ Google OAuth Button â”€â”€â”€ */}
              {hasClerk ? (
                <ClerkGoogleButton
                  mode="register"
                  onError={setError}
                  setBusy={setBusy}
                  busy={busy}
                  className="w-full h-[50px] rounded-full border border-[#F7F8F7] bg-white hover:bg-[var(--surface)] text-[var(--text-heading)] text-[13.5px] font-semibold transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                />
              ) : (
                <button
                  type="button"
                  id="signup-google-btn"
                  disabled={busy}
                  onClick={() => {
                    if (window.google?.accounts?.id) {
                      window.google.accounts.id.prompt();
                    } else {
                      setError("Google Sign-In is initializing. Please wait a moment or sign up with your email.");
                    }
                  }}
                  className="w-full h-[50px] rounded-full border border-[#F7F8F7] bg-white hover:bg-[var(--surface)] text-[var(--text-heading)] text-[13.5px] font-semibold transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#111111"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3h3.88c2.27-2.09 3.665-5.17 3.665-9.09z"
                    />
                    <path
                      fill="#111111"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.09C3.29 21.43 7.37 24 12 24z"
                    />
                    <path
                      fill="#E7EAE8"
                      d="M5.28 14.32c-.25-.72-.38-1.49-.38-2.32s.13-1.6.38-2.32V6.59H1.26C.46 8.19 0 9.99 0 12s.46 3.81 1.26 5.41l4.02-3.09z"
                    />
                    <path
                      fill="#111111"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.29 2.57 1.26 6.59l4.02 3.09c.95-2.83 3.6-4.93 6.72-4.93z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>
              )}
            </form>
          </div>
        </div>
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MODAL: Terms of Service & Privacy Policy Overlay
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {modalContent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/60 backdrop-blur-xs animate-fadeIn font-sans"
          onClick={() => setModalContent(null)}
        >
          <div
            className="bg-[var(--surface)] rounded-[var(--radius-panel)] max-w-lg w-full p-6 sm:p-7 border border-[var(--border)] overflow-hidden max-h-[85vh] flex flex-col font-sans"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-[var(--border)]">
              <h3 className="text-base font-bold text-[var(--text-heading)] font-heading">
                {modalContent === "terms" ? "Terms of Service" : "Privacy Policy"}
              </h3>
              <button
                type="button"
                onClick={() => setModalContent(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--slate-600)] hover:bg-[var(--canvas)] transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="py-4 overflow-y-auto text-xs text-[var(--text-secondary)] space-y-3 leading-relaxed">
              {modalContent === "terms" ? (
                <>
                  <p>
                    <strong className="text-[var(--text-heading)]">1. Terms of Service:</strong> By signing up for BILZET, you agree to comply with our platform policies for business billing, inventory control, and GST filing.
                  </p>
                  <p>
                    <strong className="text-[var(--text-heading)]">2. Account Roles:</strong> Business Owners hold complete store administration rights. Staff roles operate under store administrator supervision. Chartered Accountants access synchronized client tax workpapers.
                  </p>
                  <p>
                    <strong className="text-[var(--text-heading)]">3. Data Integrity:</strong> Invoices generated are preserved with complete audit histories to ensure tax and regulatory compliance.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong className="text-[var(--text-heading)]">1. Data Confidentiality:</strong> Your financial records, customer details, and invoice databases are strictly private and encrypted.
                  </p>
                  <p>
                    <strong className="text-[var(--text-heading)]">2. Access Control:</strong> Only authorized members or tax consultants invited by the business owner may view store books.
                  </p>
                  <p>
                    <strong className="text-[var(--text-heading)]">3. Compliance:</strong> We never share or monetize your private accounting data.
                  </p>
                </>
              )}
            </div>

            <div className="pt-3.5 border-t border-[var(--border)] flex justify-end">
              <button
                type="button"
                onClick={() => setModalContent(null)}
                className="px-5 py-2.5 rounded-[var(--radius-control)] bg-[var(--ink)] hover:bg-[#111111] text-white text-xs font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
