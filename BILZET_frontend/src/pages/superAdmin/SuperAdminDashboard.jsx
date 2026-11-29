import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { superAdminApi } from "../../api";
import {
  Users,
  CreditCard,
  Contact,
  TrendingUp,
  Receipt,
  Server,
  Activity,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

export default function SuperAdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await superAdminApi.getOverview();
      setData(res);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch super admin platform metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-[var(--text-heading)]">
        <RefreshCw className="animate-spin mr-2 text-[var(--text-heading)]" size={20} />
        <span className="text-sm font-semibold tracking-wider font-heading">Loading Platform Telemetry…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[#1F2340]/30 text-[var(--text-heading)]">
        <p className="font-bold text-sm mb-2 font-heading">Error</p>
        <p className="text-xs">{error}</p>
        <button
          onClick={loadData}
          className="mt-4 px-4 py-2 rounded-[var(--radius-control)] bg-[var(--indigo-600)] text-[var(--surface)] text-xs font-bold hover:bg-[#1F2340]"
        >
          Try Again
        </button>
      </div>
    );
  }

  const kpis = [
    {
      label: "Total Registered Users",
      value: data?.totalUsers || 0,
      sub: `${data?.activeUsers || 0} Active · ${data?.suspendedUsers || 0} Suspended`,
      icon: Users,
      link: "/app-admin/users",
    },
    {
      label: "Platform MRR",
      value: `₹${(data?.mrr || 0).toLocaleString("en-IN")}`,
      sub: `Across ${data?.tierCounts?.PRO || 0} Pro & ${data?.tierCounts?.ENTERPRISE || 0} Enterprise`,
      icon: TrendingUp,
      link: "/app-admin/subscriptions",
    },
    {
      label: "Total Invoices Created",
      value: data?.totalSales || 0,
      sub: `Gross Value: ₹${(data?.totalRevenue || 0).toLocaleString("en-IN")}`,
      icon: Receipt,
      link: "/app-admin/users",
    },
    {
      label: "Global Customers Directory",
      value: data?.totalCustomers || 0,
      sub: "Saved across all tenant shops",
      icon: Contact,
      link: "/app-admin/customers",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[var(--text-heading)]">
              Master Control Center
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-[var(--text-heading)] tracking-tight font-heading">
            Platform Overview
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1 font-medium">
            Full authority view of tenant shops, subscriptions, and system health.
          </p>
        </div>

        <button
          onClick={loadData}
          className="flex items-center gap-2 px-4 py-2 rounded-[var(--radius-control)] bg-white hover:bg-[var(--bg-page)] text-xs font-bold text-[var(--text-heading)] transition w-fit border border-[var(--border)] cursor-pointer"
        >
          <RefreshCw size={14} className="text-[var(--text-heading)]" />
          <span>Refresh Stats</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          const isFeatured = idx < 2;
          return (
            <Link
              key={idx}
              to={kpi.link}
              className={`p-6 transition-all duration-200 group flex flex-col justify-between ${
                isFeatured
                  ? "card-featured"
                  : "rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--border-strong)]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${isFeatured ? "text-[var(--on-navy-muted)]" : "text-[var(--text-secondary)]"}`}>
                    {kpi.label}
                  </span>
                  <div className={`w-10 h-10 rounded-[var(--radius-control)] grid place-items-center ${
                    isFeatured
                      ? "bg-white/15 text-[var(--on-navy)] border border-white/20"
                      : "bg-[var(--indigo-50)] text-[var(--indigo-600)] border border-[var(--border)]"
                  }`}>
                    <Icon size={18} />
                  </div>
                </div>
                <div className={`text-3xl font-black tracking-tight font-mono ${isFeatured ? "text-[var(--on-navy)]" : "text-[var(--text-heading)]"}`}>
                  {kpi.value}
                </div>
              </div>
              <div className={`mt-4 pt-3 border-t flex items-center justify-between text-[11px] font-medium ${
                isFeatured
                  ? "border-white/20 text-[var(--on-navy-muted)]"
                  : "border-[var(--border)] text-[var(--text-secondary)]"
              }`}>
                <span>{kpi.sub}</span>
                <ArrowRight size={13} className={`${isFeatured ? "text-[var(--on-navy)]" : "text-[var(--indigo-600)]"} group-hover:translate-x-1 transition`} />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Subscriptions & Plan Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tier Distribution Card */}
        <div className="lg:col-span-1 p-6 rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--border)] space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-heading)] flex items-center gap-2 font-heading">
              <CreditCard size={17} className="text-[var(--text-heading)]" />
              Subscription Tiers
            </h2>
            <Link to="/app-admin/subscriptions" className="text-xs font-bold text-[var(--text-heading)] hover:underline">
              Manage →
            </Link>
          </div>

          <div className="space-y-3">
            {[
              { tier: "FREE", name: "Free Starter", count: data?.tierCounts?.FREE || 0, price: "₹0 / mo", color: "bg-[#C9CDE8]" },
              { tier: "PRO", name: "Pro Suite", count: data?.tierCounts?.PRO || 0, price: "₹999 / mo", color: "bg-[var(--indigo-600)]" },
              { tier: "ENTERPRISE", name: "Enterprise Business", count: data?.tierCounts?.ENTERPRISE || 0, price: "₹2,499 / mo", color: "bg-[var(--indigo-600)]" },
            ].map((p) => (
              <div key={p.tier} className="p-4 rounded-[var(--radius-control)] bg-[var(--bg-page)] border border-[var(--border)] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`w-2.5 h-2.5 rounded-full ${p.color}`} />
                  <div>
                    <p className="text-xs font-bold text-[var(--text-heading)]">{p.name}</p>
                    <p className="text-[10px] text-[var(--text-secondary)]">{p.price}</p>
                  </div>
                </div>
                <span className="text-sm font-black text-[var(--text-heading)] font-mono">
                  {p.count} <span className="text-[10px] font-normal text-[var(--text-secondary)]">shops</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Registrations Table */}
        <div className="lg:col-span-2 p-6 rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--border)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-heading)] flex items-center gap-2 font-heading">
              <Users size={17} className="text-[var(--text-heading)]" />
              Recent Registered Shops
            </h2>
            <Link to="/app-admin/users" className="text-xs font-bold text-[var(--text-heading)] hover:underline">
              View All ({data?.totalUsers || 0}) →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border)] bg-[var(--bg-page)]">
                <tr>
                  <th className="py-2.5 px-3">User / Shop</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {data?.recentUsers?.map((u) => (
                  <tr key={u.id} className="hover:bg-[var(--bg-page)] transition">
                    <td className="py-3 px-3">
                      <p className="font-bold text-[var(--text-heading)]">{u.name}</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">{u.email}</p>
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-[10px] font-bold text-[var(--text-heading)]">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`text-[10px] font-bold ${ u.isActive ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}>
                        {u.isActive ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[var(--text-secondary)] text-[11px]">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* System Infrastructure Telemetry */}
      <div className="p-6 rounded-[var(--radius-panel)] bg-[var(--indigo-600)] text-[var(--surface)] border border-white/10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-[var(--radius-control)] bg-white/10 text-[var(--text-heading)] grid place-items-center">
            <Server size={22} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2.5 font-heading">
              PostgreSQL NeonDB Infrastructure
              <span className="text-[var(--text-heading)] text-[10px] font-bold">
                Online &amp; Healthy
              </span>
            </h3>
            <p className="text-xs text-white/70 mt-0.5 font-medium">
              Host: ep-orange-silence-b5w238xv-pooler · AWS US-East-2 Serverless Cluster
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/app-admin/settings"
            className="px-5 py-2.5 rounded-[var(--radius-control)] bg-[var(--indigo-600)] hover:bg-[#E6E8F4] text-[var(--indigo-700)] font-bold text-xs transition"
          >
            Manage System Broadcasts
          </Link>
        </div>
      </div>
    </div>
  );
}
