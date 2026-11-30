import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import {
  Briefcase,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Building2,
  Clock,
  ArrowRight,
  LogOut,
  LogIn,
  UserCheck,
  FileText,
  Percent,
  CreditCard,
  FileSpreadsheet,
  Layers,
  Sparkles,
} from "lucide-react";
import { caInvitationApi, roleInvitationApi } from "../api";
import { useAuth } from "../store/auth";
import Button from "../components/common/Button";
import { getWorkspaceRedirectPath } from "../utils/workspaceRouter";

export default function AcceptCaInvitation() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const navigate = useNavigate();
  const { user, logout, refreshUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [invitationData, setInvitationData] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null); // { code, message }
  const [accepting, setAccepting] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [successResult, setSuccessResult] = useState(null);
  const [inlineError, setInlineError] = useState("");
  const [showDeclineConfirm, setShowDeclineConfirm] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [isRoleInvite, setIsRoleInvite] = useState(false);
  const redirectTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  // 1. Verify token on load
  useEffect(() => {
    if (!token) {
      setLoading(false);
      setErrorStatus({
        code: "NO_TOKEN",
        message: "No invitation token was found in the link. Please open the exact link from your invitation email.",
      });
      return;
    }

    let isMounted = true;
    const verifyToken = async () => {
      setLoading(true);
      setErrorStatus(null);
      try {
        // Try roleInvitationApi first if role query param exists, else try caInvitationApi first
        const isLikelyRole = searchParams.get("role") || window.location.pathname.includes("role");
        let res = null;
        let matchedRole = false;

        if (isLikelyRole) {
          try {
            res = await roleInvitationApi.verify(token);
            if (res?.valid && res.invitation) {
              matchedRole = true;
            }
          } catch (_) {}
        }

        if (!res?.valid) {
          try {
            res = await caInvitationApi.verify(token);
          } catch (_) {}
        }

        if (!res?.valid && !matchedRole) {
          try {
            const roleRes = await roleInvitationApi.verify(token);
            if (roleRes?.valid && roleRes.invitation) {
              res = roleRes;
              matchedRole = true;
            }
          } catch (_) {}
        }

        if (isMounted) {
          setIsRoleInvite(matchedRole);
          if (res?.valid && res.invitation) {
            setInvitationData(res.invitation);
          } else if (res?.invitation?.status === 'ACCEPTED' || res?.code === 'ALREADY_ACCEPTED') {
            setErrorStatus({
              code: "ALREADY_ACCEPTED",
              message: "This invitation has already been accepted and linked to your store membership.",
            });
            if (user) {
              redirectTimerRef.current = setTimeout(() => {
                const targetRole = res?.invitation?.role || user?.role || "STAFF";
                const targetStoreId = res?.invitation?.businessId || user?.businessId;
                navigate(getWorkspaceRedirectPath({ role: targetRole, businessId: targetStoreId }), { replace: true });
              }, 1200);
            }
          } else {
            setErrorStatus({
              code: res?.code || "INVALID",
              message: res?.message || "This invitation is invalid or has expired.",
              acceptedAt: res?.acceptedAt,
              revokedAt: res?.revokedAt,
              expiresAt: res?.expiresAt,
            });
          }
        }
      } catch (err) {
        if (isMounted) {
          setErrorStatus({
            code: "ERROR",
            message: err?.message || "Failed to verify invitation token. Please check your internet connection.",
          });
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    verifyToken();
    return () => {
      isMounted = false;
    };
  }, [token, searchParams]);

  // Check email match if user is signed in
  // Field is `recipientEmail` for role invitations, `email` for CA invitations
  const invitedEmail = (invitationData?.recipientEmail || invitationData?.email || invitationData?.invitedEmail || "").trim().toLowerCase();
  const userEmail = (user?.email || "").trim().toLowerCase();
  const isEmailMatch = Boolean(user && userEmail && invitedEmail && userEmail === invitedEmail);
  const isEmailMismatch = Boolean(user && userEmail && invitedEmail && userEmail !== invitedEmail);

  // 2. Handle Accept
  const handleAccept = async () => {
    if (!token || !isEmailMatch) return;
    setAccepting(true);
    setInlineError("");
    try {
      let res;
      if (isRoleInvite) {
        res = await roleInvitationApi.accept({ token });
      } else {
        res = await caInvitationApi.accept({ token });
      }
      setSuccessResult(res);

      // Refresh the Zustand auth store so the new role/businessId is reflected immediately
      if (refreshUser) {
        try { await refreshUser(); } catch (_) {}
      }

      const targetStoreId = res?.storeId || res?.businessId || res?.data?.member?.businessId || invitationData?.businessId;
      if (targetStoreId) {
        localStorage.setItem("bilzet_active_store_id", targetStoreId);
        window.dispatchEvent(new CustomEvent("bilzet:store-changed", { detail: { businessId: targetStoreId } }));
      }

      // Automatically redirect to role workspace after short feedback
      redirectTimerRef.current = setTimeout(() => {
        const targetRole = res?.role || res?.data?.member?.role || invitationData?.role || "CA";
        const redirectPath = getWorkspaceRedirectPath({ role: targetRole, businessId: targetStoreId });
        navigate(redirectPath, { replace: true });
      }, 1800);
    } catch (err) {
      setInlineError(err?.response?.data?.message || err?.message || "Failed to accept invitation");
      setAccepting(false);
    }
  };

  // 3. Handle Decline
  const handleConfirmDecline = async () => {
    if (!token) return;
    setDeclining(true);
    setInlineError("");
    try {
      if (isRoleInvite) {
        await roleInvitationApi.decline({ token });
      } else {
        await caInvitationApi.decline({
          token,
          reason: declineReason.trim() || "Declined by invitee",
        });
      }
      setShowDeclineConfirm(false);
      setErrorStatus({
        code: "DECLINED",
        message: "You have declined this invitation. No connection was established.",
      });
    } catch (err) {
      setInlineError(err?.response?.data?.message || err?.message || "Failed to decline invitation");
      setDeclining(false);
    }
  };

  const permissionLabels = {
    sales_audit: { label: "Sales & Output GST", icon: FileText },
    purchase_audit: { label: "Purchases & Input Tax Credit", icon: FileSpreadsheet },
    tax_audit: { label: "GST Slabs & Review", icon: Percent },
    reconciliation: { label: "Bank Reconciliation", icon: CreditCard },
    reports: { label: "Workpapers & Reports", icon: Layers },
    tasks: { label: "Audit Tasks", icon: CheckCircle2 },
    discrepancies: { label: "Discrepancy Resolutions", icon: AlertTriangle },
    documents: { label: "Supporting Evidence & Docs", icon: Briefcase },
  };

  return (
    <div className="min-h-screen bg-[var(--ink)] text-[var(--on-ink-muted)] flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      {/* Background glow decoration */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[var(--ink)]/10 blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-[var(--ink)]/10 blur-[120px] pointer-events-none rounded-full" />

      {/* Main Container */}
      <div className="w-full max-w-xl z-10">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--ink)]/10 border border-[var(--ink)]/20 text-[var(--text-heading)] text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            {isRoleInvite ? "BILZET \u2022 Team Onboarding" : "BILZET \u2022 CA Connect"}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {isRoleInvite
              ? `${invitationData?.role ? invitationData.role.charAt(0) + invitationData.role.slice(1).toLowerCase() : "Team"} Invitation`
              : "Chartered Accountant Invitation"}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            {isRoleInvite
              ? "Secure team onboarding & workspace access"
              : "Secure client authorization & synchronized accounting workspace"}
          </p>
        </div>

        {/* Card Content */}
        <div className="bg-[var(--ink-hover)]/80 backdrop-blur-md border border-[var(--ink-hover)]/80 rounded-[var(--radius-panel)] p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          {/* Loading State */}
          {loading && (
            <div className="py-16 text-center">
              <div className="w-12 h-12 border-4 bg-[var(--ink)]/20 border-t-blue-500 rounded-[var(--radius-control)] animate-spin mx-auto mb-4" />
              <p className="text-sm font-semibold text-[var(--text-muted)]">Verifying secure invitation token…</p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">Validating single-use cryptographic signature</p>
            </div>
          )}

          {/* Success State */}
          {!loading && successResult && (
            <div className="py-8 text-center animate-in fade-in zoom-in-95 duration-300">
              <div className="w-16 h-16 bg-[var(--slate-50)] border border-[var(--ink)] rounded-[var(--radius-panel)] flex items-center justify-center mx-auto mb-4 text-[var(--text-secondary)] shadow-lg shadow-emerald-500/10">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Connection Established!</h2>
              <p className="text-sm text-[var(--text-muted)] mb-6">
                You are now connected with <strong className="text-[var(--text-secondary)]">{successResult.businessName || successResult.storeName}</strong>{isRoleInvite ? ` as ${successResult.role || invitationData?.role || "team member"}.` : " as their authorized Chartered Accountant."}
              </p>
              <div className="inline-flex items-center gap-2 text-xs text-[var(--text-heading)] bg-[var(--ink)]/10 px-4 py-2 rounded-[var(--radius-control)] border border-[var(--ink)]/20 animate-pulse">
                <span>Redirecting to your CA workspace…</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          )}

          {/* Error / Inactive States */}
          {!loading && !successResult && errorStatus && (
            <div className="py-6 text-center animate-in fade-in">
              <div className="w-14 h-14 bg-[var(--slate-50)] border border-[var(--ink)] rounded-[var(--radius-panel)] flex items-center justify-center mx-auto mb-4 text-[var(--text-heading)]">
                {errorStatus.code === "EXPIRED" ? (
                  <Clock className="w-8 h-8" />
                ) : errorStatus.code === "ALREADY_ACCEPTED" ? (
                  <CheckCircle2 className="w-8 h-8 text-[var(--text-heading)]" />
                ) : (
                  <XCircle className="w-8 h-8" />
                )}
              </div>
              <h2 className="text-lg font-bold text-white mb-2">
                {errorStatus.code === "EXPIRED"
                  ? "Invitation Expired"
                  : errorStatus.code === "ALREADY_ACCEPTED"
                  ? "Invitation Already Accepted"
                  : errorStatus.code === "REVOKED"
                  ? "Invitation Revoked"
                  : "Invalid Invitation"}
              </h2>
              <p className="text-sm text-[var(--text-muted)] mb-6 max-w-md mx-auto leading-relaxed">
                {errorStatus.message}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  to="/sign-in"
                  className="w-full sm:w-auto px-5 py-2.5 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--ink)] text-[var(--brand-green-text)] rounded-[var(--radius-control)] text-xs font-semibold transition"
                >
                  Go to Sign In
                </Link>
                {user && (
                  <Link
                    to={getWorkspaceRedirectPath(user)}
                    className="w-full sm:w-auto px-5 py-2.5 bg-[var(--ink-hover)] hover:bg-[var(--slate-600)] text-[var(--on-ink-muted)] rounded-[var(--radius-control)] text-xs font-semibold transition"
                  >
                    Open Dashboard
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Valid Invitation Presentation */}
          {!loading && !successResult && !errorStatus && invitationData && (
            <div className="space-y-6 animate-in fade-in">
              {/* Business Details Card */}
              <div className="p-4 rounded-[var(--radius-control)] bg-[var(--ink)]/60 border border-[var(--ink-hover)] flex items-start gap-4">
                <div className="w-12 h-12 rounded-[var(--radius-control)] bg-[var(--ink)]/20 border border-[var(--ink)]/30 flex items-center justify-center text-[var(--text-heading)] shrink-0">
                  <Building2 className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs uppercase tracking-wider text-[var(--text-muted)] font-semibold mb-0.5">
                    Inviting Business
                  </div>
                  <h3 className="text-lg font-bold text-white truncate">
                    {invitationData.business?.name}
                  </h3>
                  {invitationData.business?.gstin && (
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[11px] font-mono text-[var(--text-muted)]">
                        GSTIN: {invitationData.business.gstin}
                      </span>
                    </div>
                  )}
                  <div className="text-xs text-[var(--text-muted)] mt-2">
                    Invited by: <span className="text-[var(--on-ink-muted)] font-medium">{invitationData.inviterName}</span>
                  </div>
                </div>
              </div>

              {/* Message from inviter (if any) */}
              {invitationData.message && (
                <div className="p-3.5 rounded-[var(--radius-control)] bg-[var(--ink)] border border-[var(--ink)]/40 text-xs text-[var(--brand-green-hover)] leading-relaxed italic">
                  "{invitationData.message}"
                </div>
              )}

              {/* Scope & Permissions List */}
              <div>
                <div className="text-xs uppercase tracking-wider text-[var(--text-muted)] font-bold mb-2.5">
                  Authorized Workspace Permissions
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(invitationData.permissions || []).map((perm) => {
                    const info = permissionLabels[perm] || { label: perm, icon: ShieldCheck };
                    const Icon = info.icon;
                    return (
                      <div
                        key={perm}
                        className="flex items-center gap-2 p-2 rounded-lg bg-[var(--ink)]/40 border border-[var(--ink-hover)]/60 text-xs text-[var(--text-muted)]"
                      >
                        <Icon className="w-3.5 h-3.5 text-[var(--text-heading)] shrink-0" />
                        <span className="truncate">{info.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Expiry Notice */}
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] bg-[var(--ink)]/30 p-2.5 rounded-[var(--radius-control)] border border-[var(--ink-hover)]">
                <Clock className="w-4 h-4 text-[var(--text-heading)] shrink-0" />
                <span>
                  Expires on: <strong className="text-[var(--text-muted)]">{new Date(invitationData.expiresAt).toLocaleDateString()}</strong> at{" "}
                  {new Date(invitationData.expiresAt).toLocaleTimeString()}
                </span>
              </div>

              {/* Authentication & Email Identity Status Section */}
              <div className="pt-2 border-t border-[var(--ink-hover)]">
                {!user ? (
                  /* Case 1: Not logged in */
                  <div className="bg-[var(--ink)] border border-[var(--ink)]/30 rounded-[var(--radius-control)] p-4 text-center">
                    <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-heading)] flex items-center justify-center mx-auto mb-2">
                      <LogIn className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-white mb-1">Authentication Required</h4>
                    <p className="text-xs text-[var(--text-muted)] mb-4 max-w-sm mx-auto leading-relaxed">
                      This invitation is intended for <strong className="text-[var(--text-heading)] underline">{invitationData.recipientEmail || invitationData.email}</strong>.
                      Please sign in or register to verify your identity.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                      <Link
                        to={`/sign-in?returnUrl=${encodeURIComponent(window.location.pathname + window.location.search)}&email=${encodeURIComponent(invitedEmail)}`}
                        className="w-full sm:w-auto px-5 py-2 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--ink)] text-[var(--brand-green-text)] rounded-[var(--radius-control)] text-xs font-semibold transition"
                      >
                        Sign In as {invitationData.recipientEmail || invitationData.email}
                      </Link>
                      <Link
                        to={`/sign-up?returnUrl=${encodeURIComponent(window.location.pathname + window.location.search)}&email=${encodeURIComponent(invitedEmail)}`}
                        className="w-full sm:w-auto px-5 py-2 bg-[var(--ink-hover)] hover:bg-[var(--slate-600)] text-[var(--on-ink-muted)] rounded-[var(--radius-control)] text-xs font-semibold transition"
                      >
                        Create New Account
                      </Link>
                    </div>
                  </div>
                ) : isEmailMismatch ? (
                  /* Case 2: Logged in with different email */
                  <div className="bg-[var(--ink)] border border-[var(--ink)] rounded-[var(--radius-control)] p-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-[var(--text-heading)] shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-sm font-bold text-[var(--text-heading)] mb-1">Account Email Mismatch</h4>
                        <p className="text-xs text-[var(--text-muted)] leading-relaxed mb-2">
                          This invitation is reserved exclusively for:
                          <br />
                          <strong className="text-white font-mono text-[11px] bg-[var(--ink)] px-2 py-0.5 rounded border border-[var(--ink-hover)] inline-block mt-1">
                            {invitationData.recipientEmail || invitationData.email}
                          </strong>
                        </p>
                        <p className="text-xs text-[var(--text-muted)] leading-relaxed mb-3">
                          You are currently signed in as:
                          <br />
                          <strong className="text-[var(--surface)] font-mono text-[11px] bg-[var(--ink)] px-2 py-0.5 rounded border border-[var(--ink-hover)] inline-block mt-1">
                            {user.email}
                          </strong>
                        </p>
                        <button
                          onClick={async () => {
                            if (logout) await logout();
                            navigate(`/sign-in?returnUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--slate-50)] text-[var(--brand-green-text)] rounded-lg text-xs font-semibold transition"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out & Switch Account
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Case 3: Logged in with matching email */
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 p-2.5 rounded-[var(--radius-control)] bg-[var(--ink)] border border-[var(--ink)] text-xs text-[var(--text-secondary)]">
                      <UserCheck className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                      <span>
                        Verified Account: <strong className="text-white">{user.email}</strong>
                      </span>
                    </div>

                    {inlineError && (
                      <div className="p-3 rounded-[var(--radius-control)] bg-[var(--ink)] border border-[var(--ink)] text-[var(--text-heading)] text-xs flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-[var(--text-heading)] shrink-0" />
                        <span>{inlineError}</span>
                      </div>
                    )}

                    {showDeclineConfirm ? (
                      <div className="p-4 rounded-[var(--radius-control)] bg-[var(--ink)]/90 border border-[var(--ink-hover)] space-y-3">
                        <h4 className="text-xs font-bold text-[var(--on-ink-muted)]">Decline Invitation Confirmation</h4>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Are you sure you want to decline this invitation? You will not be granted access to this client store.
                        </p>
                        <input
                          type="text"
                          value={declineReason}
                          onChange={(e) => setDeclineReason(e.target.value)}
                          placeholder="Optional reason (e.g. not my client, wrong email)"
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--ink-hover)] border border-[var(--ink-hover)] text-[var(--on-ink-muted)] placeholder-[var(--text-muted)] focus:outline-hidden"
                        />
                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setShowDeclineConfirm(false)}
                            className="px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--on-ink-muted)]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleConfirmDecline}
                            disabled={declining}
                            className="px-3 py-1.5 text-xs bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--slate-50)] text-[var(--brand-green-text)] font-semibold rounded-lg transition disabled:opacity-50"
                          >
                            {declining ? "Declining…" : "Confirm Decline"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                        <button
                          onClick={handleAccept}
                          disabled={accepting || declining}
                          className="w-full sm:flex-1 py-3 px-6 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[#111111] text-[var(--brand-green-text)] text-sm font-bold rounded-[var(--radius-control)] transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                        >
                          {accepting ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white/30 border-t-[var(--slate-600)] rounded-full animate-spin" />
                              <span>Connecting Workspace…</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-4 h-4 text-[var(--text-heading)]" />
                              <span>Accept Invitation & Connect</span>
                            </>
                          )}
                        </button>

                        <button
                          onClick={() => setShowDeclineConfirm(true)}
                          disabled={accepting || declining}
                          className="w-full sm:w-auto py-3 px-5 bg-[var(--ink-hover)] hover:bg-[var(--ink-hover)] text-[var(--text-muted)] text-xs font-semibold rounded-[var(--radius-control)] border border-[var(--ink-hover)] transition cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="text-center mt-6 text-xs text-[var(--text-secondary)]">
          BILZET Cloud ERP &bull; End-to-end encrypted Chartered Accountant authorization
        </div>
      </div>
    </div>
  );
}
