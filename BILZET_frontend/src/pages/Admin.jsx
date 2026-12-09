import { useEffect, useState } from "react";
import { usersApi, settingsApi, staffApi, superAdminApi } from "../api";
import EcosystemAdminTab from "../components/admin/EcosystemAdminTab";
import {
  Shield,
  Users,
  Search,
  CheckCircle2,
  XCircle,
  Mail,
  UserCheck,
  RefreshCw,
  Lock,
  Unlock,
  Key,
  CreditCard,
  Building,
  DollarSign,
  Eye,
  EyeOff,
  Copy,
  Check,
  Server,
  Database,
  FileText,
  AlertTriangle,
  ExternalLink,
  TrendingUp,
  Receipt,
  Contact,
  Layers,
  ArrowUpRight,
  Activity,
  Gift,
} from "lucide-react";
import LiquidButton from "../components/ui/LiquidButton";
import { useSecurityStore } from "../store/securityStore";
import { maskAccountNumber, maskIFSC, maskUPI, maskSecret } from "../utils/security";
import { Link, useSearchParams } from "react-router-dom";
import SuperAdminReferrals from "./superAdmin/SuperAdminReferrals";

export default function Admin({ forcedTab = null }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = forcedTab || searchParams.get("tab");
  const [activeTab, setActiveTabState] = useState(
    initialTab && ["overview", "vault", "payroll", "users", "referrals", "ecosystem"].includes(initialTab)
      ? initialTab
      : "overview"
  );

  useEffect(() => {
    const t = forcedTab || searchParams.get("tab");
    if (t && ["overview", "vault", "payroll", "users", "referrals", "ecosystem"].includes(t)) {
      setActiveTabState(t);
    }
  }, [searchParams, forcedTab]);

  const setActiveTab = (tab) => {
    setActiveTabState(tab);
    setSearchParams({ tab });
  };
  const [overviewData, setOverviewData] = useState(null);
  const [usersData, setUsersData] = useState(null);
  const [shopSettings, setShopSettings] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [payrollList, setPayrollList] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [copiedField, setCopiedField] = useState(null);

  // Local reveal states for individual vault items
  const [revealedItems, setRevealedItems] = useState({
    bankAcc: true,
    ifsc: true,
    clerkKey: false,
    dbUri: false,
  });

  const { adminRevealed, toggleAdminReveal } = useSecurityStore();

  const loadData = async () => {
    try {
      setLoading(true);
      const [oData, uData, sData, stData, pData] = await Promise.all([
        superAdminApi.getOverview().catch(() => null),
        usersApi.list().catch(() => ({ users: [] })),
        settingsApi.get().catch(() => ({})),
        staffApi.list().catch(() => ({ staff: [] })),
        staffApi.payroll().catch(() => ({ payrolls: [] })),
      ]);
      setOverviewData(oData);
      setUsersData(uData);
      setShopSettings(sData);
      setStaffList(stData?.staff || []);
      setPayrollList(pData?.payrolls || []);
    } catch (e) {
      console.error("Failed to load admin data:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const copyToClipboard = (text, field) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const toggleItemReveal = (field) => {
    setRevealedItems((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const usersList = usersData?.users || [];
  const filteredUsers = usersList.filter((u) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      (u.name && u.name.toLowerCase().includes(term)) ||
      (u.email && u.email.toLowerCase().includes(term)) ||
      (u.role && u.role.toLowerCase().includes(term))
    );
  });

  const totalUsers = overviewData?.totalUsers || usersList.length;
  const activeUsers = overviewData?.activeUsers || usersList.filter((u) => u.isActive).length;
  const totalSalesCount = overviewData?.totalSales || 0;
  const totalRevenueVal = overviewData?.totalRevenue || 0;
  const totalCustomersCount = overviewData?.totalCustomers || 2;
  const mrrVal = overviewData?.mrr || 0;

  const totalMonthlyPayroll = staffList.reduce(
    (acc, s) => acc + Number(s.salary || 0),
    0
  );

  return (
    <div className="space-y-6 pb-12 fade-up font-sans">
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          PAGE HEADER (MATCHES USER WEBSITE AESTHETIC)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-[var(--radius-panel)] border border-[var(--border)]">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[var(--radius-control)] border border-[var(--ink)]/30 grid place-items-center text-[var(--brand-green-hover)] bg-[var(--slate-50)] shrink-0">
            <Shield size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-heading)] tracking-tight">
                Enterprise Admin &amp; Security Vault
              </h1>
              <span className="text-[11px] font-bold text-[var(--text-heading)] uppercase tracking-wider">
                Restricted Admin Access
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] font-normal mt-0.5">
              Authorized administrator portal &middot; Internal system secrets, platform overview &amp; tenant security
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-center">
          {/* Global Master Privacy Switch */}
          <LiquidButton variant="primary"
            type="button"
            onClick={toggleAdminReveal}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-control)] text-xs font-bold transition ${
              adminRevealed
                ? "bg-[var(--slate-50)] hover:bg-[var(--brand-green)] border border-[var(--brand-green)] text-white"
                : "bg-[var(--brand-green)] border border-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] hover:border-[var(--brand-green)] text-white"
            }`}
            title="Toggle sensitive data masking across the entire application"
          > {adminRevealed ? <Unlock size={14} /> : <Lock size={14} />} <span>{adminRevealed ? "Vault Unmasked" : "Masking Active: Click to Unmask"}</span> </LiquidButton>

          <button
            onClick={loadData}
            className="p-2 border border-[var(--border)] rounded-[var(--radius-control)] hover:bg-[var(--canvas)] text-[var(--text-secondary)] transition"
            title="Refresh admin telemetry"
          >
            <RefreshCw size={14} className={loading ? "animate-spin text-[var(--text-heading)]" : ""} />
          </button>
        </div>
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          NAVIGATION TABS (MATCHES USER WEBSITE AESTHETIC)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="flex border-b border-[var(--border)] gap-6 text-xs font-bold text-[var(--text-secondary)] overflow-x-auto">
        <button
          onClick={() => setActiveTab("overview")}
          className={`pb-3 flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
            activeTab === "overview"
              ? "bg-[var(--ink)] text-white"
              : "border-transparent hover:bg-[var(--slate-600)]"
          }`}
        >
          <TrendingUp size={14} />
          <span>Platform Overview</span>
        </button>

        <button
          onClick={() => setActiveTab("vault")}
          className={`pb-3 flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
            activeTab === "vault"
              ? "bg-[var(--ink)] text-white"
              : "border-transparent hover:bg-[var(--slate-600)]"
          }`}
        >
          <Lock size={14} />
          <span>Internal Security &amp; Credentials Vault</span>
        </button>

        <button
          onClick={() => setActiveTab("payroll")}
          className={`pb-3 flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
            activeTab === "payroll"
              ? "bg-[var(--ink)] text-white"
              : "border-transparent hover:bg-[var(--slate-600)]"
          }`}
        >
          <DollarSign size={14} />
          <span>Executive Staff Payroll ({staffList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("users")}
          className={`pb-3 flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
            activeTab === "users"
              ? "bg-[var(--ink)] text-white"
              : "border-transparent hover:bg-[var(--slate-600)]"
          }`}
        >
          <Users size={14} />
          <span>User Accounts &amp; Permissions ({usersList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("referrals")}
          className={`pb-3 flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
            activeTab === "referrals"
              ? "bg-[var(--ink)] text-white font-bold"
              : "border-transparent hover:bg-[var(--slate-600)]"
          }`}
        >
          <Gift size={14} className="text-[var(--text-heading)]" />
          <span>CA Referrals &amp; Payouts</span>
        </button>

        <button
          onClick={() => setActiveTab("ecosystem")}
          className={`pb-3 flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
            activeTab === "ecosystem"
              ? "bg-[var(--ink)] text-white font-bold px-3 rounded-t-md"
              : "border-transparent hover:bg-[var(--canvas)]"
          }`}
        >
          <Layers size={14} />
          <span>Ecosystem &amp; Partners</span>
        </button>
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          TAB 1: PLATFORM OVERVIEW (CLEAN WHITE THEME)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Top 4 KPI Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-[var(--radius-panel)] border border-[var(--border)] flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                  Total Registered Users
                </span>
                <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center">
                  <Users size={18} />
                </div>
              </div>
              <div>
                <p className="text-2xl font-black text-[var(--text-heading)] tracking-tight">{totalUsers}</p>
                <p className="text-[11px] text-[var(--text-muted)] mt-1">
                  {activeUsers} Active &middot; 0 Suspended
                </p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-[var(--radius-panel)] border border-[var(--border)] flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                  Platform MRR
                </span>
                <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-secondary)] border border-[var(--border)] flex items-center justify-center">
                  <TrendingUp size={18} />
                </div>
              </div>
              <div>
                <p className="text-2xl font-black text-[var(--text-heading)] tracking-tight">
                  ₹{Number(mrrVal).toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] font-semibold mt-1">
                  Across 0 Pro &amp; 0 Enterprise
                </p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-[var(--radius-panel)] border border-[var(--border)] flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                  Total Invoices Created
                </span>
                <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-secondary)] border border-[var(--border)] flex items-center justify-center">
                  <Receipt size={18} />
                </div>
              </div>
              <div>
                <p className="text-2xl font-black text-[var(--text-heading)] tracking-tight">{totalSalesCount}</p>
                <p className="text-[11px] text-[var(--text-muted)] mt-1">
                  Gross Value: ₹{Number(totalRevenueVal).toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-[var(--radius-panel)] border border-[var(--border)] flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                  Global Customers Directory
                </span>
                <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)] border border-[var(--border)] flex items-center justify-center">
                  <Contact size={18} />
                </div>
              </div>
              <div>
                <p className="text-2xl font-black text-[var(--text-heading)] tracking-tight">{totalCustomersCount}</p>
                <p className="text-[11px] text-[var(--text-muted)] mt-1">
                  Saved across all tenant shops
                </p>
              </div>
            </div>
          </div>

          {/* Subscription Tiers & Recent Shops Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Subscription Tiers Summary */}
            <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <CreditCard size={16} className="text-[var(--text-heading)]" />
                  <h3 className="text-sm font-bold text-[var(--text-heading)]">Subscription Tiers</h3>
                </div>
                <Link to="/subscription" className="text-xs font-bold text-[var(--text-heading)] hover:underline">
                  Manage &rarr;
                </Link>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--slate-600)]" />
                    <div>
                      <p className="font-bold text-xs text-[var(--text-heading)]">Free Starter</p>
                      <p className="text-[11px] text-[var(--text-muted)]">₹0 / mo</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[var(--text-secondary)]">2 shops</span>
                </div>

                <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--ink)]" />
                    <div>
                      <p className="font-bold text-xs text-[var(--text-heading)]">Pro Suite</p>
                      <p className="text-[11px] text-[var(--text-muted)]">₹999 / mo</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[var(--text-secondary)]">0 shops</span>
                </div>

                <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--ink)]" />
                    <div>
                      <p className="font-bold text-xs text-[var(--text-heading)]">Enterprise Business</p>
                      <p className="text-[11px] text-[var(--text-muted)]">₹2,499 / mo</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[var(--text-secondary)]">0 shops</span>
                </div>
              </div>
            </div>

            {/* Recent Registered Shops */}
            <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <Users size={16} className="text-[var(--text-heading)]" />
                  <h3 className="text-sm font-bold text-[var(--text-heading)]">Recent Registered Shops</h3>
                </div>
                <button onClick={() => setActiveTab("users")} className="text-xs font-bold text-[var(--text-heading)] hover:underline">
                  View All ({usersList.length}) &rarr;
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider pb-2">
                      <th className="pb-2">User / Shop</th>
                      <th className="pb-2">Role</th>
                      <th className="pb-2">Status</th>
                      <th className="pb-2">Registered</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {usersList.slice(0, 4).map((u) => (
                      <tr key={u.id || u._id} className="hover:bg-[var(--canvas)]">
                        <td className="py-2.5">
                          <p className="font-semibold text-[var(--text-heading)]">{u.name}</p>
                          <p className="text-[10px] text-[var(--text-muted)] font-mono">{u.email}</p>
                        </td>
                        <td className="py-2.5">
                          <span className="text-[10px] font-bold text-[var(--text-heading)]">
                            {u.role || "USER"}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <span className="text-[10px] font-bold text-[var(--text-heading)]">
                            {u.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="py-2.5 text-[var(--text-secondary)] font-mono text-[11px]">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "Active"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* CA Connect & Auditor Governance Bridge */}
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--border)] flex items-center justify-center shrink-0">
                <FileText size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-[var(--text-heading)]">CA Connect &amp; Auditor Governance</h4>
                  <span className="text-[10px] font-bold text-[var(--text-heading)]">
                    Compliance Active
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Synchronize audit logs, grant module-level access to Chartered Accountants, and review discrepancies.
                </p>
              </div>
            </div>
            <Link
              to="/ca-connect"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] text-[var(--brand-green-text)] text-xs font-bold transition shrink-0 self-start sm:self-auto"
            >
              <span>Manage CA Access &amp; Audit Logs</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          {/* PostgreSQL NeonDB Infrastructure Telemetry */}
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-secondary)] border border-[var(--border)] flex items-center justify-center shrink-0">
                <Database size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-[var(--text-heading)]">PostgreSQL NeonDB Infrastructure</h4>
                  <span className="text-[10px] font-bold text-[var(--text-heading)]">
                    Online &amp; Healthy
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] font-mono mt-0.5">
                  Host: ep-orange-silence-b5w238xv-pooler &middot; AWS US-East-2 Serverless Cluster &middot; SSL Encrypted
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab("vault")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-control)] text-xs font-bold bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] text-[var(--brand-green-text)] transition self-start sm:self-center shrink-0"
            >
              <span>View Database Secrets</span>
              <ArrowUpRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          TAB 2: INTERNAL SECURITY & CREDENTIALS VAULT
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "vault" && (
        <div className="space-y-6">
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[var(--text-heading)] font-bold text-sm font-heading">
                <Shield size={16} className="text-[var(--text-heading)]" />
                <span>Protected Internal Credentials &amp; Infrastructure</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-2xl font-medium">
                These confidential bank accounts, database connection strings, and authentication keys are strictly restricted to authenticated administrators. Standard users and staff members have zero access to these internal records.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-heading)]">
                <CheckCircle2 size={13} className="text-[var(--brand-green-hover)]" />
                <span>Admin Cleared</span>
              </span>
            </div>
          </div>

          {/* VAULT: BANK & SETTLEMENT */}
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[var(--slate-50)] text-[var(--text-heading)] flex items-center justify-center border border-[var(--border)]">
                  <CreditCard size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-heading)]">Direct Bank Settlement &amp; UPI Credentials</h3>
                  <p className="text-[11px] text-[var(--text-muted)]">Primary financial account for invoice collections and payouts</p>
                </div>
              </div>
              <Link
                to="/settings"
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-heading)] hover:bg-[var(--slate-700)]"
              >
                <span>Edit in Settings</span>
                <ExternalLink size={12} />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Bank Name</span>
                <p className="font-bold text-[var(--text-heading)] text-sm">{shopSettings?.bankName || "HDFC Bank"}</p>
                <span className="text-[10px] text-[var(--text-muted)]">Authorized Commercial Branch</span>
              </div>

              <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Account Holder Name</span>
                <p className="font-bold text-[var(--text-heading)] text-sm">{shopSettings?.accountHolder || shopSettings?.ownerName || "BILZET Retail Mart"}</p>
                <span className="text-[10px] text-[var(--text-muted)]">Primary Commercial Beneficiary</span>
              </div>

              <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Full Account Number</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleItemReveal("bankAcc")}
                      className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-0.5"
                      title={revealedItems.bankAcc ? "Hide" : "Show"}
                    >
                      {revealedItems.bankAcc ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(shopSettings?.accountNumber || "50200012345678", "bankAcc")}
                      className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-0.5"
                      title="Copy Account Number"
                    >
                      {copiedField === "bankAcc" ? <Check size={13} className="text-[var(--text-secondary)]" /> : <Copy size={13} />}
                    </button>
                  </div>
                </div>
                <p className="font-mono font-bold text-[var(--text-heading)] text-sm">
                  {revealedItems.bankAcc || adminRevealed
                    ? shopSettings?.accountNumber || "50200012345678"
                    : maskAccountNumber(shopSettings?.accountNumber || "50200012345678", false)}
                </p>
                <span className="text-[10px] text-[var(--text-secondary)] font-semibold">Active &middot; High Priority</span>
              </div>

              <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">IFSC Code</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleItemReveal("ifsc")}
                      className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-0.5"
                    >
                      {revealedItems.ifsc ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(shopSettings?.ifsc || "HDFC0001234", "ifsc")}
                      className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-0.5"
                    >
                      {copiedField === "ifsc" ? <Check size={13} className="text-[var(--text-secondary)]" /> : <Copy size={13} />}
                    </button>
                  </div>
                </div>
                <p className="font-mono font-bold text-[var(--text-heading)] text-sm">
                  {revealedItems.ifsc || adminRevealed
                    ? shopSettings?.ifsc || "HDFC0001234"
                    : maskIFSC(shopSettings?.ifsc || "HDFC0001234", false)}
                </p>
                <span className="text-[10px] text-[var(--text-muted)]">NEFT / RTGS / IMPS Routing</span>
              </div>

              <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] space-y-1 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Shop UPI VPA ID</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(shopSettings?.upiId || "bilzet@hdfcbank", "upi")}
                    className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-0.5"
                  >
                    {copiedField === "upi" ? <Check size={13} className="text-[var(--text-secondary)]" /> : <Copy size={13} />}
                  </button>
                </div>
                <p className="font-mono font-bold text-[var(--text-heading)] text-sm">
                  {shopSettings?.upiId || "bilzet@hdfcbank"}
                </p>
                <span className="text-[10px] text-[var(--text-muted)]">Used for live dynamic QR generation on checkout and customer bills</span>
              </div>
            </div>
          </div>

          {/* VAULT: ENVIRONMENT & API CREDENTIALS */}
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[var(--slate-50)] text-[var(--brand-green-hover)] flex items-center justify-center border border-[var(--ink)]/20">
                  <Key size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-heading)]">System Environment &amp; API Credentials</h3>
                  <p className="text-[11px] text-[var(--text-muted)]">Authentication keys, server endpoints, and cloud database connections</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Shield size={14} className="text-[var(--text-heading)]" />
                    <span>Clerk Publishable Key</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleItemReveal("clerkKey")}
                      className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-0.5"
                    >
                      {revealedItems.clerkKey ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(
                          "pk_test_dW5pdGVkLWJlZGJ1Zy03NTkzLmNsZXJrLmFjY291bnRzLmRldiQ",
                          "clerkKey"
                        )
                      }
                      className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-0.5"
                    >
                      {copiedField === "clerkKey" ? <Check size={13} className="text-[var(--text-secondary)]" /> : <Copy size={13} />}
                    </button>
                  </div>
                </div>
                <p className="font-mono text-[11px] font-semibold text-[var(--text-heading)] bg-white p-2.5 rounded-lg border border-[var(--border)] break-all">
                  {revealedItems.clerkKey || adminRevealed
                    ? "pk_test_dW5pdGVkLWJlZGJ1Zy03NTkzLmNsZXJrLmFjY291bnRzLmRldiQ"
                    : maskSecret("pk_test_dW5pdGVkLWJlZGJ1Zy03NTkzLmNsZXJrLmFjY291bnRzLmRldiQ", false)}
                </p>
                <div className="flex items-center gap-2 text-[10px] text-[var(--text-secondary)]">
                  <span className="w-2 h-2 rounded-full bg-[var(--slate-50)]" />
                  <span>Google OAuth Active &middot; Multi-Session Enabled</span>
                </div>
              </div>

              <div className="p-4 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
                    <Database size={14} className="text-[var(--text-secondary)]" />
                    <span>PostgreSQL Database (NeonDB)</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleItemReveal("dbUri")}
                      className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-0.5"
                    >
                      {revealedItems.dbUri ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                </div>
                <p className="font-mono text-[11px] font-semibold text-[var(--text-heading)] bg-white p-2.5 rounded-lg border border-[var(--border)] break-all">
                  {revealedItems.dbUri || adminRevealed
                    ? "postgresql://neondb_owner:***@ep-cool-mountain.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
                    : "postgresql://neondb_owner:••••••••@ep-cool-mountain.neon.tech/neondb?sslmode=require"}
                </p>
                <div className="flex items-center gap-2 text-[10px] text-[var(--text-secondary)]">
                  <span className="w-2 h-2 rounded-full bg-[var(--slate-50)] animate-pulse" />
                  <span>Status: Connected &middot; Resilient In-Memory Fallback Active</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          TAB 3: EXECUTIVE STAFF PAYROLL VAULT
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "payroll" && (
        <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[var(--slate-50)] text-[var(--brand-green-hover)] flex items-center justify-center border border-[var(--ink)]/20">
                <DollarSign size={16} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--text-heading)]">Executive Staff Compensation &amp; Payroll Vault</h3>
                <p className="text-[11px] text-[var(--text-muted)]">Total monthly liabilities and individual staff compensation</p>
              </div>
            </div>
            <Link
              to="/staff"
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-heading)] hover:bg-[var(--slate-700)]"
            >
              <span>Manage Staff</span>
              <ExternalLink size={12} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)]">
              <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Active Staff Count</p>
              <p className="text-xl font-bold text-[var(--text-heading)] mt-1">{staffList.length} Members</p>
            </div>
            <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)]">
              <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Total Monthly Payroll Burden</p>
              <p className="text-xl font-bold text-[var(--text-heading)] mt-1">₹{totalMonthlyPayroll.toLocaleString("en-IN")}</p>
            </div>
            <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)]">
              <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Payroll Run Status</p>
              <p className="text-xl font-bold text-[var(--brand-green-hover)] mt-1">{payrollList.length > 0 ? "Disbursed" : "Ready for Run"}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--canvas)] border-b border-[var(--border)] text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Staff Name</th>
                  <th className="py-2.5 px-3">Role / Department</th>
                  <th className="py-2.5 px-3 text-right">Base Salary (Admin View)</th>
                  <th className="py-2.5 px-3">Bank Account</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {staffList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[var(--text-muted)]">
                      No staff members configured. Add employees in the Staff Management section.
                    </td>
                  </tr>
                ) : (
                  staffList.map((st) => (
                    <tr key={st.id} className="hover:bg-[var(--canvas)]">
                      <td className="py-2.5 px-3 font-semibold text-[var(--text-heading)]">{st.name}</td>
                      <td className="py-2.5 px-3 text-[var(--text-secondary)]">{st.role || "Staff"}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[var(--text-heading)] font-mono">
                        ₹{Number(st.salary || 0).toLocaleString("en-IN")}/mo
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--text-secondary)]">
                        {st.bankAccount ? st.bankAccount : "Direct Cash Payout"}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="inline-block text-[10px] font-bold text-[var(--text-heading)]">
                          Active
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          TAB 4: USER DIRECTORY & ACCESS CONTROL
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "users" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            <div className="card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0">
                <Users size={18} />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">Total Registered Users</p>
                <p className="text-lg font-bold text-[var(--text-heading)]">{totalUsers}</p>
              </div>
            </div>

            <div className="card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-secondary)] border border-[var(--border)] flex items-center justify-center shrink-0">
                <UserCheck size={18} />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">Active Accounts</p>
                <p className="text-lg font-bold text-[var(--text-heading)]">{activeUsers}</p>
              </div>
            </div>

            <div className="card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)] border border-[var(--border)] flex items-center justify-center shrink-0">
                <Shield size={18} />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">Administrators</p>
                <p className="text-lg font-bold text-[var(--text-heading)]">
                  {usersList.filter((u) => u.role === "ADMIN").length}
                </p>
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="p-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
              <div className="relative max-w-sm w-full">
                <Search
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                  size={15}
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, email, or role…"
                  className="w-full pl-9 pr-3.5 py-2 text-xs border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-medium bg-[var(--canvas)]"
                />
              </div>
              <span className="text-xs text-[var(--text-muted)] font-medium">
                Showing {filteredUsers.length} of {usersList.length} users
              </span>
            </div>

            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center text-[var(--text-muted)] gap-2">
                <div className="w-7 h-7 rounded-full border-2 bg-[var(--ink)] border-t-transparent animate-spin" />
                <p className="text-xs font-medium">Loading user accounts...</p>
              </div>
            ) : !usersList.length ? (
              <div className="py-16 text-center text-[var(--text-muted)]">
                <Users size={36} className="mx-auto text-[var(--text-muted)] mb-2" />
                <p className="text-sm font-semibold text-[var(--text-secondary)]">No users found</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">Staff accounts registered in your database will appear here</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--canvas)] border-b border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Email Address</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Account Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {filteredUsers.map((u) => (
                      <tr key={u.id || u._id} className="hover:bg-[var(--canvas)] transition">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-[var(--slate-50)] text-[var(--brand-green-hover)] font-bold text-xs flex items-center justify-center border border-[var(--ink)]/20 uppercase">
                              {u.name ? u.name.charAt(0) : "U"}
                            </div>
                            <span className="font-semibold text-[var(--text-heading)]">{u.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[var(--text-secondary)] font-mono text-[11px]">
                          {u.email}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block text-[10px] font-bold uppercase tracking-wider ${ u.role === "ADMIN" ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}
                          >
                            {u.role || "USER"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold ${ u.isActive ? "text-[var(--text-heading)]" : "text-[var(--text-secondary)]" }`}
                          >
                            {u.isActive ? (
                              <>
                                <CheckCircle2 size={11} className="text-[var(--text-secondary)]" />
                                <span>Active</span>
                              </>
                            ) : (
                              <>
                                <XCircle size={11} className="text-[var(--text-muted)]" />
                                <span>Inactive</span>
                              </>
                            )}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          TAB 5: CA REFERRALS & PAYOUTS
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "referrals" && (
        <div className="bg-[#EAF7F0] -mx-4 sm:-mx-6 -mb-6 p-4 rounded-[var(--radius-panel)] border border-[#F7F8F7]">
          <SuperAdminReferrals />
        </div>
      )}

      {activeTab === "ecosystem" && <EcosystemAdminTab />}
    </div>
  );
}
