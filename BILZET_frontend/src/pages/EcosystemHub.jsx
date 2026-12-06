import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  ShieldCheck,
  Store,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  ArrowRight,
  Loader2,
  Plus,
} from "lucide-react";
import { ecosystemApi } from "../api";
import { apiError } from "../api/http";
import { useAuth } from "../store/auth";
import { ResponsiveModal } from "../components/common";

const STATUS_BADGE = {
  APPROVED: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]",
  PENDING: "bg-[#F7F8F7] border border-[var(--border)] text-[var(--text-heading)]",
  REJECTED: "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]",
  SUSPENDED: "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]",
};

export default function EcosystemHub() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCaForm, setShowCaForm] = useState(false);
  const [caSubmitting, setCaSubmitting] = useState(false);
  const [caLaunching, setCaLaunching] = useState(false);
  const [caMessage, setCaMessage] = useState("");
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

  async function loadEcosystem() {
    setLoading(true);
    setError("");
    try {
      const res = await ecosystemApi.getMe();
      setData(res);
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
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEcosystem();
  }, []);

  async function handleOpenCaDashboard() {
    if (caLaunching) return;
    setCaLaunching(true);
    setCaMessage("");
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
      setCaMessage(apiError(err) || "Unable to open CA Dashboard right now. Please try again.");
    } finally {
      setCaLaunching(false);
    }
  }

  async function handleCaSubmit(e) {
    e.preventDefault();
    if (caSubmitting) return;
    setCaSubmitting(true);
    setError("");
    setCaMessage("");
    try {
      const res = await ecosystemApi.applyCa(caForm);
      setCaMessage(res?.message || "CA Connect application submitted for admin review.");
      setShowCaForm(false);
      await loadEcosystem();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setCaSubmitting(false);
    }
  }

  const businesses = data?.businesses || [];
  const caProfile = data?.caProfile || null;
  const dealerProfile = data?.dealerProfile || null;

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-8">
        <div className="flex items-center gap-3 text-sm font-semibold text-[var(--text-heading)]">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading your BILZET Business Ecosystem…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Account Identity Banner */}
      <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] mb-2">
            Authenticated Business Ecosystem
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-heading)]">
            Welcome, {data?.account?.name || user?.name || "BILZET User"}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            Account Email: <strong className="text-[var(--text-heading)]">{data?.account?.email || user?.email}</strong>
            {" · "}Clerk ID: <code className="text-[11px] bg-[var(--canvas)] px-1.5 py-0.5 rounded">{data?.account?.clerkUserId || user?.id}</code>
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/register-shop")}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[var(--radius-control)] bg-[var(--ink)] hover:bg-[var(--ink-hover)] text-white text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0"
        >
          <Plus size={16} />
          <span>Create Your Business</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-[var(--radius-control)] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs sm:text-sm font-medium">
          {error}
        </div>
      )}
      {caMessage && (
        <div className="p-3.5 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] text-xs sm:text-sm font-medium">
          {caMessage}
        </div>
      )}

      {/* Three Core Ecosystem Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* 1. Create Your Business */}
        <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] flex items-center justify-center">
                <Building2 size={20} />
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${businesses.length > 0 ? STATUS_BADGE.APPROVED : STATUS_BADGE.PENDING}`}>
                {businesses.length > 0 ? `${businesses.length} Active` : "Not Created"}
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-heading)]">Create Your Business</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                Register your store, configure GSTIN, choose a subscription plan, and manage billing &amp; inventory.
              </p>
            </div>
            {businesses.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                {businesses.slice(0, 3).map((b) => (
                  <div key={b.id} className="p-2.5 rounded-lg bg-[var(--canvas)] border border-[var(--border)] text-xs">
                    <div className="font-bold text-[var(--text-heading)]">{b.name}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {b.category || "Retail"} · {b.gstin || "Unregistered GST"} · Plan: {b.subscription?.planTier || "FREE"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2 pt-2">
            {businesses.length > 0 && (
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="w-full py-2.5 px-4 rounded-[var(--radius-control)] bg-[var(--ink)] hover:bg-[var(--ink-hover)] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Open Business Dashboard</span>
                <ArrowRight size={14} />
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate("/register-shop")}
              className="w-full py-2.5 px-4 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] text-[var(--brand-green-text)] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus size={14} />
              <span>{businesses.length > 0 ? "Register Another Business" : "Create Your Business"}</span>
            </button>
          </div>
        </div>

        {/* 2. CA Connect */}
        <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] flex items-center justify-center">
                <ShieldCheck size={20} />
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${caProfile ? (STATUS_BADGE[caProfile.status] || STATUS_BADGE.PENDING) : "bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-secondary)]"}`}>
                {caProfile ? caProfile.status : "Not Registered"}
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-heading)]">CA Connect</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                For <strong>CA / Tax Consultants</strong>. Access client invitations, GSTR-1, GSTR-3B, authorized invoices, documents &amp; referral earnings.
              </p>
            </div>
            {caProfile && (
              <div className="p-2.5 rounded-lg bg-[var(--canvas)] border border-[var(--border)] text-xs space-y-1">
                <div className="font-bold text-[var(--text-heading)]">{caProfile.firmName}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">ICAI / Reg No: {caProfile.icaiMembershipNo}</div>
                {caProfile.status === "REJECTED" && caProfile.rejectionReason && (
                  <div className="text-[11px] text-[#DC2626] font-semibold">
                    Reason: {caProfile.rejectionReason}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="pt-2 space-y-2">
            {caProfile?.status === "APPROVED" ? (
              <button
                type="button"
                disabled={caLaunching}
                onClick={handleOpenCaDashboard}
                className="w-full py-2.5 px-4 rounded-[var(--radius-control)] bg-[var(--ink)] hover:bg-[var(--ink-hover)] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                {caLaunching ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Loading CA Workspace…</span>
                  </>
                ) : (
                  <>
                    <span>Open CA Dashboard</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            ) : caProfile?.status === "PENDING" ? (
              <div className="w-full py-2.5 px-4 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-secondary)] text-xs font-semibold flex items-center justify-center gap-2">
                <Clock size={14} />
                <span>Pending Admin Approval</span>
              </div>
            ) : caProfile?.status === "SUSPENDED" ? (
              <div className="w-full py-2.5 px-4 rounded-[var(--radius-control)] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs font-semibold flex items-center justify-center gap-2">
                <AlertTriangle size={14} />
                <span>Access Suspended</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowCaForm((v) => !v)}
                className="w-full min-h-[44px] touch-manipulation py-2.5 px-4 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] text-[var(--brand-green-text)] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{caProfile?.status === "REJECTED" ? "Resubmit CA Application" : "Register as CA / Tax Consultant"}</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>

        {/* 3. Dealer Connect */}
        <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] flex items-center justify-center">
                <Store size={20} />
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${dealerProfile ? (STATUS_BADGE[dealerProfile.status] || STATUS_BADGE.PENDING) : "bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-secondary)]"}`}>
                {dealerProfile ? dealerProfile.status : "Not Registered"}
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-heading)]">Dealer Connect</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                For <strong>Retail Store Owners</strong> &amp; <strong>Hardware Store Owners</strong>. Refer businesses, track subscriptions, commissions &amp; payouts.
              </p>
            </div>
            {dealerProfile && (
              <div className="p-2.5 rounded-lg bg-[var(--canvas)] border border-[var(--border)] text-xs space-y-1">
                <div className="font-bold text-[var(--text-heading)]">{dealerProfile.businessName}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Category: {dealerProfile.partnerCategory === "HARDWARE_STORE_OWNER" ? "Hardware Store Owner" : "Retail Store Owner"} · Code: {dealerProfile.partnerCode}
                </div>
                {dealerProfile.status === "REJECTED" && dealerProfile.rejectionReason && (
                  <div className="text-[11px] text-[#DC2626] font-semibold">
                    Reason: {dealerProfile.rejectionReason}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="pt-2">
            {dealerProfile?.status === "APPROVED" ? (
              <button
                type="button"
                onClick={() => navigate("/dealer-connect")}
                className="w-full py-2.5 px-4 rounded-[var(--radius-control)] bg-[var(--ink)] hover:bg-[var(--ink-hover)] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Open Dealer Dashboard</span>
                <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/dealer-connect")}
                className="w-full min-h-[44px] touch-manipulation py-2.5 px-4 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] text-[var(--brand-green-text)] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {dealerProfile?.status === "PENDING"
                    ? "View Pending Application"
                    : dealerProfile?.status === "REJECTED"
                    ? "Resubmit Dealer Application"
                    : "Apply for Dealer Connect"}
                </span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* CA Connect Registration Modal */}
      <ResponsiveModal
        isOpen={showCaForm}
        onClose={() => setShowCaForm(false)}
        title="CA / Tax Consultant Registration"
        subtitle={`Linked permanently to your Clerk account (${data?.account?.email || ""}).`}
        icon={ShieldCheck}
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowCaForm(false)}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-[var(--radius-control)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="ecosystem-ca-form"
              disabled={caSubmitting}
              className="min-h-[44px] sm:min-h-[38px] px-5 py-2 rounded-[var(--radius-control)] bg-[var(--ink)] hover:bg-[var(--ink-hover)] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {caSubmitting ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              <span>{caSubmitting ? "Submitting…" : "Submit CA Application"}</span>
            </button>
          </>
        }
      >
        <form id="ecosystem-ca-form" onSubmit={handleCaSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Full Name *</label>
              <input
                required
                value={caForm.fullName}
                onChange={(e) => setCaForm({ ...caForm, fullName: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Firm / Practice Name *</label>
              <input
                required
                value={caForm.firmName}
                onChange={(e) => setCaForm({ ...caForm, firmName: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">ICAI / Tax Reg. Number *</label>
              <input
                required
                value={caForm.icaiMembershipNo}
                onChange={(e) => setCaForm({ ...caForm, icaiMembershipNo: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Mobile Number *</label>
              <input
                required
                value={caForm.phone}
                onChange={(e) => setCaForm({ ...caForm, phone: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">PAN Number</label>
              <input
                value={caForm.panNumber}
                onChange={(e) => setCaForm({ ...caForm, panNumber: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">GSTIN (Optional)</label>
              <input
                value={caForm.gstin}
                onChange={(e) => setCaForm({ ...caForm, gstin: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">City</label>
              <input
                value={caForm.city}
                onChange={(e) => setCaForm({ ...caForm, city: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">State</label>
              <input
                value={caForm.state}
                onChange={(e) => setCaForm({ ...caForm, state: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Experience (Years)</label>
              <input
                type="number"
                min="0"
                value={caForm.experienceYears}
                onChange={(e) => setCaForm({ ...caForm, experienceYears: e.target.value })}
                className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
          </div>
        </form>
      </ResponsiveModal>
    </div>
  );
}
