import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2, CheckCircle2, XCircle, PauseCircle, PlayCircle, RefreshCw, MessageSquare, HelpCircle } from "lucide-react";
import { superAdminApi, supportApi } from "../../api";
import { apiError } from "../../api/http";

export default function EcosystemAdminTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedDealerId = searchParams.get("dealerId") || "";
  const [data, setData] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadOverview() {
    setLoading(true);
    setError("");
    try {
      const [res, tRes] = await Promise.all([
        superAdminApi.getEcosystemOverview(),
        supportApi.adminListTickets().catch(() => ({ tickets: [] })),
      ]);
      setData(res);
      setTickets(tRes?.tickets || []);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  async function handleReviewBusiness(id, status) {
    let rejectionReason = "";
    let additionalInfoRequest = "";
    if (status === "REJECTED") {
      rejectionReason = window.prompt("Enter rejection reason for Business application:") || "";
      if (!rejectionReason.trim()) return;
    } else if (status === "ADDITIONAL_INFORMATION_REQUIRED") {
      additionalInfoRequest = window.prompt("Specify additional information required:") || "";
      if (!additionalInfoRequest.trim()) return;
    }
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await superAdminApi.reviewBusinessApplication(id, { status, rejectionReason, additionalInfoRequest });
      setNotice(`Business application updated to ${status}.`);
      await loadOverview();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleReplyTicket(ticketId) {
    const message = window.prompt("Enter reply to user:") || "";
    if (!message.trim()) return;
    setBusyId(ticketId);
    setError("");
    try {
      await supportApi.reply(ticketId, { message });
      setNotice("Support reply sent.");
      await loadOverview();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleResolveTicket(ticketId, status) {
    setBusyId(ticketId);
    setError("");
    try {
      await supportApi.adminUpdateTicket(ticketId, { status });
      setNotice(`Ticket marked ${status}.`);
      await loadOverview();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleReviewCa(id, status) {
    let rejectionReason = "";
    if (status === "REJECTED") {
      rejectionReason = window.prompt("Enter rejection reason for CA application:") || "";
      if (!rejectionReason.trim()) return;
    }
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await superAdminApi.reviewCaApplication(id, { status, rejectionReason });
      setNotice(`CA application updated to ${status}.`);
      await loadOverview();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleReviewDealer(id, status) {
    let rejectionReason = "";
    let additionalInfoRequest = "";
    if (status === "REJECTED") {
      rejectionReason = window.prompt("Enter rejection reason for Dealer application:") || "";
      if (!rejectionReason.trim()) return;
    } else if (status === "ADDITIONAL_INFORMATION_REQUIRED") {
      additionalInfoRequest = window.prompt("Specify additional information required from Dealer:") || "";
      if (!additionalInfoRequest.trim()) return;
    }
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await superAdminApi.reviewDealerApplication(id, { status, rejectionReason, additionalInfoRequest });
      setNotice(`Dealer application updated to ${status}.`);
      await loadOverview();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleToggleCategory(cat) {
    setBusyId(cat.id);
    setError("");
    try {
      await superAdminApi.updatePartnerCategory(cat.id, { isActive: !cat.isActive });
      setNotice(`Updated partner category "${cat.label}".`);
      await loadOverview();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  async function handlePayoutAction(id, status) {
    setBusyId(id);
    setError("");
    try {
      await superAdminApi.processPartnerPayout(id, { status });
      setNotice(`Payout marked as ${status}.`);
      await loadOverview();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center gap-2 text-xs font-semibold text-[var(--text-heading)]">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading Ecosystem &amp; Partner Management…</span>
      </div>
    );
  }

  const businesses = data?.businesses || [];
  const businessApps = data?.businessApplications || [];
  const caApps = data?.caApplications || [];
  const dealerApps = data?.dealerApplications || [];
  const categories = data?.partnerCategories || [];
  const referrals = data?.referrals || [];
  const commissions = data?.commissions || [];
  const payouts = data?.payouts || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-[var(--text-heading)]">Business Ecosystem &amp; Partner Management</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Review business registrations, CA Connect &amp; Dealer Connect applications, partner categories, referrals, commissions, and payouts.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="px-3 py-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw size={13} />
          <span>Refresh</span>
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs font-medium">{error}</div>}
      {notice && <div className="p-3 rounded-lg bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] text-xs font-medium">{notice}</div>}

      {/* Business Registration Applications */}
      <div className="bg-white border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-3">
        <h3 className="text-sm font-bold text-[var(--text-heading)]">Business Registration Applications ({businessApps.length})</h3>
        {businessApps.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">No pending business registration applications.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                  <th className="py-2 pr-3">Ref &amp; Business</th>
                  <th className="py-2 pr-3">Owner</th>
                  <th className="py-2 pr-3">Plan / GSTIN</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {businessApps.map((app) => (
                  <tr key={app.id} className="border-b border-[var(--border)]/60">
                    <td className="py-2 pr-3 font-semibold text-[var(--text-heading)]">{app.applicationRef} · {app.businessName}</td>
                    <td className="py-2 pr-3">{app.ownerName} ({app.ownerEmail})</td>
                    <td className="py-2 pr-3">{app.subscriptionPlan} · {app.gstin || "No GSTIN"}</td>
                    <td className="py-2 pr-3 font-bold">{app.status}</td>
                    <td className="py-2 flex flex-wrap gap-1.5">
                      {app.status !== "APPROVED" && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === app.id}
                            onClick={() => handleReviewBusiness(app.id, "APPROVED")}
                            className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 size={12} /> Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === app.id}
                            onClick={() => handleReviewBusiness(app.id, "ADDITIONAL_INFORMATION_REQUIRED")}
                            className="px-2.5 py-1 rounded bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-heading)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <HelpCircle size={12} /> Request Info
                          </button>
                          <button
                            type="button"
                            disabled={busyId === app.id}
                            onClick={() => handleReviewBusiness(app.id, "REJECTED")}
                            className="px-2.5 py-1 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle size={12} /> Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CA Applications */}
      <div className="bg-white border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-3">
        <h3 className="text-sm font-bold text-[var(--text-heading)]">CA Connect Applications ({caApps.length})</h3>
        {caApps.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">No CA applications submitted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                  <th className="py-2 pr-3">Name &amp; Firm</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">ICAI / Reg No</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {caApps.map((ca) => (
                  <tr key={ca.id} className="border-b border-[var(--border)]/60">
                    <td className="py-2 pr-3 font-semibold text-[var(--text-heading)]">{ca.fullName} · {ca.firmName}</td>
                    <td className="py-2 pr-3">{ca.email}</td>
                    <td className="py-2 pr-3">{ca.icaiMembershipNo}</td>
                    <td className="py-2 pr-3 font-bold">{ca.status}</td>
                    <td className="py-2 flex flex-wrap gap-1.5">
                      {ca.status !== "APPROVED" && (
                        <button
                          type="button"
                          disabled={busyId === ca.id}
                          onClick={() => handleReviewCa(ca.id, "APPROVED")}
                          className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 size={12} /> Approve
                        </button>
                      )}
                      {ca.status !== "REJECTED" && (
                        <button
                          type="button"
                          disabled={busyId === ca.id}
                          onClick={() => handleReviewCa(ca.id, "REJECTED")}
                          className="px-2.5 py-1 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle size={12} /> Reject
                        </button>
                      )}
                      {ca.status === "APPROVED" ? (
                        <button
                          type="button"
                          disabled={busyId === ca.id}
                          onClick={() => handleReviewCa(ca.id, "SUSPENDED")}
                          className="px-2.5 py-1 rounded bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-heading)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <PauseCircle size={12} /> Suspend
                        </button>
                      ) : ca.status === "SUSPENDED" ? (
                        <button
                          type="button"
                          disabled={busyId === ca.id}
                          onClick={() => handleReviewCa(ca.id, "APPROVED")}
                          className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <PlayCircle size={12} /> Reactivate
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dealer Applications */}
      <div className="bg-white border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-3">
        <h3 className="text-sm font-bold text-[var(--text-heading)]">Dealer Connect Applications ({dealerApps.length})</h3>
        {selectedDealerId && (() => {
          const selectedDealer = dealerApps.find((item) => item.id === selectedDealerId);
          if (!selectedDealer) return null;
          return (
            <div className="p-4 rounded-[var(--radius-control)] bg-[var(--canvas)] border-2 border-[var(--ink)]/30 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Selected Dealer Application</p>
                  <h4 className="text-sm font-bold text-[var(--text-heading)]">
                    {selectedDealer.businessName} · {selectedDealer.ownerName}
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Ref: <span className="font-mono font-semibold">{selectedDealer.partnerCode}</span> · Category:{" "}
                    {selectedDealer.partnerCategory === "HARDWARE_STORE_OWNER" ? "Hardware Store Owner" : "Retail Store Owner"} · Status:{" "}
                    <span className="font-bold">{selectedDealer.status}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.delete("dealerId");
                    setSearchParams(next);
                  }}
                  className="text-xs font-semibold text-[var(--text-secondary)] hover:underline cursor-pointer"
                >
                  Clear selection
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-[var(--text-secondary)]">
                <div><strong>Email:</strong> {selectedDealer.email}</div>
                <div><strong>Phone:</strong> {selectedDealer.phone}</div>
                <div><strong>GSTIN:</strong> {selectedDealer.gstin || "N/A"}</div>
                <div><strong>Location:</strong> {[selectedDealer.city, selectedDealer.district, selectedDealer.state].filter(Boolean).join(", ") || "N/A"}</div>
                <div><strong>Submitted:</strong> {selectedDealer.createdAt ? new Date(selectedDealer.createdAt).toLocaleString() : "N/A"}</div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {selectedDealer.status !== "APPROVED" && (
                  <button
                    type="button"
                    disabled={busyId === selectedDealer.id}
                    onClick={() => handleReviewDealer(selectedDealer.id, "APPROVED")}
                    className="px-3 py-1.5 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 size={13} /> Approve
                  </button>
                )}
                {selectedDealer.status !== "REJECTED" && (
                  <button
                    type="button"
                    disabled={busyId === selectedDealer.id}
                    onClick={() => handleReviewDealer(selectedDealer.id, "REJECTED")}
                    className="px-3 py-1.5 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle size={13} /> Reject
                  </button>
                )}
                {selectedDealer.status === "PENDING" && (
                  <button
                    type="button"
                    disabled={busyId === selectedDealer.id}
                    onClick={() => handleReviewDealer(selectedDealer.id, "ADDITIONAL_INFORMATION_REQUIRED")}
                    className="px-3 py-1.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <HelpCircle size={13} /> Request Info
                  </button>
                )}
              </div>
            </div>
          );
        })()}
        {dealerApps.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">No Dealer applications submitted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                  <th className="py-2 pr-3">Owner &amp; Business</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {dealerApps.map((d) => (
                  <tr key={d.id} className="border-b border-[var(--border)]/60">
                    <td className="py-2 pr-3 font-semibold text-[var(--text-heading)]">{d.ownerName} · {d.businessName}</td>
                    <td className="py-2 pr-3">{d.partnerCategory === "HARDWARE_STORE_OWNER" ? "Hardware Store Owner" : "Retail Store Owner"}</td>
                    <td className="py-2 pr-3">{d.email}</td>
                    <td className="py-2 pr-3 font-bold">{d.status}</td>
                    <td className="py-2 flex flex-wrap gap-1.5">
                      {d.status !== "APPROVED" && (
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleReviewDealer(d.id, "APPROVED")}
                          className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 size={12} /> Approve
                        </button>
                      )}
                      {d.status !== "REJECTED" && (
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleReviewDealer(d.id, "REJECTED")}
                          className="px-2.5 py-1 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle size={12} /> Reject
                        </button>
                      )}
                      {d.status === "PENDING" && (
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleReviewDealer(d.id, "ADDITIONAL_INFORMATION_REQUIRED")}
                          className="px-2.5 py-1 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <HelpCircle size={12} /> Request Info
                        </button>
                      )}
                      {d.status === "APPROVED" ? (
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleReviewDealer(d.id, "SUSPENDED")}
                          className="px-2.5 py-1 rounded bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-heading)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <PauseCircle size={12} /> Suspend
                        </button>
                      ) : d.status === "SUSPENDED" ? (
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleReviewDealer(d.id, "APPROVED")}
                          className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <PlayCircle size={12} /> Reactivate
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Partner Categories & Business Registrations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--text-heading)]">Partner Categories</h3>
          <div className="space-y-2 text-xs">
            {categories.map((cat) => (
              <div key={cat.id} className="p-3 rounded-lg bg-[var(--canvas)] border border-[var(--border)] flex items-center justify-between">
                <div>
                  <div className="font-bold text-[var(--text-heading)]">{cat.label}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">Default Commission: {cat.defaultCommissionRate}%</div>
                </div>
                <button
                  type="button"
                  disabled={busyId === cat.id}
                  onClick={() => handleToggleCategory(cat)}
                  className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                    cat.isActive
                      ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                      : "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]"
                  }`}
                >
                  {cat.isActive ? "Active" : "Inactive"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--text-heading)]">Business Registrations ({businesses.length})</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
            {businesses.map((b) => (
              <div key={b.id} className="p-3 rounded-lg bg-[var(--canvas)] border border-[var(--border)]">
                <div className="font-bold text-[var(--text-heading)]">{b.name}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Owner: {b.owner?.name || "—"} ({b.owner?.email || "—"}) · Plan: {b.subscriptions?.[0]?.planTier || "FREE"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Referrals, Commissions & Payout Requests */}
      <div className="bg-white border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-3 text-xs">
        <h3 className="text-sm font-bold text-[var(--text-heading)]">
          Partner Referrals ({referrals.length}) · Commissions ({commissions.length}) · Payout Requests ({payouts.length})
        </h3>
        {payouts.length === 0 ? (
          <p className="text-[var(--text-secondary)]">No partner payout requests pending.</p>
        ) : (
          <div className="space-y-2">
            {payouts.map((p) => (
              <div key={p.id} className="p-3 rounded-lg bg-[var(--canvas)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[var(--text-heading)]">{p.dealerProfile?.businessName}</span>
                  {" · "}₹{p.amount.toFixed(2)} ({p.paymentMethod}: {p.payoutDetails}) · <strong>{p.status}</strong>
                </div>
                {p.status === "REQUESTED" && (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handlePayoutAction(p.id, "PAID")}
                      className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold cursor-pointer"
                    >
                      Mark Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePayoutAction(p.id, "REJECTED")}
                      className="px-2.5 py-1 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Super Admin Communication & Support Center */}
      <div className="bg-white border border-[var(--border)] rounded-[var(--radius-panel)] p-5 space-y-3 text-xs">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-heading)]">
          <MessageSquare size={16} />
          <span>Support Communication Center ({tickets.length})</span>
        </div>
        {tickets.length === 0 ? (
          <p className="text-[var(--text-secondary)]">No support tickets found.</p>
        ) : (
          <div className="space-y-2">
            {tickets.map((t) => (
              <div key={t.id} className="p-3 rounded-lg bg-[var(--canvas)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[var(--text-heading)]">{t.ticketRef} · {t.subject}</span>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {t.user?.email || "User"} ({t.workspaceRole}) · Priority: {t.priority} · Status: <strong>{t.status}</strong>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={busyId === t.id}
                    onClick={() => handleReplyTicket(t.id)}
                    className="px-2.5 py-1 rounded bg-[var(--ink)] text-white font-semibold cursor-pointer"
                  >
                    Reply
                  </button>
                  {t.status !== "RESOLVED" && (
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={() => handleResolveTicket(t.id, "RESOLVED")}
                      className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold cursor-pointer"
                    >
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
