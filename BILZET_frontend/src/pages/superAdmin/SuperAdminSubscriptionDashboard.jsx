import { useEffect, useMemo, useState, useCallback } from "react";
import {
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  History,
  RefreshCw,
  Search,
  Sparkles,
  X,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { superAdminApi } from "../../api";
import { apiError } from "../../api/http";

const STATUS_BADGE = {
  ACTIVE: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]",
  PAID: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]",
  TRIAL: "bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8]",
  EXPIRED: "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]",
  FAILED: "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]",
  CANCELLED: "bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]",
  NOT_SUBSCRIBED: "bg-[#F7F8F7] border border-[var(--border)] text-[var(--text-secondary)]",
  FREE: "bg-[#F7F8F7] border border-[var(--border)] text-[var(--text-secondary)]",
  CREATED: "bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309]",
  PENDING: "bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309]",
};

function Badge({ value }) {
  const key = String(value || "FREE").toUpperCase();
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
        STATUS_BADGE[key] || STATUS_BADGE.NOT_SUBSCRIBED
      }`}
    >
      {key.replace(/_/g, " ")}
    </span>
  );
}

function formatDate(d) {
  if (!d) return "—";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function SuperAdminSubscriptionDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState({
    totalRegisteredBusinesses: 0,
    totalSubscribedBusinesses: 0,
    activeSubscriptions: 0,
    expiredSubscriptions: 0,
    trialSubscriptions: 0,
  });
  const [businesses, setBusinesses] = useState([]);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [historyTarget, setHistoryTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await superAdminApi.getSubscriptions();
      const payload = res?.data || res || {};
      const list = Array.isArray(payload.businesses) ? payload.businesses : [];
      setBusinesses(list);
      if (payload.stats) {
        setStats(payload.stats);
      } else {
        setStats({
          totalRegisteredBusinesses: list.length,
          totalSubscribedBusinesses: list.filter((b) => b.hasSubscribed).length,
          activeSubscriptions: list.filter((b) => b.status === "ACTIVE").length,
          expiredSubscriptions: list.filter((b) => b.status === "EXPIRED").length,
          trialSubscriptions: list.filter(
            (b) => b.status === "TRIAL" || b.planTier === "TRIAL"
          ).length,
        });
      }
    } catch (err) {
      setError(apiError(err, "Failed to load subscription management data."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredBusinesses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return businesses.filter((b) => {
      const matchesSearch =
        !q ||
        String(b.businessName || "").toLowerCase().includes(q) ||
        String(b.registeredEmail || "").toLowerCase().includes(q) ||
        String(b.ownerName || "").toLowerCase().includes(q);
      const matchesPlan =
        !planFilter || String(b.planTier || "").toUpperCase() === planFilter;
      const matchesStatus =
        !statusFilter || String(b.status || "").toUpperCase() === statusFilter;
      return matchesSearch && matchesPlan && matchesStatus;
    });
  }, [businesses, search, planFilter, statusFilter]);

  const statCards = [
    {
      label: "Total Registered Businesses",
      value: stats.totalRegisteredBusinesses ?? 0,
      icon: Building2,
    },
    {
      label: "Total Subscribed Businesses",
      value: stats.totalSubscribedBusinesses ?? 0,
      icon: CreditCard,
    },
    {
      label: "Active Subscriptions",
      value: stats.activeSubscriptions ?? 0,
      icon: CheckCircle2,
    },
    {
      label: "Expired Subscriptions",
      value: stats.expiredSubscriptions ?? 0,
      icon: AlertTriangle,
    },
    {
      label: "Trial Subscriptions",
      value: stats.trialSubscriptions ?? 0,
      icon: Sparkles,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-heading)]">
            Subscription &amp; Plans Management
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Centralized view of all registered businesses, active plans, payment status, and subscription history.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text-heading)] hover:bg-[var(--canvas)] transition cursor-pointer disabled:opacity-60"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {card.label}
                </p>
                <p className="text-xl font-bold text-[var(--text-heading)] mt-1 tabular-nums">
                  {card.value}
                </p>
              </div>
              <div className="w-8 h-8 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] flex items-center justify-center shrink-0">
                <Icon size={15} />
              </div>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="p-3 rounded-[var(--radius-control)] bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#DC2626]">
          {error}
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-3.5 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[220px] relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search business name or registered email..."
            className="w-full pl-8 pr-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
          />
        </div>

        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          aria-label="Filter by subscription plan"
          className="px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] text-xs font-medium text-[var(--ink)] outline-none"
        >
          <option value="">All Plans</option>
          <option value="FREE">Free</option>
          <option value="PRO">Pro</option>
          <option value="PREMIUM">Premium</option>
          <option value="ENTERPRISE">Enterprise</option>
          <option value="TRIAL">Trial</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by subscription status"
          className="px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] text-xs font-medium text-[var(--ink)] outline-none"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="EXPIRED">Expired</option>
          <option value="TRIAL">Trial</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="NOT_SUBSCRIBED">Not Subscribed</option>
        </select>
      </div>

      {/* Business Subscriptions Table */}
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] overflow-hidden">
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-[var(--text-secondary)]">
            <Loader2 size={16} className="animate-spin" />
            <span>Loading business subscriptions...</span>
          </div>
        ) : filteredBusinesses.length === 0 ? (
          <div className="py-12 text-center text-xs text-[var(--text-secondary)]">
            No businesses match your current search or filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--canvas)] text-[var(--text-secondary)]">
                  <th className="py-2.5 px-3 font-semibold">Business / Company Name</th>
                  <th className="py-2.5 px-3 font-semibold">Registered Email</th>
                  <th className="py-2.5 px-3 font-semibold">Selected Plan</th>
                  <th className="py-2.5 px-3 font-semibold">Amount</th>
                  <th className="py-2.5 px-3 font-semibold">Start Date</th>
                  <th className="py-2.5 px-3 font-semibold">Expiry Date</th>
                  <th className="py-2.5 px-3 font-semibold">Subscription Status</th>
                  <th className="py-2.5 px-3 font-semibold">Payment Status</th>
                  <th className="py-2.5 px-3 font-semibold text-right">History</th>
                </tr>
              </thead>
              <tbody>
                {filteredBusinesses.map((b) => (
                  <tr
                    key={b.businessId}
                    className="border-b border-[var(--border)]/60 hover:bg-[var(--canvas)]/60 transition-colors"
                  >
                    <td className="py-2.5 px-3 font-semibold text-[var(--text-heading)]">
                      <div>{b.businessName}</div>
                      {b.ownerName && b.ownerName !== "N/A" && (
                        <div className="text-[11px] font-normal text-[var(--text-muted)]">
                          {b.ownerName}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                      {b.registeredEmail}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-bold text-[var(--text-heading)]">{b.planTier}</span>
                      <div className="text-[10px] text-[var(--text-muted)]">{b.planName}</div>
                    </td>
                    <td className="py-2.5 px-3 font-semibold tabular-nums">
                      ₹{Number(b.amount || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                      {formatDate(b.startDate)}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                      {formatDate(b.expiresAt)}
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge value={b.status} />
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge value={b.paymentStatus} />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setHistoryTarget(b)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--paper)] hover:bg-[var(--canvas)] text-[11px] font-semibold text-[var(--text-heading)] cursor-pointer"
                      >
                        <History size={12} />
                        <span>View ({b.history?.length || 0})</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Subscription History Modal */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]">
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] w-full max-w-2xl max-h-[85vh] flex flex-col shadow-[var(--shadow-overlay)]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-heading)]">
                  Subscription History — {historyTarget.businessName}
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {historyTarget.registeredEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="p-1.5 rounded-[var(--radius-control)] text-[var(--text-secondary)] hover:text-[var(--ink)] hover:bg-[var(--canvas)] cursor-pointer"
                aria-label="Close subscription history"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3">
              {!historyTarget.history || historyTarget.history.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
                  <Clock size={22} className="mx-auto mb-2 text-[var(--text-muted)]" />
                  No subscription or payment history recorded for this business yet.
                </div>
              ) : (
                historyTarget.history.map((item) => (
                  <div
                    key={`${item.type}-${item.id}`}
                    className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--text-heading)]">
                          {item.planTier} — {item.planName}
                        </span>
                        <Badge value={item.status} />
                        <Badge value={item.paymentStatus} />
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        Start: {formatDate(item.startDate)} · Expiry: {formatDate(item.expiresAt)}
                        {item.paymentMethod ? ` · Method: ${item.paymentMethod}` : ""}
                        {item.paymentReference ? ` · Ref: ${item.paymentReference}` : ""}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[var(--text-heading)] tabular-nums">
                        ₹{Number(item.amount || 0).toLocaleString("en-IN")}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        {formatDate(item.createdAt)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
