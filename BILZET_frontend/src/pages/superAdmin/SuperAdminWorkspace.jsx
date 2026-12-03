import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  LayoutDashboard,
  BarChart3,
  Users,
  Building2,
  Briefcase,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  HelpCircle,
  CreditCard,
  Receipt,
  Coins,
  Wallet,
  Bell,
  LifeBuoy,
  MessageSquare,
  Shield,
  History,
  Key,
  Sliders,
  Search,
  RefreshCw,
  Loader2,
  PauseCircle,
  PlayCircle,
  Eye,
  X,
} from "lucide-react";
import { superAdminApi, supportApi, notificationApi } from "../../api";
import { apiError } from "../../api/http";
import Admin from "../Admin";
import SuperAdminSettings from "./SuperAdminSettings";

const STATUS_CLASS = {
  APPROVED: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]",
  ACTIVE: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]",
  PAID: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]",
  PENDING: "bg-[#F7F8F7] border border-[var(--border)] text-[var(--text-heading)]",
  OPEN: "bg-[#F7F8F7] border border-[var(--border)] text-[var(--text-heading)]",
  REJECTED: "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]",
  FAILED: "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]",
  SUSPENDED: "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]",
  ADDITIONAL_INFORMATION_REQUIRED: "bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309]",
};

function StatusBadge({ status }) {
  const s = String(status || "PENDING").toUpperCase();
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${STATUS_CLASS[s] || STATUS_CLASS.PENDING}`}>
      {s.replace(/_/g, " ")}
    </span>
  );
}

function StatCard({ label, value, sub, icon: Icon }) {
  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 flex items-start justify-between gap-3">
      <div>
        <p className="text-[11px] font-medium text-[var(--text-secondary)]">{label}</p>
        <p className="text-xl font-bold text-[var(--text-heading)] mt-1 tabular-nums">{value}</p>
        {sub && <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{sub}</p>}
      </div>
      {Icon && (
        <div className="w-8 h-8 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] flex items-center justify-center shrink-0">
          <Icon size={15} />
        </div>
      )}
    </div>
  );
}

export default function SuperAdminWorkspace() {
  const location = useLocation();
  const navigate = useNavigate();
  const { section, subSection } = useParams();
  const [searchParams] = useSearchParams();

  // Resolve active module from route path or legacy ?tab= query
  const activeModule = useMemo(() => {
    const tabParam = searchParams.get("tab");
    if (location.pathname === "/admin" && tabParam) {
      if (tabParam === "ecosystem") return "approvals";
      if (tabParam === "users") return "users";
      if (tabParam === "vault") return "vault";
      if (tabParam === "referrals") return "commissions";
    }
    if (!section || section === "dashboard") return "dashboard";
    if (section === "approvals") return "approvals";
    return section;
  }, [location.pathname, section, searchParams]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  // Data states
  const [dashboard, setDashboard] = useState(null);
  const [ecosystem, setEcosystem] = useState(null);
  const [users, setUsers] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [payments, setPayments] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Filters
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("");
  const [userMembershipFilter, setUserMembershipFilter] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState("");
  const [bizSearch, setBizSearch] = useState("");
  const [bizStatusFilter, setBizStatusFilter] = useState("");
  const [approvalTab, setApprovalTab] = useState(subSection || (searchParams.get("dealerId") ? "dealer" : "all"));
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [ticketSearch, setTicketSearch] = useState("");
  const [ticketStatusFilter, setTicketStatusFilter] = useState("");

  useEffect(() => {
    if (subSection && ["all", "business", "dealer", "ca"].includes(subSection)) {
      setApprovalTab(subSection);
    } else if (searchParams.get("dealerId")) {
      setApprovalTab("dealer");
    }
  }, [subSection, searchParams]);

  const loadModuleData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (activeModule === "dashboard" || activeModule === "analytics") {
        const [dashRes, ecoRes] = await Promise.all([
          superAdminApi.getPlatformDashboard(),
          superAdminApi.getEcosystemOverview(),
        ]);
        setDashboard(dashRes?.data || dashRes);
        setEcosystem(ecoRes?.data || ecoRes);
      } else if (activeModule === "users" || activeModule === "roles") {
        const res = await superAdminApi.getUsers({
          search: userSearch,
          role: userRoleFilter,
          membership: userMembershipFilter,
          status: userStatusFilter,
          limit: 50,
        });
        setUsers(res?.users || res?.data?.users || []);
      } else if (activeModule === "businesses") {
        const res = await superAdminApi.getBusinesses({
          search: bizSearch,
          status: bizStatusFilter,
        });
        setBusinesses(res?.businesses || res?.data?.businesses || []);
      } else if (["dealers", "cas", "approvals", "commissions", "payouts"].includes(activeModule)) {
        const res = await superAdminApi.getEcosystemOverview();
        setEcosystem(res?.data || res);
      } else if (activeModule === "subscriptions") {
        const res = await superAdminApi.getSubscriptions();
        setSubscriptions(res?.subscriptions || res?.data?.subscriptions || []);
      } else if (activeModule === "payments") {
        const res = await superAdminApi.getPayments();
        setPayments(res?.payments || res?.data?.payments || []);
      } else if (activeModule === "audit-logs") {
        const res = await superAdminApi.getAuditLogs({ limit: 100 });
        setAuditLogs(res?.logs || res?.data?.logs || []);
      } else if (activeModule === "support" || activeModule === "communication") {
        const res = await supportApi.adminListTickets();
        setTickets(res?.tickets || res?.data?.tickets || []);
      } else if (activeModule === "notifications") {
        const res = await notificationApi.list({ limit: 50 });
        setNotifications(res?.notifications || res?.data?.notifications || []);
      }
    } catch (err) {
      setError(apiError(err) || "Failed to load platform data.");
    } finally {
      setLoading(false);
    }
  }, [activeModule, userSearch, userRoleFilter, userMembershipFilter, userStatusFilter, bizSearch, bizStatusFilter]);

  useEffect(() => {
    if (!["vault", "settings"].includes(activeModule)) {
      loadModuleData();
    } else {
      setLoading(false);
    }
  }, [activeModule, loadModuleData]);

  // Review helpers
  async function reviewApplication(kind, id, status) {
    let rejectionReason = "";
    let additionalInfoRequest = "";
    if (status === "REJECTED") {
      rejectionReason = window.prompt(`Enter rejection reason for ${kind} application:`) || "";
      if (!rejectionReason.trim()) return;
    } else if (status === "ADDITIONAL_INFORMATION_REQUIRED") {
      additionalInfoRequest = window.prompt(`Specify additional information required:`) || "";
      if (!additionalInfoRequest.trim()) return;
    }
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      if (kind === "business") {
        await superAdminApi.reviewBusinessApplication(id, { status, rejectionReason, additionalInfoRequest });
      } else if (kind === "dealer") {
        await superAdminApi.reviewDealerApplication(id, { status, rejectionReason, additionalInfoRequest });
      } else {
        await superAdminApi.reviewCaApplication(id, { status, rejectionReason, additionalInfoRequest });
      }
      setNotice(`${kind.toUpperCase()} application marked ${status}.`);
      await loadModuleData();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  async function toggleUserStatus(u) {
    setBusyId(u.id);
    setError("");
    try {
      await superAdminApi.updateUserStatus(u.id, !u.isActive);
      setNotice(`User ${u.email} ${!u.isActive ? "reactivated" : "suspended"}.`);
      await loadModuleData();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  async function changeUserRole(u) {
    const nextRole = window.prompt("Enter new workspace role (NONE, STAFF, CASHIER, MANAGER, CA, ADMIN, OWNER, DEALER):", u.role) || "";
    if (!nextRole.trim() || nextRole.trim().toUpperCase() === u.role) return;
    const reason = window.prompt("Enter mandatory audit reason for role change:") || "";
    if (!reason.trim()) return;
    setBusyId(u.id);
    setError("");
    try {
      await superAdminApi.updateUserRole(u.id, { role: nextRole.trim().toUpperCase(), reason: reason.trim() });
      setNotice(`Role updated for ${u.email}.`);
      await loadModuleData();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  async function toggleBusinessStatus(b) {
    const nextActive = b.accountStatus !== "ACTIVE";
    const reason = window.prompt(`Enter reason to ${nextActive ? "reactivate" : "suspend"} ${b.name}:`) || "";
    if (!reason.trim()) return;
    setBusyId(b.id);
    setError("");
    try {
      await superAdminApi.updateBusinessStatus(b.id, { isActive: nextActive, reason: reason.trim() });
      setNotice(`Business ${b.name} ${nextActive ? "reactivated" : "suspended"}.`);
      await loadModuleData();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleCommissionAction(id, status) {
    setBusyId(id);
    setError("");
    try {
      await superAdminApi.updatePartnerCommissionStatus(id, { status });
      setNotice(`Commission marked ${status}.`);
      await loadModuleData();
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
      setNotice(`Payout marked ${status}.`);
      await loadModuleData();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleTicketReply(ticketId) {
    const message = window.prompt("Enter reply to user:") || "";
    if (!message.trim()) return;
    setBusyId(ticketId);
    setError("");
    try {
      await supportApi.reply(ticketId, { message: message.trim() });
      setNotice("Reply sent.");
      await loadModuleData();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleTicketStatus(ticketId, status) {
    setBusyId(ticketId);
    setError("");
    try {
      await supportApi.adminUpdateTicket(ticketId, { status });
      setNotice(`Ticket updated to ${status}.`);
      await loadModuleData();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId("");
    }
  }

  // Reuse existing Vault & Settings components directly
  if (activeModule === "vault") {
    return <Admin forcedTab="vault" />;
  }
  if (activeModule === "settings") {
    return <SuperAdminSettings />;
  }

  const stats = dashboard?.stats || {};
  const subOv = dashboard?.subscriptionOverview || {};
  const finOv = dashboard?.financialOverview || {};
  const bizApps = ecosystem?.businessApplications || [];
  const dealerApps = ecosystem?.dealerApplications || [];
  const caApps = ecosystem?.caApplications || [];
  const commissions = ecosystem?.commissions || [];
  const payouts = ecosystem?.payouts || [];

  return (
    <div className="space-y-5">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[var(--text-heading)] capitalize">
            {activeModule === "dashboard"
              ? "Platform Dashboard"
              : activeModule === "cas"
              ? "CA Management"
              : activeModule === "audit-logs"
              ? "Security & Audit Logs"
              : `${activeModule.replace(/-/g, " ")}`}
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            BILZET Super Admin Platform Control · Real PostgreSQL Data
          </p>
        </div>
        <button
          type="button"
          onClick={loadModuleData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--border)] hover:bg-[var(--canvas)] text-xs font-semibold text-[var(--text-heading)] cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-[var(--radius-control)] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs font-semibold">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] text-xs font-semibold">
          {notice}
        </div>
      )}

      {loading && (
        <div className="p-8 flex items-center justify-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
          <Loader2 size={16} className="animate-spin" />
          <span>Loading platform data…</span>
        </div>
      )}

      {/* ─── PLATFORM DASHBOARD & ANALYTICS ─── */}
      {!loading && (activeModule === "dashboard" || activeModule === "analytics") && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <StatCard label="Total Users" value={stats.totalUsers ?? 0} icon={Users} />
            <StatCard label="Total Businesses" value={stats.totalBusinesses ?? 0} icon={Building2} />
            <StatCard label="Active Businesses" value={stats.activeBusinesses ?? 0} icon={CheckCircle2} />
            <StatCard label="Pending Business Apps" value={stats.pendingBusinessApplications ?? 0} icon={Building2} />
            <StatCard label="Pending Dealer Apps" value={stats.pendingDealerApplications ?? 0} icon={Briefcase} />
            <StatCard label="Pending CA Apps" value={stats.pendingCaApplications ?? 0} icon={ShieldCheck} />
            <StatCard label="Active Subscriptions" value={stats.activeSubscriptions ?? 0} icon={CreditCard} />
            <StatCard label="Total Payments" value={stats.totalPayments ?? 0} sub={`₹${Number(stats.totalPaymentsAmount || 0).toLocaleString("en-IN")}`} icon={Receipt} />
            <StatCard label="Pending Payouts" value={stats.pendingPayouts ?? 0} sub={`₹${Number(stats.pendingPayoutsAmount || 0).toLocaleString("en-IN")}`} icon={Wallet} />
            <StatCard label="Suspended Accounts" value={stats.suspendedAccounts ?? 0} icon={PauseCircle} />
          </div>

          {/* Subscription & Financial Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-3">
              <h3 className="text-sm font-bold text-[var(--text-heading)]">Subscription Overview</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2.5 rounded bg-[var(--canvas)] border border-[var(--border)]"><span className="text-[var(--text-secondary)]">Free</span><div className="text-base font-bold">{subOv.free ?? 0}</div></div>
                <div className="p-2.5 rounded bg-[var(--canvas)] border border-[var(--border)]"><span className="text-[var(--text-secondary)]">Pro</span><div className="text-base font-bold">{subOv.pro ?? 0}</div></div>
                <div className="p-2.5 rounded bg-[var(--canvas)] border border-[var(--border)]"><span className="text-[var(--text-secondary)]">Premium</span><div className="text-base font-bold">{subOv.premium ?? 0}</div></div>
                <div className="p-2.5 rounded bg-[var(--canvas)] border border-[var(--border)]"><span className="text-[var(--text-secondary)]">Expired</span><div className="text-base font-bold">{subOv.expired ?? 0}</div></div>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Payment Status: <strong>{subOv.paidCount ?? 0} Paid</strong> · <strong>{subOv.pendingCount ?? 0} Pending</strong>
              </p>
            </div>

            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-3">
              <h3 className="text-sm font-bold text-[var(--text-heading)]">Financial Overview</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded bg-[var(--canvas)] border border-[var(--border)]"><span className="text-[var(--text-secondary)]">Successful Payments</span><div className="text-base font-bold">{finOv.successfulPayments ?? 0} (₹{Number(finOv.totalPaymentsAmount || 0).toLocaleString("en-IN")})</div></div>
                <div className="p-2.5 rounded bg-[var(--canvas)] border border-[var(--border)]"><span className="text-[var(--text-secondary)]">Failed Payments</span><div className="text-base font-bold">{finOv.failedPayments ?? 0}</div></div>
                <div className="p-2.5 rounded bg-[var(--canvas)] border border-[var(--border)]"><span className="text-[var(--text-secondary)]">Subscription Revenue</span><div className="text-base font-bold">₹{Number(finOv.subscriptionRevenue || 0).toLocaleString("en-IN")}</div></div>
                <div className="p-2.5 rounded bg-[var(--canvas)] border border-[var(--border)]"><span className="text-[var(--text-secondary)]">Approved Commissions</span><div className="text-base font-bold">₹{Number(finOv.approvedCommissionsAmount || 0).toLocaleString("en-IN")}</div></div>
                <div className="p-2.5 rounded bg-[var(--canvas)] border border-[var(--border)]"><span className="text-[var(--text-secondary)]">Pending Payouts</span><div className="text-base font-bold">₹{Number(finOv.pendingPayoutsAmount || 0).toLocaleString("en-IN")}</div></div>
              </div>
            </div>
          </div>

          {/* Pending Approvals & Recent Registrations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--text-heading)]">Pending Approvals</h3>
                <button type="button" onClick={() => navigate("/admin/approvals")} className="text-xs font-semibold text-[var(--brand-green-text)] hover:underline cursor-pointer">
                  Open Approval Center →
                </button>
              </div>
              <div className="space-y-2 text-xs">
                {[
                  ...bizApps.filter((a) => a.status === "PENDING").map((a) => ({ kind: "business", id: a.id, title: a.businessName, sub: `${a.ownerName} · ${a.email}`, date: a.createdAt })),
                  ...dealerApps.filter((a) => a.status === "PENDING").map((a) => ({ kind: "dealer", id: a.id, title: a.businessName, sub: `${a.ownerName} · Dealer (${a.partnerCategory})`, date: a.createdAt })),
                  ...caApps.filter((a) => a.status === "PENDING").map((a) => ({ kind: "ca", id: a.id, title: a.firmName, sub: `${a.fullName} · CA (${a.icaiMembershipNo})`, date: a.createdAt })),
                ].slice(0, 8).map((item) => (
                  <div key={`${item.kind}-${item.id}`} className="p-2.5 rounded bg-[var(--canvas)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[var(--text-heading)]">{item.title} <span className="uppercase text-[10px] text-[var(--text-muted)]">({item.kind})</span></p>
                      <p className="text-[11px] text-[var(--text-secondary)]">{item.sub}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button type="button" disabled={busyId === item.id} onClick={() => reviewApplication(item.kind, item.id, "APPROVED")} className="px-2 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold cursor-pointer">Approve</button>
                      <button type="button" disabled={busyId === item.id} onClick={() => reviewApplication(item.kind, item.id, "REJECTED")} className="px-2 py-1 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] font-semibold cursor-pointer">Reject</button>
                    </div>
                  </div>
                ))}
                {bizApps.filter((a) => a.status === "PENDING").length + dealerApps.filter((a) => a.status === "PENDING").length + caApps.filter((a) => a.status === "PENDING").length === 0 && (
                  <p className="text-[var(--text-secondary)] py-4 text-center">No pending applications.</p>
                )}
              </div>
            </div>

            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-3">
              <h3 className="text-sm font-bold text-[var(--text-heading)]">Platform Activity (Audit Logs)</h3>
              <div className="space-y-2 text-xs max-h-72 overflow-y-auto">
                {(dashboard?.platformActivity || []).map((log) => (
                  <div key={log.id} className="p-2 rounded bg-[var(--canvas)] border border-[var(--border)] flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[var(--text-heading)]">{log.action}</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">{log.user?.email || "System"} · {log.entityType}</p>
                    </div>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">{new Date(log.createdAt).toLocaleString()}</span>
                  </div>
                ))}
                {(dashboard?.platformActivity || []).length === 0 && (
                  <p className="text-[var(--text-secondary)] py-4 text-center">No recent audit logs.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── USER MANAGEMENT & ROLES ─── */}
      {!loading && (activeModule === "users" || activeModule === "roles") && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={14} className="absolute left-2.5 top-2.5 text-[var(--text-muted)]" />
              <input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search name, email, phone..." className="w-full pl-8 pr-3 py-1.5 rounded border border-[var(--border)] text-xs" />
            </div>
            <select value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)} className="px-2.5 py-1.5 rounded border border-[var(--border)] text-xs">
              <option value="">All Roles</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              <option value="ADMIN">ADMIN</option>
              <option value="CA">CA</option>
              <option value="DEALER">DEALER</option>
              <option value="MANAGER">MANAGER</option>
              <option value="CASHIER">CASHIER</option>
              <option value="STAFF">STAFF</option>
              <option value="NONE">NONE</option>
            </select>
            <select value={userMembershipFilter} onChange={(e) => setUserMembershipFilter(e.target.value)} className="px-2.5 py-1.5 rounded border border-[var(--border)] text-xs">
              <option value="">All Memberships</option>
              <option value="owner">Business Owners</option>
              <option value="member">Workspace Members</option>
              <option value="ca">CA Profiles</option>
              <option value="dealer">Dealer Profiles</option>
              <option value="unassigned">Unassigned</option>
            </select>
            <select value={userStatusFilter} onChange={(e) => setUserStatusFilter(e.target.value)} className="px-2.5 py-1.5 rounded border border-[var(--border)] text-xs">
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                  <th className="py-2 pr-3">User</th>
                  <th className="py-2 pr-3">Clerk Ref</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Profiles / Memberships</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-[var(--border)]/60">
                    <td className="py-2 pr-3"><div className="font-semibold">{u.name}</div><div className="text-[11px] text-[var(--text-secondary)]">{u.email}</div></td>
                    <td className="py-2 pr-3 font-mono text-[10px]">{u.googleId || "N/A"}</td>
                    <td className="py-2 pr-3 font-bold">{u.role}</td>
                    <td className="py-2 pr-3 text-[11px]">
                      {u.businessMemberships?.length || 0} biz · {u.caProfile ? `CA:${u.caProfile.status}` : "No CA"} · {u.dealerProfile ? `Dealer:${u.dealerProfile.status}` : "No Dealer"}
                    </td>
                    <td className="py-2 pr-3"><StatusBadge status={u.isActive ? "ACTIVE" : "SUSPENDED"} /></td>
                    <td className="py-2 flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => setSelectedUser(u)} className="px-2 py-1 rounded border border-[var(--border)] font-semibold cursor-pointer"><Eye size={12} /></button>
                      {u.role !== "SUPER_ADMIN" && (
                        <>
                          <button type="button" disabled={busyId === u.id} onClick={() => toggleUserStatus(u)} className="px-2 py-1 rounded border border-[var(--border)] font-semibold cursor-pointer">
                            {u.isActive ? "Suspend" : "Reactivate"}
                          </button>
                          <button type="button" disabled={busyId === u.id} onClick={() => changeUserRole(u)} className="px-2 py-1 rounded border border-[var(--border)] font-semibold cursor-pointer">
                            Set Role
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── BUSINESS MANAGEMENT ─── */}
      {!loading && activeModule === "businesses" && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            <input value={bizSearch} onChange={(e) => setBizSearch(e.target.value)} placeholder="Search business name, GSTIN, owner email..." className="flex-1 min-w-[220px] px-3 py-1.5 rounded border border-[var(--border)] text-xs" />
            <select value={bizStatusFilter} onChange={(e) => setBizStatusFilter(e.target.value)} className="px-2.5 py-1.5 rounded border border-[var(--border)] text-xs">
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                  <th className="py-2 pr-3">Business</th>
                  <th className="py-2 pr-3">Owner</th>
                  <th className="py-2 pr-3">GSTIN</th>
                  <th className="py-2 pr-3">Plan</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {businesses.map((b) => (
                  <tr key={b.id} className="border-b border-[var(--border)]/60">
                    <td className="py-2 pr-3"><div className="font-semibold">{b.name}</div><div className="font-mono text-[10px] text-[var(--text-muted)]">{b.id}</div></td>
                    <td className="py-2 pr-3"><div>{b.owner?.name}</div><div className="text-[11px] text-[var(--text-secondary)]">{b.owner?.email}</div></td>
                    <td className="py-2 pr-3 font-mono">{b.gstin || "N/A"}</td>
                    <td className="py-2 pr-3">{b.subscription?.planTier || "FREE"}</td>
                    <td className="py-2 pr-3"><StatusBadge status={b.accountStatus} /></td>
                    <td className="py-2 flex gap-1.5">
                      <button type="button" onClick={() => setSelectedBusiness(b)} className="px-2 py-1 rounded border border-[var(--border)] font-semibold cursor-pointer">Details</button>
                      <button type="button" disabled={busyId === b.id} onClick={() => toggleBusinessStatus(b)} className="px-2 py-1 rounded border border-[var(--border)] font-semibold cursor-pointer">
                        {b.accountStatus === "ACTIVE" ? "Suspend" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── DEALERS / CA / APPROVAL CENTER ─── */}
      {!loading && ["dealers", "cas", "approvals"].includes(activeModule) && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-4">
          {activeModule === "approvals" && (
            <div className="flex flex-wrap gap-1.5 border-b border-[var(--border)] pb-3">
              {[
                { key: "all", label: `All (${bizApps.length + dealerApps.length + caApps.length})` },
                { key: "business", label: `Business (${bizApps.length})` },
                { key: "dealer", label: `Dealer (${dealerApps.length})` },
                { key: "ca", label: `CA (${caApps.length})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setApprovalTab(t.key)}
                  className={`px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-semibold cursor-pointer ${
                    approvalTab === t.key ? "bg-[var(--ink)] text-white" : "bg-[var(--canvas)] text-[var(--text-secondary)] border border-[var(--border)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {(activeModule === "approvals" && (approvalTab === "all" || approvalTab === "business")) && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase text-[var(--text-secondary)]">Business Applications</h3>
              {bizApps.map((a) => (
                <div key={a.id} className="p-3 rounded bg-[var(--canvas)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold">{a.businessName} · {a.ownerName}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{a.email} · {a.selectedPlanTier} · {new Date(a.createdAt).toLocaleDateString()}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status={a.status} />
                    {a.status !== "APPROVED" && <button type="button" disabled={busyId === a.id} onClick={() => reviewApplication("business", a.id, "APPROVED")} className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold cursor-pointer">Approve</button>}
                    {a.status !== "REJECTED" && <button type="button" disabled={busyId === a.id} onClick={() => reviewApplication("business", a.id, "REJECTED")} className="px-2.5 py-1 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] font-semibold cursor-pointer">Reject</button>}
                    {a.status === "PENDING" && <button type="button" disabled={busyId === a.id} onClick={() => reviewApplication("business", a.id, "ADDITIONAL_INFORMATION_REQUIRED")} className="px-2.5 py-1 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] font-semibold cursor-pointer">Request Info</button>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {(activeModule === "dealers" || (activeModule === "approvals" && (approvalTab === "all" || approvalTab === "dealer"))) && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase text-[var(--text-secondary)]">Dealer Connect ({dealerApps.length})</h3>
              {dealerApps.map((d) => (
                <div key={d.id} className={`p-3 rounded bg-[var(--canvas)] border flex flex-wrap items-center justify-between gap-2 text-xs ${searchParams.get("dealerId") === d.id ? "border-2 border-[var(--ink)]" : "border-[var(--border)]"}`}>
                  <div>
                    <div className="font-bold">{d.businessName} · {d.ownerName} <span className="font-mono text-[10px]">({d.partnerCode})</span></div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{d.partnerCategory === "HARDWARE_STORE_OWNER" ? "Hardware Store Owner" : "Retail Store Owner"} · {d.email} · {d.phone}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status={d.status} />
                    {d.status !== "APPROVED" && <button type="button" disabled={busyId === d.id} onClick={() => reviewApplication("dealer", d.id, "APPROVED")} className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold cursor-pointer">Approve</button>}
                    {d.status !== "REJECTED" && <button type="button" disabled={busyId === d.id} onClick={() => reviewApplication("dealer", d.id, "REJECTED")} className="px-2.5 py-1 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] font-semibold cursor-pointer">Reject</button>}
                    {d.status === "PENDING" && <button type="button" disabled={busyId === d.id} onClick={() => reviewApplication("dealer", d.id, "ADDITIONAL_INFORMATION_REQUIRED")} className="px-2.5 py-1 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] font-semibold cursor-pointer">Request Info</button>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {(activeModule === "cas" || (activeModule === "approvals" && (approvalTab === "all" || approvalTab === "ca"))) && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase text-[var(--text-secondary)]">CA Connect ({caApps.length})</h3>
              {caApps.map((c) => (
                <div key={c.id} className="p-3 rounded bg-[var(--canvas)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold">{c.firmName} · {c.fullName}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">Reg: {c.icaiMembershipNo} · {c.email} · {c.phone}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status={c.status} />
                    {c.status !== "APPROVED" && <button type="button" disabled={busyId === c.id} onClick={() => reviewApplication("ca", c.id, "APPROVED")} className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold cursor-pointer">Approve</button>}
                    {c.status !== "REJECTED" && <button type="button" disabled={busyId === c.id} onClick={() => reviewApplication("ca", c.id, "REJECTED")} className="px-2.5 py-1 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] font-semibold cursor-pointer">Reject</button>}
                    {c.status === "PENDING" && <button type="button" disabled={busyId === c.id} onClick={() => reviewApplication("ca", c.id, "ADDITIONAL_INFORMATION_REQUIRED")} className="px-2.5 py-1 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] font-semibold cursor-pointer">Request Info</button>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── SUBSCRIPTIONS ─── */}
      {!loading && activeModule === "subscriptions" && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                <th className="py-2 pr-3">User / Account</th>
                <th className="py-2 pr-3">Plan</th>
                <th className="py-2 pr-3">Amount</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Expires</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((s) => (
                <tr key={s.id} className="border-b border-[var(--border)]/60">
                  <td className="py-2 pr-3">{s.user?.name || "N/A"} · <span className="text-[var(--text-secondary)]">{s.user?.email}</span></td>
                  <td className="py-2 pr-3 font-bold">{s.planTier}</td>
                  <td className="py-2 pr-3">₹{Number(s.amount || 0).toLocaleString("en-IN")}</td>
                  <td className="py-2 pr-3"><StatusBadge status={s.status} /></td>
                  <td className="py-2 pr-3">{s.expiresAt ? new Date(s.expiresAt).toLocaleDateString() : "N/A"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ─── PAYMENTS ─── */}
      {!loading && activeModule === "payments" && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                <th className="py-2 pr-3">Order ID</th>
                <th className="py-2 pr-3">Payment ID</th>
                <th className="py-2 pr-3">Business / User</th>
                <th className="py-2 pr-3">Plan</th>
                <th className="py-2 pr-3">Amount</th>
                <th className="py-2 pr-3">Provider</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b border-[var(--border)]/60">
                  <td className="py-2 pr-3 font-mono text-[10px]">{p.orderId}</td>
                  <td className="py-2 pr-3 font-mono text-[10px]">{p.paymentId || "—"}</td>
                  <td className="py-2 pr-3">{p.businessName || p.userEmail || "—"}</td>
                  <td className="py-2 pr-3 font-semibold">{p.planTier}</td>
                  <td className="py-2 pr-3 font-bold">₹{Number(p.amount || 0).toLocaleString("en-IN")}</td>
                  <td className="py-2 pr-3">{p.provider}</td>
                  <td className="py-2 pr-3"><StatusBadge status={p.status} /></td>
                  <td className="py-2 text-[11px]">{new Date(p.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ─── COMMISSIONS ─── */}
      {!loading && activeModule === "commissions" && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-2 text-xs">
          {commissions.map((c) => (
            <div key={c.id} className="p-3 rounded bg-[var(--canvas)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold">{c.dealerName || c.referralCode} · ₹{Number(c.commissionAmount || 0).toLocaleString("en-IN")}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">Basis: ₹{Number(c.subscriptionAmount || 0).toLocaleString("en-IN")} · {new Date(c.createdAt).toLocaleDateString()}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <StatusBadge status={c.status} />
                {c.status === "PENDING" && <button type="button" disabled={busyId === c.id} onClick={() => handleCommissionAction(c.id, "APPROVED")} className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold cursor-pointer">Approve</button>}
              </div>
            </div>
          ))}
          {commissions.length === 0 && <p className="text-[var(--text-secondary)] text-center py-6">No commissions recorded yet.</p>}
        </div>
      )}

      {/* ─── PAYOUTS ─── */}
      {!loading && activeModule === "payouts" && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-2 text-xs">
          {payouts.map((p) => (
            <div key={p.id} className="p-3 rounded bg-[var(--canvas)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold">{p.dealerName || p.dealerEmail} · ₹{Number(p.amount || 0).toLocaleString("en-IN")}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">Requested {new Date(p.createdAt).toLocaleDateString()}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <StatusBadge status={p.status} />
                {p.status === "PENDING" && (
                  <>
                    <button type="button" disabled={busyId === p.id} onClick={() => handlePayoutAction(p.id, "PAID")} className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold cursor-pointer">Mark Paid</button>
                    <button type="button" disabled={busyId === p.id} onClick={() => handlePayoutAction(p.id, "REJECTED")} className="px-2.5 py-1 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] font-semibold cursor-pointer">Reject</button>
                  </>
                )}
              </div>
            </div>
          ))}
          {payouts.length === 0 && <p className="text-[var(--text-secondary)] text-center py-6">No payout requests yet.</p>}
        </div>
      )}

      {/* ─── NOTIFICATIONS ─── */}
      {!loading && activeModule === "notifications" && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-2 text-xs">
          {notifications.map((n) => (
            <div key={n.id} onClick={() => n.data?.link && navigate(n.data.link)} className="p-3 rounded bg-[var(--canvas)] border border-[var(--border)] flex items-center justify-between gap-2 cursor-pointer hover:bg-[var(--slate-50)]">
              <div>
                <div className="font-bold">{n.title} {!n.isRead && <span className="ml-1 text-[10px] text-[var(--brand-green-text)]">• UNREAD</span>}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">{n.message}</div>
              </div>
              <span className="text-[10px] font-mono text-[var(--text-muted)]">{new Date(n.createdAt).toLocaleString()}</span>
            </div>
          ))}
          {notifications.length === 0 && <p className="text-[var(--text-secondary)] text-center py-6">No platform notifications yet.</p>}
        </div>
      )}

      {/* ─── SUPPORT & COMMUNICATION CENTER ─── */}
      {!loading && (activeModule === "support" || activeModule === "communication") && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <input value={ticketSearch} onChange={(e) => setTicketSearch(e.target.value)} placeholder="Search ticket subject or email..." className="flex-1 min-w-[200px] px-3 py-1.5 rounded border border-[var(--border)]" />
            <select value={ticketStatusFilter} onChange={(e) => setTicketStatusFilter(e.target.value)} className="px-2.5 py-1.5 rounded border border-[var(--border)]">
              <option value="">All Status</option>
              <option value="OPEN">OPEN</option>
              <option value="IN_PROGRESS">IN PROGRESS</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>
          {tickets
            .filter((t) => (!ticketStatusFilter || t.status === ticketStatusFilter) && (!ticketSearch.trim() || `${t.subject} ${t.user?.email}`.toLowerCase().includes(ticketSearch.toLowerCase())))
            .map((t) => (
              <div key={t.id} className="p-3 rounded bg-[var(--canvas)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold">{t.subject} <span className="font-mono text-[10px] text-[var(--text-muted)]">({t.ticketNumber})</span></div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{t.user?.email} ({t.workspaceRole}) · Priority: {t.priority}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusBadge status={t.status} />
                  <button type="button" disabled={busyId === t.id} onClick={() => handleTicketReply(t.id)} className="px-2.5 py-1 rounded border border-[var(--border)] font-semibold cursor-pointer">Reply</button>
                  {t.status !== "RESOLVED" && <button type="button" disabled={busyId === t.id} onClick={() => handleTicketStatus(t.id, "RESOLVED")} className="px-2.5 py-1 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold cursor-pointer">Resolve</button>}
                </div>
              </div>
            ))}
          {tickets.length === 0 && <p className="text-[var(--text-secondary)] text-center py-6">No support tickets found.</p>}
        </div>
      )}

      {/* ─── AUDIT LOGS ─── */}
      {!loading && activeModule === "audit-logs" && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-2 text-xs">
          {auditLogs.map((log) => (
            <div key={log.id} className="p-3 rounded bg-[var(--canvas)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold">{log.action}</div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Actor: {log.user?.email || "System"} · Target: {log.entityType} ({log.entityId || "—"})
                  {log.details?.reason ? ` · Reason: ${log.details.reason}` : ""}
                </div>
              </div>
              <span className="text-[10px] font-mono text-[var(--text-muted)]">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
          {auditLogs.length === 0 && <p className="text-[var(--text-secondary)] text-center py-6">No audit logs recorded.</p>}
        </div>
      )}

      {/* User & Business Detail Modals */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-[var(--radius-panel)] max-w-lg w-full p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{selectedUser.name}</h3>
              <button type="button" onClick={() => setSelectedUser(null)} className="cursor-pointer"><X size={16} /></button>
            </div>
            <div><strong>Email:</strong> {selectedUser.email}</div>
            <div><strong>Clerk Ref:</strong> <span className="font-mono">{selectedUser.googleId || "N/A"}</span></div>
            <div><strong>Role:</strong> {selectedUser.role}</div>
            <div><strong>Memberships:</strong> {selectedUser.businessMemberships?.map((m) => `${m.business?.name} (${m.role})`).join(", ") || "None"}</div>
            <div><strong>CA Profile:</strong> {selectedUser.caProfile ? `${selectedUser.caProfile.firmName} (${selectedUser.caProfile.status})` : "None"}</div>
            <div><strong>Dealer Profile:</strong> {selectedUser.dealerProfile ? `${selectedUser.dealerProfile.businessName} (${selectedUser.dealerProfile.status})` : "None"}</div>
          </div>
        </div>
      )}

      {selectedBusiness && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-[var(--radius-panel)] max-w-lg w-full p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{selectedBusiness.name}</h3>
              <button type="button" onClick={() => setSelectedBusiness(null)} className="cursor-pointer"><X size={16} /></button>
            </div>
            <div><strong>Business ID:</strong> <span className="font-mono">{selectedBusiness.id}</span></div>
            <div><strong>Owner:</strong> {selectedBusiness.owner?.name} ({selectedBusiness.owner?.email})</div>
            <div><strong>GSTIN:</strong> {selectedBusiness.gstin || "N/A"}</div>
            <div><strong>Plan:</strong> {selectedBusiness.subscription?.planTier || "FREE"} ({selectedBusiness.subscription?.status || "ACTIVE"})</div>
            <div><strong>Referrals:</strong> {selectedBusiness.referrals?.map((r) => `${r.dealerProfile?.businessName} (${r.dealerProfile?.partnerCode})`).join(", ") || "Direct"}</div>
          </div>
        </div>
      )}
    </div>
  );
}
