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
} from "lucide-react";
import { useAuth } from "../store/auth";
import { roleInvitationApi, caInvitationApi } from "../api";
import { getWorkspaceRedirectPath } from "../utils/workspaceRouter";
import Logo from "../components/common/Logo";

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
  }, [fetchInvitations]);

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
      className="min-h-screen text-[var(--text-heading)] bg-[#F7F8F7] flex flex-col justify-between selection:bg-[var(--ink)] selection:text-[var(--brand-green-hover)] relative font-sans"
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

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--canvas)] text-xs font-semibold text-[var(--text-heading)] transition cursor-pointer active:scale-95"
              title="Sign out of your account"
            >
              <LogOut size={13} className="text-[var(--text-secondary)]" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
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
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[#111111] text-[var(--brand-green-text)] text-xs font-semibold transition cursor-pointer active:scale-95 shrink-0 self-start sm:self-center border border-[var(--brand-green)]"
              aria-label="Copy verified account email"
            >
              {copiedEmail ? (
                <>
                  <Check size={13} className="text-[var(--text-heading)]" />
                  <span className="text-[var(--text-heading)]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copy Email</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* 5. Main Workspace Action Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 items-stretch">
          {/* CARD A — JOIN EXISTING WORKSPACE */}
          <div
            className="rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-7 flex flex-col justify-between transition-all hover:border-[#F7F8F7]"
          >
            <div>
              <div className="w-12 h-12 rounded-[var(--radius-panel)] bg-[var(--canvas)] text-[var(--text-heading)] border border-[#F7F8F7] flex items-center justify-center mb-5">
                <Users size={20} />
              </div>

              <h2 className="text-[20px] sm:text-[22px] font-bold text-[var(--text-heading)] tracking-tight font-heading">
                Already have a store invitation?
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                Join an existing business as an invited team member using your code or link.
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
                  className="w-full px-4 py-2.5 rounded-[var(--radius-control)] bg-white text-[13px] text-[var(--text-heading)] placeholder-[#D1E7DC] focus:outline-none focus:border-[#171717] focus:ring-2 focus:ring-[#171717]/10 transition font-mono disabled:opacity-60 border border-[var(--border)]"
                />

                {tokenMessage && (
                  <div
                    className={`mt-2.5 p-3 rounded-[var(--radius-control)] text-xs font-semibold border flex items-center gap-2 ${
                      tokenMessage.type === "success"
                        ? "bg-[var(--slate-50)] text-[var(--brand-green-hover)] bg-[var(--ink)]/30"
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

                <button
                  type="submit"
                  disabled={tokenLoading || !tokenInput.trim()}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[var(--radius-control)] text-[var(--brand-green-text)] text-[13px] font-semibold transition cursor-pointer mt-5 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[#111111] active:scale-[0.99] disabled:opacity-50"
                >
                  {tokenLoading ? (
                    <>
                      <RefreshCw size={14} className="animate-spin text-[var(--text-heading)]" />
                      <span>Joining Workspace…</span>
                    </>
                  ) : (
                    <>
                      <span>Join Workspace</span>
                      <ArrowRight size={14} className="text-[var(--text-heading)]" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* CARD B — REGISTER NEW STORE (Keel Dark Contrast Bento Card) */}
          <div
            className="rounded-[var(--radius-panel)] bg-[var(--light-green)] border border-[var(--light-green-border)] border border-[#111111] text-[var(--brand-green-text)] p-6 sm:p-7 flex flex-col justify-between transition-all"
          >
            <div>
              <div className="w-12 h-12 rounded-[var(--radius-panel)] bg-white/10 text-[var(--text-heading)] border border-white/15 flex items-center justify-center mb-5">
                <Store size={20} />
              </div>

              <h2 className="text-[20px] sm:text-[22px] font-bold text-white tracking-tight font-heading">
                Starting your own business?
              </h2>
              <p className="text-[13px] text-[var(--text-muted)] mt-1.5 leading-relaxed">
                Register a brand new store and become the Business Owner with complete ERP access.
              </p>

              <div className="mt-5 p-4 rounded-[var(--radius-panel)] bg-white/5 border border-white/10 flex items-start gap-3">
                <CheckCircle2 size={16} className="text-[var(--text-heading)] shrink-0 mt-0.5" />
                <p className="text-[13px] font-medium text-white/90 leading-snug">
                  Full control over billing, inventory, GST compliance, staff roles and multi-store setups.
                </p>
              </div>
            </div>

            <div className="mt-6">
              <Link
                to="/register-shop"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[var(--radius-control)] bg-[var(--ink)] hover:bg-[#E7EAE8] active:bg-[#111111] text-[var(--brand-green-hover)] text-[13px] font-bold transition cursor-pointer"
              >
                <Store size={15} />
                <span>Register New Store</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </section>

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

            <button
              type="button"
              onClick={fetchInvitations}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-white hover:bg-[var(--canvas)] text-xs font-semibold text-[var(--text-heading)] transition cursor-pointer disabled:opacity-60"
              title="Check for new invitations"
            >
              <RefreshCw
                size={12}
                className={loading ? "animate-spin text-[var(--text-heading)]" : "text-[var(--text-secondary)]"}
              />
              <span>{loading ? "Refreshing…" : "Refresh"}</span>
            </button>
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
                    <button
                      type="button"
                      onClick={() => handleAcceptInvite(inv)}
                      disabled={actionLoadingId === inv.id}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-control)] text-[var(--brand-green-hover)] bg-[var(--ink)] hover:bg-[#E7EAE8] text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                    >
                      {actionLoadingId === inv.id ? (
                        <RefreshCw size={12} className="animate-spin" />
                      ) : (
                        <Check size={13} />
                      )}
                      <span>Accept</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeclineInvite(inv)}
                      disabled={actionLoadingId === inv.id}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[var(--surface)] hover:bg-[#E7EAE8] text-[var(--text-heading)] text-xs font-semibold transition border border-[#111111]/30 disabled:opacity-50 cursor-pointer"
                      title="Decline invitation"
                    >
                      <X size={13} />
                      <span>Decline</span>
                    </button>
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
