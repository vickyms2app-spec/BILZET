import { useState, useEffect, useCallback } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import {
  Store,
  Mail,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  LogOut,
  ArrowRight,
  Copy,
  Check,
  X,
  Users,
  Sparkles,
  ShieldCheck,
  Briefcase,
  Clock,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import LiquidButton from "../components/ui/LiquidButton";
import { useAuth } from "../store/auth";
import { roleInvitationApi, caInvitationApi, ecosystemApi } from "../api";
import { apiError } from "../api/http";
import { getWorkspaceRedirectPath } from "../utils/workspaceRouter";
import Logo from "../components/common/Logo";
import { ResponsiveModal, SearchableSelect } from "../components/common";

export default function JoinTeam() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // If URL has ?token=... pre-populate token input
  const initialToken = searchParams.get("token") || "";
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [tokenLoading, setTokenLoading] = useState(false);
  const [tokenMessage, setTokenMessage] = useState(null);

  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Persisted Ecosystem profiles (Businesses, CA Connect, Dealer Connect)
  const [ecosystem, setEcosystem] = useState(null);
  const [activeApplyPanel, setActiveApplyPanel] = useState(null); // null | 'ca' | 'dealer'
  const [ecoSubmitting, setEcoSubmitting] = useState(false);
  const [caLaunching, setCaLaunching] = useState(false);
  const [caLaunchError, setCaLaunchError] = useState("");
  const [caForm, setCaForm] = useState({
    fullName: "",
    firmName: "",
    icaiMembershipNo: "",
    phone: "",
    panNumber: "",
    gstin: "",
    city: "",
    state: "",
    experienceYears: "",
    specialization: "GST & Direct Tax",
  });
  const [dealerForm, setDealerForm] = useState({
    ownerName: "",
    businessName: "",
    partnerCategory: "RETAIL_STORE_OWNER",
    phone: "",
    city: "",
    state: "",
    gstin: "",
  });

  const fetchEcosystem = useCallback(async () => {
    try {
      const res = await ecosystemApi.getMe();
      setEcosystem(res);
      if (res?.caProfile) {
        setCaForm((prev) => ({
          ...prev,
          fullName: res.caProfile.fullName || prev.fullName,
          firmName: res.caProfile.firmName || "",
          icaiMembershipNo: res.caProfile.icaiMembershipNo || "",
          phone: res.caProfile.phone || "",
          panNumber: res.caProfile.panNumber || "",
          gstin: res.caProfile.gstin || "",
          city: res.caProfile.city || "",
          state: res.caProfile.state || "",
          experienceYears: String(res.caProfile.experienceYears || ""),
          specialization: res.caProfile.specialization || "GST & Direct Tax",
        }));
      } else if (res?.account?.name) {
        setCaForm((prev) => ({ ...prev, fullName: prev.fullName || res.account.name }));
      }
      if (res?.dealerProfile) {
        setDealerForm((prev) => ({
          ...prev,
          ownerName: res.dealerProfile.ownerName || prev.ownerName,
          businessName: res.dealerProfile.businessName || "",
          partnerCategory: res.dealerProfile.partnerCategory || "RETAIL_STORE_OWNER",
          phone: res.dealerProfile.phone || "",
          city: res.dealerProfile.city || "",
          state: res.dealerProfile.state || "",
          gstin: res.dealerProfile.gstin || "",
        }));
      } else if (res?.account?.name) {
        setDealerForm((prev) => ({ ...prev, ownerName: prev.ownerName || res.account.name }));
      }
    } catch (err) {
      console.warn("Failed to fetch ecosystem status:", err);
    }
  }, []);

  // If user already has an active business role and store, redirect automatically.
  // Exception: if there is a token in the URL, stay on this page so the user can redeem it.
  useEffect(() => {
    if (
      !initialToken &&
      user &&
      user.role &&
      user.role !== "NONE" &&
      user.role !== "UNASSIGNED" &&
      (user.businessId || user.isOwner || user.isSuperAdmin)
    ) {
      navigate(getWorkspaceRedirectPath(user), { replace: true });
    }
  }, [user, navigate, initialToken]);

  const fetchInvitations = useCallback(async () => {
    try {
      setLoading(true);
      const res = await roleInvitationApi.getMyInvitations();
      const list = res?.data?.invitations || res?.invitations || [];
      setInvitations(list);
    } catch (err) {
      console.warn("Failed to fetch pending invitations:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvitations();
    fetchEcosystem();
    const interval = setInterval(fetchInvitations, 15000);
    const onFocus = () => fetchInvitations();
    const onRefresh = () => fetchInvitations();
    const onRealtime = (e) => {
      const type = e?.detail?.type;
      if (
        type === "INVITATION_CREATED" ||
        type === "CA_INVITATION_CREATED" ||
        type === "NOTIFICATION_RECEIVED" ||
        type === "ROLE_ASSIGNED" ||
        type === "CA_INVITATION_ACCEPTED"
      ) {
        fetchInvitations();
      }
    };

    window.addEventListener("focus", onFocus);
    window.addEventListener("bilzet:refresh-notifications", onRefresh);
    window.addEventListener("bilzet:realtime", onRealtime);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("bilzet:refresh-notifications", onRefresh);
      window.removeEventListener("bilzet:realtime", onRealtime);
    };
  }, [fetchInvitations, fetchEcosystem]);

  const handleCaApplySubmit = async (e) => {
    e.preventDefault();
    if (ecoSubmitting) return;
    setEcoSubmitting(true);
    setStatusMessage(null);
    try {
      const res = await ecosystemApi.applyCa(caForm);
      setStatusMessage({
        type: "success",
        text: res?.message || "CA Connect application submitted for admin approval.",
      });
      setActiveApplyPanel(null);
      await fetchEcosystem();
    } catch (err) {
      setStatusMessage({ type: "error", text: apiError(err) });
    } finally {
      setEcoSubmitting(false);
    }
  };

  const handleDealerApplySubmit = async (e) => {
    e.preventDefault();
    if (ecoSubmitting) return;
    setEcoSubmitting(true);
    setStatusMessage(null);
    try {
      const res = await ecosystemApi.applyDealer(dealerForm);
      setStatusMessage({
        type: "success",
        text: res?.message || "Dealer Connect application submitted for admin approval.",
      });
      setActiveApplyPanel(null);
      await fetchEcosystem();
    } catch (err) {
      setStatusMessage({ type: "error", text: apiError(err) });
    } finally {
      setEcoSubmitting(false);
    }
  };

  const handleCopyEmail = async () => {
    const emailToCopy = user?.email || "";
    if (emailToCopy) {
      try {
        await navigator.clipboard.writeText(emailToCopy);
        setCopiedEmail(true);
        setTimeout(() => setCopiedEmail(false), 2000);
      } catch (_) {
        setCopiedEmail(true);
        setTimeout(() => setCopiedEmail(false), 2000);
      }
    }
  };

  // Accept an invitation from the list
  const handleOpenCaDashboard = async () => {
    if (caLaunching) return;
    setCaLaunching(true);
    setCaLaunchError("");
    setStatusMessage(null);
    try {
      const res = await ecosystemApi.activateCaWorkspace();
      try {
        localStorage.setItem("bilzet_active_workspace", "CA");
      } catch (_) {}
      if (refreshUser) {
        await refreshUser();
      }
      navigate(res?.destination || "/ca-portal");
    } catch (err) {
      const msg = apiError(err) || "Unable to open CA Dashboard right now. Please try again.";
      setCaLaunchError(msg);
      setStatusMessage({ type: "error", text: msg });
    } finally {
      setCaLaunching(false);
    }
  };

  const handleAcceptInvite = async (invite) => {
    const inviteId = invite.id;
    setActionLoadingId(inviteId);
    setStatusMessage(null);
    try {
      const token = invite.token || invite.id;
      await roleInvitationApi.accept({ token });

      setStatusMessage({
        type: "success",
        text: `Invitation accepted! Joined ${invite.business?.name || "the business"} as ${invite.role}.`,
      });

      if (refreshUser) {
        await refreshUser();
      }

      const businessId = invite.businessId;
      if (businessId) {
        localStorage.setItem("bilzet_active_store_id", businessId);
        window.dispatchEvent(
          new CustomEvent("bilzet:store-changed", { detail: { businessId } })
        );
      }

      setTimeout(() => {
        const targetPath = getWorkspaceRedirectPath({
          role: invite.role,
          businessId,
        });
        navigate(targetPath, { replace: true });
      }, 900);
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err?.response?.data?.message || err?.message || "Failed to accept invitation.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Decline an invitation from the list
  const handleDeclineInvite = async (invite) => {
    if (!window.confirm(`Decline the invitation to join ${invite.business?.name || "this business"}?`)) {
      return;
    }
    setActionLoadingId(invite.id);
    setStatusMessage(null);
    try {
      const token = invite.token || invite.id;
      await roleInvitationApi.decline({ token });
      setStatusMessage({
        type: "info",
        text: "Invitation declined.",
      });
      await fetchInvitations();
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err?.response?.data?.message || err?.message || "Failed to decline invitation.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Redeem manual token or link
  const handleRedeemToken = async (e) => {
    e.preventDefault();
    let raw = tokenInput.trim();
    if (!raw) {
      return setTokenMessage({ type: "error", text: "Please enter an invitation code or link." });
    }

    // Extract token if user pasted a full URL
    if (raw.includes("token=")) {
      try {
        const url = new URL(raw.startsWith("http") ? raw : `http://dummy.com/${raw}`);
        raw = url.searchParams.get("token") || raw;
      } catch (_) {}
    } else if (raw.includes("/invite/") || raw.includes("/join-team/")) {
      const parts = raw.split("/");
      raw = parts[parts.length - 1] || raw;
    }

    setTokenLoading(true);
    setTokenMessage(null);
    try {
      let accepted = false;
      let targetRole = "STAFF";
      let businessId = null;

      try {
        const res = await roleInvitationApi.accept({ token: raw });
        accepted = true;
        targetRole = res?.data?.member?.role || res?.role || "STAFF";
        businessId = res?.storeId || res?.data?.member?.businessId;
      } catch (roleErr) {
        // If not role invitation, try CA invitation
        try {
          const caRes = await caInvitationApi.accept({ token: raw });
          accepted = true;
          targetRole = "CA";
          businessId = caRes?.storeId || caRes?.data?.businessId;
        } catch (_) {
          throw roleErr;
        }
      }

      if (accepted) {
        setTokenMessage({
          type: "success",
          text: "Invitation accepted successfully! Entering your workspace…",
        });

        if (refreshUser) await refreshUser();
        if (businessId) {
          localStorage.setItem("bilzet_active_store_id", businessId);
          window.dispatchEvent(
            new CustomEvent("bilzet:store-changed", { detail: { businessId } })
          );
        }

        setTimeout(() => {
          navigate(getWorkspaceRedirectPath({ role: targetRole, businessId }), { replace: true });
        }, 1000);
      }
    } catch (err) {
      setTokenMessage({
        type: "error",
        text: err?.response?.data?.message || err?.message || "Invalid or expired invitation token.",
      });
    } finally {
      setTokenLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (typeof window !== "undefined" && window.Clerk?.signOut) {
        await window.Clerk.signOut();
      }
    } catch (_) {}
    if (logout) await logout();
    navigate("/sign-in");
  };

  // User display metadata
  const displayName = user?.name || user?.fullName || "Account User";
  const userInitials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "BZ";

  const userEmail =
    user?.email ||
    (typeof window !== "undefined" && window.Clerk?.user?.primaryEmailAddress?.emailAddress) ||
    "verified@bilzet.in";

  return (
    <div
      className="min-h-screen text-[var(--text-heading)] bg-[#F7F8F7] flex flex-col justify-between selection:bg-[var(--ink)] selection:text-white relative font-sans"
    >
      {/* 1. Header Navigation Bar */}
      <header className="bg-[var(--canvas)] border-b border-[#F7F8F7] sticky top-0 z-30">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Top-left BILZET Logo */}
          <div className="flex items-center">
            <Logo theme="light" size="sm" />
          </div>

          {/* Top-right Profile & Sign Out */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-full bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 text-xs font-bold flex items-center justify-center shrink-0 select-none"
                aria-hidden="true"
              >
                {userInitials}
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="text-xs font-semibold text-[var(--text-heading)] leading-tight">
                  {displayName}
                </span>
                <span
                  className="text-[11px] text-[var(--text-secondary)] leading-tight font-mono truncate max-w-[170px]"
                  title={userEmail}
                >
                  {userEmail}
                </span>
              </div>
            </div>

            <LiquidButton variant="danger"
              type="button"
              onClick={handleLogout}
              
              title="Sign out of your account"
            > <LogOut size={13} className="text-[var(--text-secondary)]" /> <span className="hidden sm:inline">Sign Out</span> </LiquidButton>
          </div>
        </div>
      </header>

      {/* 2. Main Content Container */}
      <main className="flex-1 max-w-[1180px] w-full mx-auto px-4 sm:px-6 py-8 flex flex-col justify-center">
        {/* Global Feedback Banner */}
        {statusMessage && (
          <div
            className={`mb-6 p-4 rounded-[var(--radius-control)] text-xs sm:text-sm font-semibold flex items-center gap-2.5 border transition-all ${
              statusMessage.type === "success"
                ? "bg-[var(--slate-50)] text-[var(--brand-green-hover)] bg-[var(--ink)]/30"
                : statusMessage.type === "error"
                ? "bg-[var(--surface)] text-[var(--text-heading)] border-[#111111]/30"
                : "bg-[var(--canvas)] text-[var(--text-heading)] border-[var(--border)]"
            }`}
            role="status"
          >
            {statusMessage.type === "success" ? (
              <CheckCircle2 size={16} className="text-[var(--brand-green-hover)] shrink-0" />
            ) : statusMessage.type === "error" ? (
              <AlertCircle size={16} className="text-[var(--text-heading)] shrink-0" />
            ) : (
              <Sparkles size={16} className="text-[var(--text-heading)] shrink-0" />
            )}
            <span className="flex-1">{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-[var(--text-secondary)] hover:bg-[var(--slate-600)] p-0.5 cursor-pointer"
              title="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* 3. Welcome Section */}
        <section className="text-center mb-6 sm:mb-8">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] mb-2 uppercase tracking-wider">
            BILZET Workspace Onboarding
          </span>
          <h1 className="text-[32px] sm:text-[38px] font-bold text-[var(--text-heading)] tracking-tight leading-tight font-heading">
            Welcome to BILZET
          </h1>
          <p className="text-[14px] sm:text-[15px] text-[var(--text-secondary)] mt-1.5 max-w-xl mx-auto font-normal">
            Choose how you want to get started with your business workspace.
          </p>
        </section>

        {/* 4. Verified Email Section */}
        <section
          className="rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--border)] p-5 sm:p-6 mb-6"
          aria-label="Account verified email"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-[var(--radius-panel)] bg-[var(--canvas)] border border-[#F7F8F7] flex items-center justify-center shrink-0 mt-0.5 text-[var(--text-heading)]">
                <Mail size={18} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[13px] font-semibold text-[var(--text-heading)]">
                    Verified email address
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-heading)]">
                    <CheckCircle2 size={11} className="text-[var(--brand-green-hover)]" />
                    <span>Verified</span>
                  </span>
                </div>
                <div className="text-[14px] sm:text-[15px] font-medium text-[var(--text-heading)] font-mono mt-0.5 truncate">
                  {userEmail}
                </div>
                <p className="text-[12px] sm:text-[13px] text-[var(--text-secondary)] mt-0.5 leading-normal">
                  Store invitations will be linked to this email address.
                </p>
              </div>
            </div>

            {/* Copy Email button */}
            <LiquidButton variant="primary"
              type="button"
              onClick={handleCopyEmail}
              className="active:scale-95 shrink-0 self-start sm:self-center"
              aria-label="Copy verified account email"
            > {copiedEmail ? ( <> <Check size={13} className="" /> <span className="">Copied!</span> </> ) : ( <> <Copy size={13} /> <span>Copy Email</span> </> )} </LiquidButton>
          </div>
        </section>

        {/* 5. Four-Option Business Ecosystem Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 items-stretch">
          {/* OPTION 1 — CREATE YOUR BUSINESS */}
          <div className="rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-7 flex flex-col justify-between transition-all">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-[var(--radius-panel)] bg-[var(--light-green)] text-[var(--brand-green-text)] border border-[var(--light-green-border)] flex items-center justify-center">
                  <Store size={20} />
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    (ecosystem?.businesses?.length || 0) > 0
                      ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                      : "bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
                >
                  {(ecosystem?.businesses?.length || 0) > 0
                    ? `${ecosystem.businesses.length} Active`
                    : "New Business"}
                </span>
              </div>

              <h2 className="text-[20px] font-bold text-[var(--text-heading)] tracking-tight font-heading">
                Create Your Business
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                Register a new shop, configure GST, select a subscription plan, and access your Business Owner Dashboard.
              </p>

              {(ecosystem?.businesses?.length || 0) > 0 && (
                <div className="mt-4 space-y-2">
                  {ecosystem.businesses.slice(0, 2).map((b) => (
                    <div
                      key={b.id}
                      className="p-2.5 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)] text-xs"
                    >
                      <div className="font-bold text-[var(--text-heading)]">{b.name}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {b.category || "Retail"} · {b.gstin || "No GSTIN"} · Plan: {b.subscription?.planTier || "FREE"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {(ecosystem?.businessApplications?.length || 0) > 0 && ecosystem.businessApplications[0].status !== "APPROVED" && (
                <div className="mt-3 p-2.5 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)] text-xs space-y-0.5">
                  <div className="font-bold text-[var(--text-heading)]">
                    Application {ecosystem.businessApplications[0].applicationRef}: {ecosystem.businessApplications[0].status}
                  </div>
                  {ecosystem.businessApplications[0].additionalInfoRequest && (
                    <div className="text-[11px] text-[var(--text-heading)]">Info requested: {ecosystem.businessApplications[0].additionalInfoRequest}</div>
                  )}
                  {ecosystem.businessApplications[0].rejectionReason && (
                    <div className="text-[11px] text-[#DC2626]">Reason: {ecosystem.businessApplications[0].rejectionReason}</div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-col gap-2">
              {(ecosystem?.businesses?.length || 0) > 0 && (
                <LiquidButton variant="primary"
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="w-full"
                > <span>Open Business Dashboard</span> <ArrowRight size={14} /> </LiquidButton>
              )}
              <LiquidButton variant="primary"
                type="button"
                onClick={() => navigate("/register-shop")}
                className="w-full touch-manipulation"
              > <Store size={15} /> <span>Open Your Store</span> <ArrowRight size={14} /> </LiquidButton>
            </div>
          </div>

          {/* OPTION 2 — CA CONNECT */}
          <div className="rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-7 flex flex-col justify-between transition-all">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-[var(--radius-panel)] bg-[var(--light-green)] text-[var(--brand-green-text)] border border-[var(--light-green-border)] flex items-center justify-center">
                  <ShieldCheck size={20} />
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    ecosystem?.caProfile?.status === "APPROVED"
                      ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                      : ecosystem?.caProfile?.status === "REJECTED" || ecosystem?.caProfile?.status === "SUSPENDED"
                      ? "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]"
                      : "bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
                >
                  {ecosystem?.caProfile ? ecosystem.caProfile.status : "Not Registered"}
                </span>
              </div>

              <h2 className="text-[20px] font-bold text-[var(--text-heading)] tracking-tight font-heading">
                CA Connect
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                For <strong>CA / Tax Consultants</strong>. Submit professional credentials for admin approval and manage client GST, GSTR-1, GSTR-3B &amp; audit filings.
              </p>

              {ecosystem?.caProfile && (
                <div className="mt-4 p-3 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)] text-xs space-y-1">
                  <div className="font-bold text-[var(--text-heading)]">{ecosystem.caProfile.firmName}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    Reg No: {ecosystem.caProfile.icaiMembershipNo}
                  </div>
                  {ecosystem.caProfile.status === "REJECTED" && ecosystem.caProfile.rejectionReason && (
                    <div className="text-[11px] text-[#DC2626] font-semibold">
                      Rejected: {ecosystem.caProfile.rejectionReason}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-6 space-y-2">
              {ecosystem?.caProfile?.status === "APPROVED" ? (
                <>
                  <LiquidButton variant="primary"
                    type="button"
                    disabled={caLaunching}
                    onClick={handleOpenCaDashboard}
                    className="w-full"
                  > {caLaunching ? ( <> <Loader2 size={14} className="animate-spin" /> <span>Loading CA Workspace…</span> </> ) : ( <> <span>Open CA Dashboard</span> <ArrowRight size={14} /> </> )} </LiquidButton>
                  {caLaunchError && (
                    <p className="text-[11px] font-semibold text-[#DC2626]">{caLaunchError}</p>
                  )}
                </>
              ) : ecosystem?.caProfile?.status === "PENDING" ? (
                <div className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-secondary)] text-[13px] font-semibold">
                  <Clock size={14} />
                  <span>Pending Admin Approval</span>
                </div>
              ) : ecosystem?.caProfile?.status === "SUSPENDED" ? (
                <div className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[var(--radius-control)] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[13px] font-semibold">
                  <AlertTriangle size={14} />
                  <span>CA Access Suspended</span>
                </div>
              ) : (
                <LiquidButton variant="primary"
                  type="button"
                  onClick={() => setActiveApplyPanel(activeApplyPanel === "ca" ? null : "ca")}
                  className="w-full touch-manipulation"
                > <ShieldCheck size={15} /> <span> {ecosystem?.caProfile?.status === "REJECTED" ? "Resubmit CA Application" : "Register as CA / Tax Consultant"} </span> <ArrowRight size={14} /> </LiquidButton>
              )}
            </div>
          </div>

          {/* OPTION 3 — DEALER CONNECT */}
          <div className="rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-7 flex flex-col justify-between transition-all">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-[var(--radius-panel)] bg-[var(--light-green)] text-[var(--brand-green-text)] border border-[var(--light-green-border)] flex items-center justify-center">
                  <Briefcase size={20} />
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                    ecosystem?.dealerProfile?.status === "APPROVED"
                      ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                      : ecosystem?.dealerProfile?.status === "REJECTED" || ecosystem?.dealerProfile?.status === "SUSPENDED"
                      ? "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]"
                      : "bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
                >
                  {ecosystem?.dealerProfile ? ecosystem.dealerProfile.status : "Not Registered"}
                </span>
              </div>

              <h2 className="text-[20px] font-bold text-[var(--text-heading)] tracking-tight font-heading">
                Dealer Connect
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                For <strong>Retail Store Owners</strong> &amp; <strong>Hardware Store Owners</strong>. Refer businesses, track subscriptions, commissions &amp; payouts.
              </p>

              {ecosystem?.dealerProfile && (
                <div className="mt-4 p-3 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)] text-xs space-y-1">
                  <div className="font-bold text-[var(--text-heading)]">{ecosystem.dealerProfile.businessName}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    Category:{" "}
                    {ecosystem.dealerProfile.partnerCategory === "HARDWARE_STORE_OWNER"
                      ? "Hardware Store Owner"
                      : "Retail Store Owner"}{" "}
                    · Code: {ecosystem.dealerProfile.partnerCode}
                  </div>
                  {ecosystem.dealerProfile.status === "REJECTED" && ecosystem.dealerProfile.rejectionReason && (
                    <div className="text-[11px] text-[#DC2626] font-semibold">
                      Rejected: {ecosystem.dealerProfile.rejectionReason}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-6">
              {ecosystem?.dealerProfile?.status === "APPROVED" ? (
                <LiquidButton variant="primary"
                  type="button"
                  onClick={() => navigate("/dealer-connect")}
                  className="w-full"
                > <span>Open Dealer Dashboard</span> <ArrowRight size={14} /> </LiquidButton>
              ) : ecosystem?.dealerProfile?.status === "PENDING" ? (
                <div className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-secondary)] text-[13px] font-semibold">
                  <Clock size={14} />
                  <span>Pending Admin Approval</span>
                </div>
              ) : ecosystem?.dealerProfile?.status === "SUSPENDED" ? (
                <div className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[var(--radius-control)] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[13px] font-semibold">
                  <AlertTriangle size={14} />
                  <span>Dealer Access Suspended</span>
                </div>
              ) : (
                <LiquidButton variant="primary"
                  type="button"
                  onClick={() => setActiveApplyPanel(activeApplyPanel === "dealer" ? null : "dealer")}
                  className="w-full touch-manipulation"
                > <Briefcase size={15} /> <span> {ecosystem?.dealerProfile?.status === "REJECTED" ? "Resubmit Dealer Application" : "Apply for Dealer Connect"} </span> <ArrowRight size={14} /> </LiquidButton>
              )}
            </div>
          </div>

          {/* OPTION 4 — JOIN EXISTING BUSINESS */}
          <div className="rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-7 flex flex-col justify-between transition-all">
            <div>
              <div className="w-11 h-11 rounded-[var(--radius-panel)] bg-[var(--canvas)] text-[var(--text-heading)] border border-[var(--border)] flex items-center justify-center mb-4">
                <Users size={20} />
              </div>

              <h2 className="text-[20px] font-bold text-[var(--text-heading)] tracking-tight font-heading">
                Join Existing Business
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                Already have a store invitation? Join an existing business as an invited team member using your code or link.
              </p>

              <form onSubmit={handleRedeemToken} className="mt-5">
                <label
                  htmlFor="invitation-input"
                  className="block text-[12px] font-semibold text-[var(--text-heading)] mb-2 uppercase tracking-wider"
                >
                  Invitation code or link
                </label>
                <input
                  id="invitation-input"
                  type="text"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="Paste your invitation code or link"
                  disabled={tokenLoading}
                  className="w-full px-4 py-2.5 rounded-[var(--radius-control)] bg-white text-[13px] text-[var(--text-heading)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[#171717] focus:ring-2 focus:ring-[#171717]/10 transition font-mono disabled:opacity-60 border border-[var(--border)]"
                />

                {tokenMessage && (
                  <div
                    className={`mt-2.5 p-3 rounded-[var(--radius-control)] text-xs font-semibold border flex items-center gap-2 ${
                      tokenMessage.type === "success"
                        ? "bg-[var(--light-green)] text-[var(--brand-green-text)] border-[var(--light-green-border)]"
                        : "bg-[var(--surface)] text-[var(--text-heading)] border-[#111111]/30"
                    }`}
                  >
                    {tokenMessage.type === "success" ? (
                      <CheckCircle2 size={13} className="text-[var(--brand-green-hover)] shrink-0" />
                    ) : (
                      <AlertCircle size={13} className="text-[var(--text-heading)] shrink-0" />
                    )}
                    <span>{tokenMessage.text}</span>
                  </div>
                )}

                <LiquidButton variant="primary"
                  type="submit"
                  disabled={tokenLoading}
                  className="w-full touch-manipulation text-[13px] mt-5 active:scale-[0.99] disabled:opacity-50"
                > {tokenLoading ? ( <> <RefreshCw size={14} className="animate-spin " /> <span>Joining Workspace…</span> </> ) : ( <> <span>Join Workspace</span> <ArrowRight size={14} className="" /> </> )} </LiquidButton>
              </form>
            </div>
          </div>
        </section>

        {/* CA Connect Registration Modal */}
        <ResponsiveModal
          isOpen={activeApplyPanel === "ca"}
          onClose={() => setActiveApplyPanel(null)}
          title="CA / Tax Consultant Registration"
          subtitle={`Saved against ${userEmail}. Admin approval is required before CA Dashboard access.`}
          icon={ShieldCheck}
          maxWidth="max-w-2xl"
          footer={
            <>
              <LiquidButton variant="secondary"
                type="button"
                onClick={() => setActiveApplyPanel(null)}
                className="sm:min-h-[38px]"
              > Cancel </LiquidButton>
              <LiquidButton variant="primary"
                type="submit"
                form="join-team-ca-form"
                disabled={ecoSubmitting}
                className="sm:min-h-[38px]"
              > {ecoSubmitting && <Loader2 size={14} className="animate-spin" />} <span>Submit CA Application</span> </LiquidButton>
            </>
          }
        >
          <form id="join-team-ca-form" onSubmit={handleCaApplySubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <input
                required
                placeholder="Full Name *"
                value={caForm.fullName}
                onChange={(e) => setCaForm({ ...caForm, fullName: e.target.value })}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
              />
              <input
                required
                placeholder="Firm / Practice Name *"
                value={caForm.firmName}
                onChange={(e) => setCaForm({ ...caForm, firmName: e.target.value })}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
              />
              <input
                required
                placeholder="ICAI / Tax Reg. Number *"
                value={caForm.icaiMembershipNo}
                onChange={(e) => setCaForm({ ...caForm, icaiMembershipNo: e.target.value })}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
              />
              <input
                required
                placeholder="Mobile Number *"
                value={caForm.phone}
                onChange={(e) => setCaForm({ ...caForm, phone: e.target.value })}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
              />
              <input
                placeholder="PAN Number (Optional)"
                value={caForm.panNumber}
                onChange={(e) => setCaForm({ ...caForm, panNumber: e.target.value })}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
              />
              <input
                placeholder="City"
                value={caForm.city}
                onChange={(e) => setCaForm({ ...caForm, city: e.target.value })}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
              />
            </div>
          </form>
        </ResponsiveModal>

        {/* Dealer Connect Registration Modal */}
        <ResponsiveModal
          isOpen={activeApplyPanel === "dealer"}
          onClose={() => setActiveApplyPanel(null)}
          title="Dealer Connect Partner Registration"
          subtitle="Select your partner category and submit for admin approval."
          icon={Briefcase}
          maxWidth="max-w-2xl"
          footer={
            <>
              <LiquidButton variant="secondary"
                type="button"
                onClick={() => setActiveApplyPanel(null)}
                className="sm:min-h-[38px]"
              > Cancel </LiquidButton>
              <LiquidButton variant="primary"
                type="submit"
                form="join-team-dealer-form"
                disabled={ecoSubmitting}
                className="sm:min-h-[38px]"
              > {ecoSubmitting && <Loader2 size={14} className="animate-spin" />} <span>Submit Dealer Application</span> </LiquidButton>
            </>
          }
        >
          <form id="join-team-dealer-form" onSubmit={handleDealerApplySubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                { code: "RETAIL_STORE_OWNER", label: "Retail Store Owner" },
                { code: "HARDWARE_STORE_OWNER", label: "Hardware Store Owner" },
              ].map((cat) => (
                <button
                  key={cat.code}
                  type="button"
                  onClick={() => setDealerForm({ ...dealerForm, partnerCategory: cat.code })}
                  className={`min-h-[44px] p-3.5 rounded-[var(--radius-control)] border text-left font-semibold cursor-pointer ${
                    dealerForm.partnerCategory === cat.code
                      ? "bg-[var(--light-green)] border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                      : "bg-[var(--canvas)] border-[var(--border)] text-[var(--text-heading)]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <input
                required
                placeholder="Owner Name *"
                value={dealerForm.ownerName}
                onChange={(e) => setDealerForm({ ...dealerForm, ownerName: e.target.value })}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
              />
              <input
                required
                placeholder="Store / Business Name *"
                value={dealerForm.businessName}
                onChange={(e) => setDealerForm({ ...dealerForm, businessName: e.target.value })}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
              />
              <input
                required
                placeholder="Mobile Number *"
                value={dealerForm.phone}
                onChange={(e) => setDealerForm({ ...dealerForm, phone: e.target.value })}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
              />
              <input
                placeholder="City"
                value={dealerForm.city}
                onChange={(e) => setDealerForm({ ...dealerForm, city: e.target.value })}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
              />
              <input
                placeholder="State"
                value={dealerForm.state}
                onChange={(e) => setDealerForm({ ...dealerForm, state: e.target.value })}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
              />
              <input
                placeholder="GSTIN (Optional)"
                value={dealerForm.gstin}
                onChange={(e) => setDealerForm({ ...dealerForm, gstin: e.target.value })}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
              />
            </div>
          </form>
        </ResponsiveModal>

        {/* 6. Pending Store Invitations */}
        <section
          className="rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-7 mb-6 transition-all"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border)] mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)] border border-[#F7F8F7] flex items-center justify-center">
                <Mail size={16} />
              </div>
              <h2 className="text-[17px] sm:text-[19px] font-bold text-[var(--text-heading)] font-heading">
                Pending Store Invitations
              </h2>
              {invitations.length > 0 ? (
                <span className="text-[11px] font-semibold text-[var(--text-heading)]">
                  {invitations.length} {invitations.length === 1 ? "invite" : "invites"}
                </span>
              ) : (
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  0
                </span>
              )}
            </div>

            <LiquidButton variant="secondary"
              type="button"
              onClick={fetchInvitations}
              disabled={loading}
              
              title="Check for new invitations"
            > <RefreshCw size={12} className={loading ? "animate-spin text-[var(--text-heading)]" : "text-[var(--text-secondary)]"} /> <span>{loading ? "Refreshing…" : "Refresh"}</span> </LiquidButton>
          </div>

          {/* Invitation Rows or Clean Empty State */}
          {invitations.length > 0 ? (
            <div className="space-y-3">
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="p-4 sm:p-5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] hover:bg-white transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Store size={16} className="text-[var(--text-heading)] shrink-0" />
                      <h3 className="text-[15px] font-bold text-[var(--text-heading)] truncate">
                        {inv.business?.name || "Business Store"}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="text-[11px] font-semibold text-[var(--text-heading)]">
                        Role: {inv.role}
                      </span>
                      {inv.department && (
                        <span className="text-[12px] text-[var(--text-secondary)]">
                          • {inv.department}
                        </span>
                      )}
                      {inv.designation && (
                        <span className="text-[12px] text-[var(--text-secondary)]">
                          ({inv.designation})
                        </span>
                      )}
                    </div>

                    {inv.message && (
                      <p className="text-[12px] text-[var(--text-secondary)] mt-2 italic bg-[var(--canvas)] p-2.5 rounded-[var(--radius-control)] border border-[#F7F8F7]">
                        &quot;{inv.message}&quot;
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--text-secondary)] mt-2">
                      <span>
                        Invited by{" "}
                        <strong className="font-semibold text-[var(--text-heading)]">
                          {inv.inviter?.name || inv.inviter?.email || "Store Administrator"}
                        </strong>{" "}
                        on {new Date(inv.createdAt).toLocaleDateString()}
                      </span>
                      {inv.expiresAt && (
                        <span>
                          • Expires: {new Date(inv.expiresAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Accept & Decline Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <LiquidButton variant="primary"
                      type="button"
                      onClick={() => handleAcceptInvite(inv)}
                      disabled={actionLoadingId === inv.id}
                      
                    > {actionLoadingId === inv.id ? ( <RefreshCw size={12} className="animate-spin" /> ) : ( <Check size={13} /> )} <span>Accept</span> </LiquidButton>
                    <LiquidButton variant="danger"
                      type="button"
                      onClick={() => handleDeclineInvite(inv)}
                      disabled={actionLoadingId === inv.id}
                      
                      title="Decline invitation"
                    > <X size={13} /> <span>Decline</span> </LiquidButton>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="py-10 text-center px-4 rounded-[var(--radius-control)] border border-dashed border-[#F7F8F7] bg-[var(--canvas)]"
            >
              <div className="w-12 h-12 rounded-[var(--radius-panel)] bg-[var(--canvas)] border border-[#F7F8F7] flex items-center justify-center mx-auto mb-3 text-[var(--text-secondary)]">
                <Mail size={20} />
              </div>
              <h3 className="text-[15px] font-bold text-[var(--text-heading)]">
                No pending invitations
              </h3>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1 max-w-sm mx-auto leading-normal">
                Invitations sent to your verified email will appear here automatically.
              </p>
            </div>
          )}
        </section>
      </main>

      {/* 7. Footer */}
      <footer className="py-4 border-t border-[#F7F8F7] bg-[var(--canvas)] text-[12px] text-[var(--text-secondary)]">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <div>
            <span>Need assistance setting up your workspace? </span>
            <a
              href="mailto:support@bilzet.com"
              className="text-[var(--text-heading)] hover:underline font-semibold"
            >
              Contact BILZET Support
            </a>
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">
            BILZET Multi-Tenant Cloud ERP • Enterprise Workspace Onboarding
          </div>
        </div>
      </footer>
    </div>
  );
}
