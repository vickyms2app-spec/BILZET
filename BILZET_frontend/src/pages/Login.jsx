import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../store/auth";
import { apiError } from "../api/http";
import { getWorkspaceRedirectPath } from "../utils/workspaceRouter";
import { ClerkGoogleButton } from "../components/auth/ClerkAuth";
import { hasClerk } from "../config/clerk";
import WaveBackground from "../components/auth/WaveBackground";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  Check,
  ShieldCheck,
  Users,
  BarChart3,
} from "lucide-react";

// BILZET Brand Header
function BrandHeader({ className = "", logoHeight = "h-10" }) {
  return (
    <div className={`flex flex-col items-start select-none ${className}`}>
      <img
        src="/assets/bilzet-logo-dark.png"
        alt="BILZET"
        className={`${logoHeight} w-auto object-contain shrink-0`}
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = "/assets/bilzet-logo-transparent.png";
        }}
        loading="eager"
      />

      <span className="text-[9px] font-bold tracking-[0.24em] text-[var(--text-secondary)] mt-1.5 uppercase pl-0.5 font-sans">
        BUSINESS MADE SIMPLE
      </span>
    </div>
  );
}

export default function Login({ initialMode = "login" }) {
  const location = useLocation();
  const nav = useNavigate();

  const searchParams = new URLSearchParams(location.search);
  const returnUrl = searchParams.get("returnUrl") || "";
  const queryEmail = searchParams.get("email") || "";

  // Redirect sign-up URLs to the correct page
  useEffect(() => {
    if (
      location.pathname.startsWith("/sign-up") ||
      location.pathname === "/register"
    ) {
      nav("/sign-up" + (location.search || ""), {
        replace: true,
      });
    }
  }, [location.pathname, location.search, nav]);

  // Zustand authentication store
  const user = useAuth((state) => state.user);
  const loading = useAuth((state) => state.loading);
  const login = useAuth((state) => state.login);
  const googleLogin = useAuth((state) => state.googleLogin);

  // Form fields
  const [email, setEmail] = useState(queryEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // UI state
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Validate authentication paths
  const isAuthPath = (path) => {
    return (
      !path ||
      path.startsWith("/sign-in") ||
      path.startsWith("/sign-up") ||
      path === "/login" ||
      path === "/register"
    );
  };

  // Redirect authenticated users
  useEffect(() => {
    console.log("[AuthDebug][Login] effect", {
      loading,
      hasUser: Boolean(user),
      userRole: user?.role || null,
      path: location.pathname,
      returnUrl,
    });
    if (!loading && user) {
      const safeReturnUrl = isAuthPath(returnUrl)
        ? null
        : returnUrl;

      const targetPath =
        safeReturnUrl || getWorkspaceRedirectPath(user);

      if (
        targetPath &&
        !isAuthPath(targetPath) &&
        targetPath !== location.pathname
      ) {
        nav(targetPath, { replace: true });
      }
    }
  }, [user, loading, nav, returnUrl, location.pathname]);

  // Google Identity Services fallback when Clerk is disabled
  useEffect(() => {
    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!googleClientId || hasClerk) {
      return;
    }

    const script = document.createElement("script");

    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;

    script.onload = () => {
      if (!window.google?.accounts?.id) {
        return;
      }

      window.google.accounts.id.initialize({
        client_id: googleClientId,

        callback: async (response) => {
          if (!response?.credential) {
            setError("Google authentication failed. Please try again.");
            return;
          }

          setBusy(true);
          setError("");
          setSuccess("");

          try {
            await googleLogin(response.credential);

            const currentUser = useAuth.getState().user;

            const safeReturnUrl = isAuthPath(returnUrl)
              ? null
              : returnUrl;

            const targetPath =
              safeReturnUrl ||
              getWorkspaceRedirectPath(currentUser);

            const destination =
              !targetPath || isAuthPath(targetPath)
                ? "/dashboard"
                : targetPath;

            nav(destination, { replace: true });
          } catch (err) {
            setError(
              apiError(err) ||
                "Google sign-in failed. Please try again."
            );
          } finally {
            setBusy(false);
          }
        },
      });
    };

    script.onerror = () => {
      setError("Unable to load Google Sign-In. Please try again.");
    };

    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [googleLogin, nav, returnUrl, hasClerk]);

  // Email and password sign-in
  async function handleSubmit(e) {
    e.preventDefault();

    if (busy) {
      return;
    }

    setError("");
    setSuccess("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      setError("Please enter your registered email address.");
      return;
    }

    if (!password) {
      setError("Please enter your account password.");
      return;
    }

    setBusy(true);

    try {
      const loggedUser = await login({
        email: normalizedEmail,
        password,
      });

      setSuccess(
        "Authentication successful! Loading your workspace..."
      );

      const currentUser =
        loggedUser?.user || useAuth.getState().user;

      const safeReturnUrl = isAuthPath(returnUrl)
        ? null
        : returnUrl;

      const targetPath =
        safeReturnUrl || getWorkspaceRedirectPath(currentUser);

      const destination =
        !targetPath || isAuthPath(targetPath)
          ? "/dashboard"
          : targetPath;

      nav(destination, { replace: true });
    } catch (err) {
      setError(
        apiError(err) ||
          "Invalid email or password. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden font-sans antialiased text-[var(--text-heading)] bg-[var(--canvas)] flex flex-col lg:flex-row selection:bg-[#F7F8F7] selection:text-[#111111]">
      <WaveBackground />

      {/* LEFT SECTION */}
      <div className="w-full lg:w-[55%] xl:w-[56%] relative z-10 flex flex-col justify-between p-6 sm:p-10 lg:pl-16 xl:pl-20 lg:pr-8 py-8 lg:py-12 shrink-0 min-h-auto lg:min-h-screen">
        <div className="flex flex-col h-full justify-between max-w-xl">
          {/* Logo */}
          <div className="mb-8 lg:mb-12">
            <BrandHeader logoHeight="h-10 sm:h-11" />
          </div>

          {/* Headline */}
          <div className="my-auto py-4">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[54px] xl:text-[58px] font-semibold text-[var(--text-heading)] tracking-tight leading-[1.12] mb-5">
              One Platform for
              <br />
              <span className="text-[var(--slate-600)]">
                Your Business Finance.
              </span>
            </h1>

            <p className="text-[15px] sm:text-[16px] text-[var(--text-secondary)] leading-relaxed font-normal mb-8 max-w-lg">
              Billing, Inventory, GST Compliance, CA Collaboration,
              and Business Analytics — All in One.
            </p>

            {/* Feature badges */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-[var(--radius-control)] bg-white/90 backdrop-blur-xs border border-[var(--border)] hover:border-[#E7EAE8]/80 transition-all cursor-default select-none">
                <div className="w-6 h-6 rounded-full bg-[#F7F8F7] text-[#111111] border border-[#F7F8F7]/60 flex items-center justify-center shrink-0">
                  <ShieldCheck size={13} strokeWidth={2.2} />
                </div>
                <span className="text-xs font-semibold text-[var(--text-heading)]">
                  GST Compliant
                </span>
              </div>

              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-[var(--radius-control)] bg-white/90 backdrop-blur-xs border border-[var(--border)] hover:border-[#E7EAE8]/80 transition-all cursor-default select-none">
                <div className="w-6 h-6 rounded-full bg-[#F7F8F7] text-[#111111] border border-[#F7F8F7]/60 flex items-center justify-center shrink-0">
                  <Users size={13} strokeWidth={2.2} />
                </div>
                <span className="text-xs font-semibold text-[var(--text-heading)]">
                  CA Connect
                </span>
              </div>

              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-[var(--radius-control)] bg-white/90 backdrop-blur-xs border border-[var(--border)] hover:border-[#E7EAE8]/80 transition-all cursor-default select-none">
                <div className="w-6 h-6 rounded-full bg-[#F7F8F7] text-[#111111] border border-[#F7F8F7]/60 flex items-center justify-center shrink-0">
                  <BarChart3 size={13} strokeWidth={2.2} />
                </div>
                <span className="text-xs font-semibold text-[var(--text-heading)]">
                  Business Analytics
                </span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-8 border-t border-[#F7F8F7]/60 hidden lg:flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span>
              &copy; {new Date().getFullYear()} BILZET. All rights reserved.
            </span>

            <div className="flex flex-wrap items-center gap-3 font-medium">
              <Link
                to="/about-us"
                className="hover:bg-[var(--slate-600)] transition"
              >
                About Us
              </Link>

              <Link
                to="/contact-us"
                className="hover:bg-[var(--slate-600)] transition"
              >
                Contact Us
              </Link>

              <Link
                to="/privacy-policy"
                className="hover:bg-[var(--slate-600)] transition"
              >
                Privacy Policy
              </Link>

              <Link
                to="/terms-and-conditions"
                className="hover:bg-[var(--slate-600)] transition"
              >
                Terms &amp; Conditions
              </Link>

              <Link
                to="/refund-policy"
                className="hover:bg-[var(--slate-600)] transition"
              >
                Refund &amp; Cancellation Policy
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="w-full lg:w-[45%] xl:w-[44%] relative z-10 flex flex-col justify-center items-center lg:items-end p-4 sm:p-8 lg:pr-16 xl:pr-20 py-8 lg:py-12 min-h-auto lg:min-h-screen">
        <div
          className="w-full max-w-[calc(100%-16px)] sm:max-w-[495px] rounded-[var(--radius-panel)] sm:rounded-[var(--radius-panel)] animate-card-enter relative overflow-hidden bg-white"
          style={{
            border: "2.5px solid var(--slate-600)",
            boxShadow: "0 18px 45px rgba(10,10,10,0.08)",
            padding: "clamp(24px, 5vw, 40px)",
          }}
        >
          {/* Top-right decorative rings */}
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
              <circle
                cx="200"
                cy="0"
                r="170"
                stroke="var(--slate-600)"
                strokeWidth="1.8"
                strokeOpacity="0.25"
              />

              <circle
                cx="200"
                cy="0"
                r="126"
                stroke="#F7F8F7"
                strokeWidth="1.6"
                strokeOpacity="0.85"
              />

              <circle
                cx="200"
                cy="0"
                r="82"
                stroke="var(--slate-600)"
                strokeWidth="2"
                strokeOpacity="0.95"
              />

              <circle
                cx="200"
                cy="0"
                r="42"
                stroke="var(--slate-600)"
                strokeWidth="1.8"
                fill="var(--slate-50)"
                fillOpacity="0.85"
              />
            </svg>
          </div>

          {/* Bottom-left decorative rings */}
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
                <radialGradient
                  id="blMintGradient"
                  cx="20%"
                  cy="80%"
                  r="70%"
                >
                  <stop
                    offset="0%"
                    stopColor="var(--slate-600)"
                    stopOpacity="0.45"
                  />
                  <stop
                    offset="65%"
                    stopColor="var(--slate-50)"
                    stopOpacity="0.75"
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--slate-50)"
                    stopOpacity="0.25"
                  />
                </radialGradient>
              </defs>

              <circle
                cx="0"
                cy="200"
                r="165"
                stroke="#F7F8F7"
                strokeWidth="1.6"
                strokeOpacity="0.8"
              />

              <circle
                cx="0"
                cy="200"
                r="122"
                stroke="var(--slate-600)"
                strokeWidth="1.8"
                strokeOpacity="0.25"
              />

              <circle
                cx="0"
                cy="200"
                r="80"
                stroke="var(--slate-600)"
                strokeWidth="2"
                strokeOpacity="0.95"
              />

              <circle
                cx="0"
                cy="200"
                r="40"
                stroke="var(--slate-600)"
                strokeWidth="1.8"
                fill="url(#blMintGradient)"
              />
            </svg>
          </div>

          {/* Login content */}
          <div className="relative z-10">
            {/* Heading */}
            <div className="mb-6">
              <h2
                className="font-bold text-[var(--text-heading)] leading-[1.15] mb-2 font-sans"
                style={{
                  fontSize: "clamp(24px, 4.2vw, 34px)",
                }}
              >
                Welcome Back to BILZET
              </h2>

              <div className="w-[150px] h-[5px] rounded-full mb-3 bg-[var(--slate-50)]" />

              <p className="text-[15px] text-[var(--text-secondary)] leading-normal font-normal">
                Sign in to manage your business.
              </p>
            </div>

            {/* Error alert */}
            {error && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[#111111]/30 text-[var(--text-heading)] text-xs sm:text-[13px] flex items-start gap-2.5 animate-fadeIn"
              >
                <AlertCircle
                  size={16}
                  className="shrink-0 text-[var(--text-heading)] mt-0.5"
                />

                <div className="flex-1 font-semibold">{error}</div>
              </div>
            )}

            {/* Success alert */}
            {success && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-[var(--radius-control)] bg-[var(--slate-50)] border border-[var(--ink)]/50 text-[var(--brand-green-hover)] text-xs sm:text-[13px] flex items-start gap-2.5 animate-fadeIn"
              >
                <Check
                  size={16}
                  className="shrink-0 text-[var(--brand-green-hover)] mt-0.5"
                />

                <div className="flex-1 font-semibold">{success}</div>
              </div>
            )}

            {/* Login form */}
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Email */}
              <div>
                <label
                  htmlFor="signin-email"
                  className="block text-[13px] font-semibold text-[var(--text-heading)] mb-1.5"
                >
                  Email Address
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[var(--text-secondary)]">
                    <Mail size={17} strokeWidth={1.8} />
                  </div>

                  <input
                    id="signin-email"
                    type="email"
                    autoComplete="username"
                    required
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full h-[54px] pl-11 pr-4 rounded-[var(--radius-control)] border border-[#F7F8F7] bg-[#F7F8F7] text-[14px] text-[var(--text-heading)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/30 transition-all font-sans"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="signin-password"
                  className="block text-[13px] font-semibold text-[var(--text-heading)] mb-1.5"
                >
                  Password
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[var(--text-secondary)]">
                    <Lock size={16} strokeWidth={1.8} />
                  </div>

                  <input
                    id="signin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full h-[54px] pl-11 pr-12 rounded-[var(--radius-control)] border border-[#F7F8F7] bg-[#F7F8F7] text-[14px] text-[var(--text-heading)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/30 transition-all font-sans"
                  />

                  <button
                    type="button"
                    id="toggle-password-visibility"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-[var(--text-secondary)] hover:bg-[var(--slate-600)] transition-colors focus:outline-none cursor-pointer"
                  >
                    {showPassword ? (
                      <Eye size={17} />
                    ) : (
                      <EyeOff size={17} />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember me and forgot password */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    id="signin-remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-[#F7F8F7] text-[#111111] accent-[#111111] cursor-pointer"
                  />

                  <span className="text-[13px] text-[var(--text-secondary)] font-medium">
                    Remember me
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setError(
                      "Please contact your Store Administrator or support@bilzet.app to reset your credentials."
                    )
                  }
                  className="text-[13px] font-semibold text-[#111111] hover:text-[#111111] hover:underline focus:outline-none cursor-pointer transition-colors"
                >
                  Forgot password?
                </button>
              </div>

              {/* Sign-in button */}
              <button
                type="submit"
                id="signin-submit-btn"
                disabled={busy}
                className="w-full h-[56px] rounded-full font-semibold text-[15px] text-[var(--brand-green-text)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:-translate-y-0.5 hover: active:translate-y-0 active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-3"
              >
                {busy ? (
                  <>
                    <Loader2
                      size={18}
                      className="animate-spin text-[var(--text-heading)]"
                    />
                    <span>Signing in…</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight
                      size={17}
                      strokeWidth={2.4}
                      className="text-[var(--text-heading)]"
                    />
                  </>
                )}
              </button>

              {/* Divider */}
              <div className="relative flex items-center justify-center my-3">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#F7F8F7]" />
                </div>

                <span className="relative px-3 bg-white text-[12px] text-[var(--text-muted)] font-medium">
                  or continue with
                </span>
              </div>

              {/* Google OAuth */}
              {hasClerk ? (
                <ClerkGoogleButton
                  mode="login"
                  onError={setError}
                  setBusy={setBusy}
                  busy={busy}
                  className="w-full h-[54px] rounded-full border border-[#F7F8F7] bg-white hover:bg-[var(--surface)] text-[var(--text-heading)] text-[14px] font-semibold transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                />
              ) : (
                <button
                  type="button"
                  id="signin-google-btn"
                  disabled={busy}
                  onClick={() => {
                    if (window.google?.accounts?.id) {
                      window.google.accounts.id.prompt();
                    } else {
                      setError(
                        "Google Sign-In is initializing. Please wait a moment or sign in with your email."
                      );
                    }
                  }}
                  className="w-full h-[54px] rounded-full border border-[#F7F8F7] bg-white hover:bg-[var(--surface)] text-[var(--text-heading)] text-[14px] font-semibold transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <svg
                    className="w-4 h-4 shrink-0"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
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

                  <span className="text-[var(--text-heading)]">
                    Continue with Google
                  </span>
                </button>
              )}

              {/* Registration link */}
              <div className="pt-3 text-center text-[13px] text-[var(--text-secondary)]">
                <span>Don't have an account? </span>

                <Link
                  to="/sign-up"
                  className="text-[#111111] font-bold hover:underline transition-colors ml-1"
                >
                  Create a new account
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}