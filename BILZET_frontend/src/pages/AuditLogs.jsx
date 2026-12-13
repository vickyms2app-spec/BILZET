import { useState, useEffect } from "react";
import {
  History,
  Filter,
  RefreshCw,
  Shield,
  User,
  Clock,
  ArrowUpRight,
  Database,
  Lock,
} from "lucide-react";
import { auditLogsApi } from "../api";
import { apiError } from "../api/http";
import ApiErrorBanner from "../components/common/ApiErrorBanner";
import SearchBar from "../components/common/SearchBar";
import Button from "../components/common/Button";

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [filterModule, setFilterModule] = useState("ALL");
  const [search, setSearch] = useState("");

  const loadData = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await auditLogsApi.list();
      setLogs(res?.logs || []);
    } catch (err) {
      setLoadError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredLogs = logs.filter((log) => {
    const matchesModule = filterModule === "ALL" || log.module === filterModule;
    const matchesSearch =
      log.action?.toLowerCase().includes(search.toLowerCase()) ||
      log.userName?.toLowerCase().includes(search.toLowerCase()) ||
      log.details?.toLowerCase().includes(search.toLowerCase());
    return matchesModule && matchesSearch;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto fade-up">
      <ApiErrorBanner error={loadError} onRetry={loadData} />
      {/* â”€â”€ Page Header â”€â”€ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[var(--radius-panel)] border border-[var(--border)]">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)] border border-[var(--border)] flex items-center justify-center shrink-0">
            <History size={22} />
          </div>
          <div>
            <h1 className="page-title">
              Audit Trail &amp; Security Log
            </h1>
            <p className="page-desc">
              Immutable activity records tracking financial actions, stock updates and user sessions.
            </p>
          </div>
        </div>

        <Button
          variant="neutral"
          size="sm"
          icon={RefreshCw}
          loading={loading}
          onClick={loadData}
        >
          Refresh Feed
        </Button>
      </div>

      {/* â”€â”€ Filter & Search Bar â”€â”€ */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-[var(--radius-panel)] border border-[var(--border)]">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto p-1 bg-[var(--canvas)] rounded-[var(--radius-control)] border border-[var(--border)]">
          {[
            { id: "ALL", label: "All Modules" },
            { id: "SALES", label: "Billing & Sales" },
            { id: "INVENTORY", label: "Inventory & Warehouses" },
            { id: "PURCHASES", label: "Purchases" },
            { id: "STAFF", label: "Staff & Payroll" },
            { id: "AUTH", label: "Auth & Security" },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setFilterModule(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                filterModule === m.id
                  ? "bg-white text-[var(--text-heading)] font-bold"
                  : "text-[var(--text-secondary)] hover:bg-[var(--slate-600)]"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-72">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search action, user, details..."
          />
        </div>
      </div>

      {/* â”€â”€ Audit Logs Feed â”€â”€ */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3">
          <RefreshCw size={24} className="animate-spin text-[var(--text-heading)]" />
          <p className="text-xs text-[var(--text-secondary)]">Querying security audit logs…</p>
        </div>
      ) : (
        <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--canvas)] border-b border-[var(--border)] text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Operator / User</th>
                  <th className="py-3 px-4">Module</th>
                  <th className="py-3 px-4">Action Recorded</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4">Client IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-[var(--text-muted)]">
                      No security events recorded under this criteria.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[var(--canvas)] transition">
                      <td className="py-3 px-4 font-mono text-[var(--text-secondary)] whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[var(--canvas)] text-[var(--text-secondary)] font-bold flex items-center justify-center text-[10px]">
                            {(log.userName || "U").charAt(0).toUpperCase()}
                          </div>
                          <span className="font-semibold text-[var(--text-heading)]">
                            {log.userName || log.user?.name || "System"}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-bold text-[var(--text-secondary)]">
                          {log.module || "SYSTEM"}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[var(--text-secondary)]">{log.action}</td>
                      <td className="py-3 px-4 text-[var(--text-secondary)] max-w-sm truncate">
                        {log.details || "—"}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[var(--text-muted)]">
                        {log.ipAddress || "127.0.0.1"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
