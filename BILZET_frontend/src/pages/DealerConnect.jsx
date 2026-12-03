import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Store,
  Copy,
  Check,
  Clock,
  AlertTriangle,
  Users,
  Building2,
  CreditCard,
  Wallet,
  History,
  LifeBuoy,
  Loader2,
  Plus,
  ArrowLeft,
} from "lucide-react";
import { ecosystemApi } from "../api";
import { apiError } from "../api/http";

const ALLOWED_PARTNER_CATEGORIES = [
  { code: "RETAIL_STORE_OWNER", label: "Retail Store Owner" },
  { code: "HARDWARE_STORE_OWNER", label: "Hardware Store Owner" },
];

export default function DealerConnect() {
  const navigate = useNavigate();
  const [ecosystem, setEcosystem] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const [form, setForm] = useState({
    ownerName: "",
    businessName: "",
    partnerCategory: "RETAIL_STORE_OWNER",
    phone: "",
    city: "",
    state: "",
    address: "",
    gstin: "",
  });

  const [refForm, setRefForm] = useState({
    customerName: "",
    referredEmail: "",
    referredPhone: "",
    businessName: "",
    notes: "",
  });

  const [payoutForm, setPayoutForm] = useState({
    amount: "",
    paymentMethod: "UPI",
    payoutDetails: "",
  });

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const me = await ecosystemApi.getMe();
      setEcosystem(me);
      if (me?.dealerProfile) {
        setForm({
          ownerName: me.dealerProfile.ownerName || me?.account?.name || "",
          businessName: me.dealerProfile.businessName || "",
          partnerCategory: me.dealerProfile.partnerCategory || "RETAIL_STORE_OWNER",
          phone: me.dealerProfile.phone || "",
          city: me.dealerProfile.city || "",
          state: me.dealerProfile.state || "",
          address: me.dealerProfile.address || "",
          gstin: me.dealerProfile.gstin || "",
        });
      } else if (me?.account?.name) {
        setForm((prev) => ({ ...prev, ownerName: prev.ownerName || me.account.name }));
      }

      if (me?.dealerProfile?.status === "APPROVED") {
        const dash = await ecosystemApi.getDealerDashboard();
        setDashboard(dash);
      } else {
        setDashboard(null);
      }
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleApply(e) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const res = await ecosystemApi.applyDealer(form);
      setSuccess(res?.message || "Dealer Connect application submitted for admin approval.");
      await loadAll();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddReferral(e) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await ecosystemApi.createDealerReferral(refForm);
      setRefForm({ customerName: "", referredEmail: "", referredPhone: "", businessName: "", notes: "" });
      setSuccess("Referral recorded successfully.");
      await loadAll();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePayoutRequest(e) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await ecosystemApi.requestDealerPayout(payoutForm);
      setPayoutForm({ amount: "", paymentMethod: "UPI", payoutDetails: "" });
      setSuccess("Payout request submitted for admin approval.");
      await loadAll();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-8">
        <div className="flex items-center gap-3 text-sm font-semibold text-[var(--text-heading)]">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading Dealer Connect…</span>
        </div>
      </div>
    );
  }

  const dealerProfile = ecosystem?.dealerProfile || null;
  const isApproved = dealerProfile?.status === "APPROVED";

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => navigate("/ecosystem")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-heading)] mb-2 cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Back to Business Ecosystem</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-heading)]">Dealer Connect</h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Partner Portal for Retail Store Owners &amp; Hardware Store Owners
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-[var(--radius-control)] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs sm:text-sm font-medium">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3.5 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] text-xs sm:text-sm font-medium">
          {success}
        </div>
      )}

      {/* Pending / Suspended Gate */}
      {dealerProfile?.status === "PENDING" && (
        <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[var(--text-heading)] font-bold text-base">
            <Clock size={20} />
            <span>Dealer Application Pending Admin Approval</span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Your application for <strong>{dealerProfile.businessName}</strong> (
            {dealerProfile.partnerCategory === "HARDWARE_STORE_OWNER" ? "Hardware Store Owner" : "Retail Store Owner"}) is under review.
            Approved-only Dealer Dashboard features will unlock automatically once an administrator approves your application.
          </p>
        </div>
      )}

      {dealerProfile?.status === "SUSPENDED" && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-[var(--radius-panel)] p-6 space-y-2">
          <div className="flex items-center gap-2 text-[#DC2626] font-bold text-base">
            <AlertTriangle size={20} />
            <span>Dealer Connect Access Suspended</span>
          </div>
          <p className="text-xs sm:text-sm text-[#DC2626]">
            Your partner access is currently suspended. Please contact partner support at partners@bilzet.in.
          </p>
        </div>
      )}

      {/* Registration / Resubmission Form */}
      {(!dealerProfile || dealerProfile.status === "REJECTED") && (
        <form
          onSubmit={handleApply}
          className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-5 sm:p-6 space-y-4"
        >
          {dealerProfile?.status === "REJECTED" && (
            <div className="p-3 rounded-[var(--radius-control)] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs font-semibold">
              Previous application was rejected: {dealerProfile.rejectionReason || "Please review details and resubmit."}
            </div>
          )}

          <div>
            <h2 className="text-base font-bold text-[var(--text-heading)]">Partner Registration</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Select your partner category and submit your store details for admin verification.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ALLOWED_PARTNER_CATEGORIES.map((cat) => (
              <button
                key={cat.code}
                type="button"
                onClick={() => setForm({ ...form, partnerCategory: cat.code })}
                className={`p-4 rounded-[var(--radius-control)] border text-left transition cursor-pointer ${
                  form.partnerCategory === cat.code
                    ? "bg-[var(--light-green)] border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                    : "bg-[var(--canvas)] border-[var(--border)] text-[var(--text-heading)]"
                }`}
              >
                <div className="font-bold text-sm">{cat.label}</div>
                <div className="text-[11px] opacity-80 mt-0.5">
                  {cat.code === "RETAIL_STORE_OWNER"
                    ? "Retail stores, supermarkets & consumer merchants"
                    : "Hardware, electrical & POS equipment partners"}
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Owner Name *</label>
              <input
                required
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Store / Business Name *</label>
              <input
                required
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Mobile Number *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">City</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">State</label>
              <input
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">GSTIN (Optional)</label>
              <input
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-[var(--radius-control)] bg-[var(--ink)] hover:bg-[var(--ink-hover)] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              <span>{dealerProfile?.status === "REJECTED" ? "Resubmit Dealer Application" : "Submit Dealer Application"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Approved Dealer Dashboard */}
      {isApproved && dashboard && (
        <div className="space-y-6">
          {/* Partner Profile & Referral Link */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-heading)]">
                <Store size={16} />
                <span>Partner Profile</span>
              </div>
              <div className="text-xs text-[var(--text-secondary)] space-y-1">
                <div>Business: <strong className="text-[var(--text-heading)]">{dashboard.profile.businessName}</strong></div>
                <div>Category: <strong className="text-[var(--text-heading)]">{dashboard.profile.partnerCategory === "HARDWARE_STORE_OWNER" ? "Hardware Store Owner" : "Retail Store Owner"}</strong></div>
                <div>Commission Rate: <strong className="text-[var(--brand-green-text)]">{dashboard.profile.commissionRate}%</strong></div>
                <div>Partner Code: <code className="bg-[var(--canvas)] px-1.5 py-0.5 rounded font-bold">{dashboard.profile.partnerCode}</code></div>
              </div>
            </div>

            <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-3">
              <div className="text-sm font-bold text-[var(--text-heading)]">Your Referral Link</div>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={`${window.location.origin}${dashboard.referralLink}`}
                  className="flex-1 px-3 py-2 text-xs border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(`${window.location.origin}${dashboard.referralLink}`);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="px-3.5 py-2 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <LifeBuoy size={14} />
                <span>Partner Support: {dashboard.support.email} · {dashboard.support.sla}</span>
              </div>
            </div>
          </div>

          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]"><Users size={14} /> Referred Customers</div>
              <div className="text-xl font-bold text-[var(--text-heading)] mt-1">{dashboard.summary.totalReferrals}</div>
            </div>
            <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]"><Building2 size={14} /> Business Registrations</div>
              <div className="text-xl font-bold text-[var(--text-heading)] mt-1">{dashboard.summary.businessRegistrations}</div>
            </div>
            <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]"><CreditCard size={14} /> Active Subscriptions</div>
              <div className="text-xl font-bold text-[var(--text-heading)] mt-1">{dashboard.summary.activeSubscriptions}</div>
            </div>
            <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4">
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]"><Wallet size={14} /> Available Commission</div>
              <div className="text-xl font-bold text-[var(--brand-green-text)] mt-1">₹{dashboard.summary.availableBalance.toFixed(2)}</div>
            </div>
          </div>

          {/* Record Referral & Request Payout Forms */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form onSubmit={handleAddReferral} className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-3 text-xs">
              <div className="font-bold text-sm text-[var(--text-heading)]">Refer a Customer / Business</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Customer Name *"
                  value={refForm.customerName}
                  onChange={(e) => setRefForm({ ...refForm, customerName: e.target.value })}
                  className="px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
                />
                <input
                  required
                  type="email"
                  placeholder="Customer Email *"
                  value={refForm.referredEmail}
                  onChange={(e) => setRefForm({ ...refForm, referredEmail: e.target.value })}
                  className="px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
                />
                <input
                  placeholder="Phone Number"
                  value={refForm.referredPhone}
                  onChange={(e) => setRefForm({ ...refForm, referredPhone: e.target.value })}
                  className="px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
                />
                <input
                  placeholder="Business Name"
                  value={refForm.businessName}
                  onChange={(e) => setRefForm({ ...refForm, businessName: e.target.value })}
                  className="px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-[var(--radius-control)] bg-[var(--ink)] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Referral</span>
              </button>
            </form>

            <form onSubmit={handlePayoutRequest} className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-3 text-xs">
              <div className="font-bold text-sm text-[var(--text-heading)]">Request Commission Payout</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="Amount (₹) *"
                  value={payoutForm.amount}
                  onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })}
                  className="px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
                />
                <select
                  value={payoutForm.paymentMethod}
                  onChange={(e) => setPayoutForm({ ...payoutForm, paymentMethod: e.target.value })}
                  className="px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
                >
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                </select>
                <input
                  required
                  placeholder="UPI ID / Account *"
                  value={payoutForm.payoutDetails}
                  onChange={(e) => setPayoutForm({ ...payoutForm, payoutDetails: e.target.value })}
                  className="px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Wallet size={14} />
                <span>Request Payout</span>
              </button>
            </form>
          </div>

          {/* Referral History & Commission Tracking */}
          <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-heading)]">
              <History size={16} />
              <span>Referral History &amp; Subscription Tracking</span>
            </div>
            {dashboard.referrals.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No referrals recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                      <th className="py-2 pr-3">Customer</th>
                      <th className="py-2 pr-3">Email</th>
                      <th className="py-2 pr-3">Business</th>
                      <th className="py-2 pr-3">Plan</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.referrals.map((r) => (
                      <tr key={r.id} className="border-b border-[var(--border)]/60">
                        <td className="py-2 pr-3 font-semibold text-[var(--text-heading)]">{r.customerName}</td>
                        <td className="py-2 pr-3 text-[var(--text-secondary)]">{r.referredEmail}</td>
                        <td className="py-2 pr-3">{r.businessName || "—"}</td>
                        <td className="py-2 pr-3">{r.subscriptionPlan}</td>
                        <td className="py-2 font-semibold">{r.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payout Requests History */}
          <div className="bg-[var(--paper)] border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-3">
            <div className="text-sm font-bold text-[var(--text-heading)]">Commission &amp; Payout History</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="font-semibold text-[var(--text-secondary)] mb-2">Commissions ({dashboard.commissions.length})</div>
                {dashboard.commissions.length === 0 ? (
                  <p className="text-[var(--text-secondary)]">No commission records yet.</p>
                ) : (
                  <div className="space-y-2">
                    {dashboard.commissions.map((c) => (
                      <div key={c.id} className="p-2.5 rounded-lg bg-[var(--canvas)] border border-[var(--border)] flex justify-between">
                        <span>{c.subscriptionPlan} ({c.commissionRate}%)</span>
                        <span className="font-bold">₹{c.amount.toFixed(2)} · {c.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <div className="font-semibold text-[var(--text-secondary)] mb-2">Payouts ({dashboard.payouts.length})</div>
                {dashboard.payouts.length === 0 ? (
                  <p className="text-[var(--text-secondary)]">No payout requests yet.</p>
                ) : (
                  <div className="space-y-2">
                    {dashboard.payouts.map((p) => (
                      <div key={p.id} className="p-2.5 rounded-lg bg-[var(--canvas)] border border-[var(--border)] flex justify-between">
                        <span>{p.paymentMethod}: {p.payoutDetails}</span>
                        <span className="font-bold">₹{p.amount.toFixed(2)} · {p.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
