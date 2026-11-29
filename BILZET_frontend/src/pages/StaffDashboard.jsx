import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  FilePlus,
  Users,
  Calendar,
  DollarSign,
  TrendingUp,
  Receipt,
  UserCheck,
  Shield,
  ArrowRight,
  RefreshCw,
  Sparkles,
  Timer,
  ChevronRight,
  Key,
  Layers,
  Lock,
} from "lucide-react";
import { useAuth } from "../store/auth";
import { usePermissions } from "../hooks/usePermissions";
import { staffApi, salesApi } from "../api";
import TeamManagement from "../components/team/TeamManagement";

export default function StaffDashboard({ defaultTab }) {
  const { user } = useAuth();
  const { hasPermission, isOwner, isSuperAdmin } = usePermissions();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Determine permissions
  const canManageTeam = isOwner || isSuperAdmin || hasPermission("team.view") || hasPermission("team.manage");

  // Determine initial tab: users (for admin) or clock (for regular staff)
  const queryTab = searchParams.get("tab");
  const initialTab = defaultTab || queryTab || (canManageTeam ? "users" : "clock");
  const [activeTab, setActiveTabState] = useState(initialTab);

  const setActiveTab = (tab) => {
    setActiveTabState(tab);
    setSearchParams({ tab });
  };

  // Attendance states
  const [attendanceToday, setAttendanceToday] = useState(null);
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [loadingAttendance, setLoadingAttendance] = useState(true);
  const [punching, setPunching] = useState(false);

  // Personal sales states
  const [mySales, setMySales] = useState([]);
  const [salesLoading, setSalesLoading] = useState(false);

  // Feedback toast
  const [feedback, setFeedback] = useState({ message: "", type: "success" });

  const showNotification = (message, type = "success") => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback({ message: "", type: "success" }), 4500);
  };

  // Live timer for active shift
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadAttendance = async () => {
    setLoadingAttendance(true);
    try {
      const [todayRes, historyRes] = await Promise.all([
        staffApi.getMyAttendanceToday().catch(() => null),
        staffApi.getMyAttendanceHistory({ limit: 7 }).catch(() => ({ attendances: [] })),
      ]);
      setAttendanceToday(todayRes?.attendance || todayRes || null);
      setAttendanceHistory(historyRes?.attendances || []);
    } catch (err) {
      console.warn("Failed to load attendance state:", err);
    } finally {
      setLoadingAttendance(false);
    }
  };

  const loadMySales = async () => {
    if (!hasPermission("billing.view") && !hasPermission("billing.create") && !isOwner) {
      return;
    }
    setSalesLoading(true);
    try {
      const res = await salesApi.mySales({ limit: 10 }).catch(() => ({ sales: [] }));
      setMySales(res?.sales || []);
    } catch (err) {
      console.warn("Failed to load personal sales:", err);
    } finally {
      setSalesLoading(false);
    }
  };

  useEffect(() => {
    loadAttendance();
    loadMySales();
  }, []);

  const isCheckedIn = Boolean(attendanceToday?.checkIn && !attendanceToday?.checkOut);
  const isShiftCompleted = Boolean(attendanceToday?.checkIn && attendanceToday?.checkOut);

  // Elapsed time if currently checked in
  const elapsedMinutes = useMemo(() => {
    if (!isCheckedIn || !attendanceToday?.checkIn) return 0;
    const start = new Date(attendanceToday.checkIn).getTime();
    const diffMs = currentTime.getTime() - start;
    return Math.max(0, Math.floor(diffMs / 60000));
  }, [isCheckedIn, attendanceToday, currentTime]);

  const handleCheckIn = async () => {
    setPunching(true);
    try {
      const res = await staffApi.checkInSelf();
      setAttendanceToday(res?.attendance || res);
      showNotification("Checked in successfully! Shift started.", "success");
      loadAttendance();
    } catch (err) {
      showNotification(err?.response?.data?.message || "Check-in failed.", "error");
    } finally {
      setPunching(false);
    }
  };

  const handleCheckOut = async () => {
    setPunching(true);
    try {
      const res = await staffApi.checkOutSelf();
      setAttendanceToday(res?.attendance || res);
      const hours = res?.attendance?.workingHours || res?.attendance?.hours || "0";
      showNotification(`Checked out successfully! Total shift time: ${hours} hours.`, "success");
      loadAttendance();
    } catch (err) {
      showNotification(err?.response?.data?.message || "Check-out failed.", "error");
    } finally {
      setPunching(false);
    }
  };

  // Sales aggregates
  const todaySalesCount = mySales.length;
  const todaySalesTotal = mySales.reduce((sum, s) => sum + (Number(s.grandTotal) || 0), 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {feedback.message && (
        <div
          className={`flex items-center gap-3 p-3.5 rounded-[var(--radius-control)] border text-sm font-medium ${
            feedback.type === "error"
              ? "bg-[var(--surface)] border-[var(--indigo-600)] text-[var(--text-heading)]"
              : "bg-[var(--surface-soft)] border-[var(--border)] text-[var(--text-heading)]"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="w-4 h-4 text-[var(--text-heading)] shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* â”€â”€ COMPACT APPLE-INSPIRED HEADER â”€â”€ */}
      <div className="bg-white rounded-[var(--radius-panel)] border border-[#F8F9FE] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-[#1F2340] tracking-tight">
              Team &amp; Sub-Users
            </h1>
            <p className="text-sm text-[#1F2340] mt-0.5">
              Manage your team members, roles, and permissions.
            </p>
          </div>

          {/* Digital Clock & Shift Status Component */}
          <div className="flex items-center gap-3.5 bg-[#F4F5FB] border border-[#F8F9FE] rounded-[var(--radius-control)] px-3.5 py-2 shrink-0 self-start md:self-auto">
            <div className="flex items-center gap-2 text-xs font-medium text-[#1F2340]">
              <Clock className="w-3.5 h-3.5 text-[#1F2340]" />
              <span className="font-mono text-[#1F2340] font-semibold text-xs tracking-wide">
                {currentTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </span>
            </div>
            <div className="h-3.5 w-px bg-[#F8F9FE]" />
            <div className="flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  isCheckedIn ? "bg-[var(--surface-soft)] animate-pulse" : isShiftCompleted ? "bg-[#1F2340]" : "bg-[var(--surface-soft)]"
                }`}
              />
              <span className="text-xs font-medium text-[#1F2340]">
                {isCheckedIn ? "On Duty" : isShiftCompleted ? "Shift Done" : "Not Started"}
              </span>
            </div>
          </div>
        </div>

        {/* â”€â”€ WORKSPACE NAVIGATION TABS (macOS Segmented Style) â”€â”€ */}
        <div className="flex items-center gap-1.5 mt-5 pt-4 border-t border-[#F8F9FE] overflow-x-auto">
          {canManageTeam && (
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "users"
                  ? "bg-[#F4F5FB] text-[#1F2340] border border-[#F8F9FE] font-semibold"
                  : "text-[#1F2340] hover:text-[#1F2340] hover:bg-[#F4F5FB]"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Team &amp; Sub-Users</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab("clock")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "clock"
                ? "bg-[#F4F5FB] text-[#1F2340] border border-[#F8F9FE] font-semibold"
                : "text-[#1F2340] hover:text-[#1F2340] hover:bg-[#F4F5FB]"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Daily Shift Clock</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("sales")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "sales"
                ? "bg-[#F4F5FB] text-[#1F2340] border border-[#F8F9FE] font-semibold"
                : "text-[#1F2340] hover:text-[#1F2340] hover:bg-[#F4F5FB]"
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Personal Sales ({todaySalesCount})</span>
          </button>

          {!canManageTeam && (
            <button
              type="button"
              onClick={() => setActiveTab("my_permissions")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "my_permissions"
                  ? "bg-[#F4F5FB] text-[#1F2340] border border-[#F8F9FE] font-semibold"
                  : "text-[#1F2340] hover:text-[#1F2340] hover:bg-[#F4F5FB]"
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>My Role &amp; Access</span>
            </button>
          )}
        </div>
      </div>

      {/* â”€â”€ TAB 1: TEAM & SUB-USERS (ADMIN RBAC WORKSPACE) â”€â”€ */}
      {canManageTeam && activeTab === "users" && (
        <div className="space-y-6">
          <TeamManagement />
        </div>
      )}

      {/* â”€â”€ TAB 2: DAILY SHIFT PUNCH CLOCK (NO SHORTCUTS UI) â”€â”€ */}
      {activeTab === "clock" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            {/* Self Attendance Clock */}
            <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-[var(--surface-soft)] text-[var(--text-heading)] rounded-[var(--radius-control)]">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[var(--text-heading)] text-sm sm:text-base">
                      Daily Shift Punch Clock
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Self check-in and check-out for today
                    </p>
                  </div>
                </div>

                <button
                  onClick={loadAttendance}
                  title="Refresh attendance status"
                  className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-secondary)] rounded-lg transition"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingAttendance ? "animate-spin" : ""}`} />
                </button>
              </div>

              {/* Shift Metrics */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-control)] p-3 text-center">
                  <span className="text-[11px] font-medium text-[var(--text-muted)] block">Check-in</span>
                  <span className="text-sm font-bold text-[var(--text-heading)] font-mono">
                    {attendanceToday?.checkIn
                      ? new Date(attendanceToday.checkIn).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                      : "—"}
                  </span>
                </div>

                <div className="bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-control)] p-3 text-center">
                  <span className="text-[11px] font-medium text-[var(--text-muted)] block">Check-out</span>
                  <span className="text-sm font-bold text-[var(--text-heading)] font-mono">
                    {attendanceToday?.checkOut
                      ? new Date(attendanceToday.checkOut).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                      : "—"}
                  </span>
                </div>

                <div className="bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-control)] p-3 text-center">
                  <span className="text-[11px] font-medium text-[var(--text-muted)] block">Duration</span>
                  <span className="text-sm font-bold text-[var(--text-heading)] font-mono">
                    {isCheckedIn
                      ? `${Math.floor(elapsedMinutes / 60)}h ${elapsedMinutes % 60}m`
                      : attendanceToday?.workingHours
                      ? `${attendanceToday.workingHours} hrs`
                      : "0 hrs"}
                  </span>
                </div>
              </div>

              {/* Punch In / Out Actions */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                {!isCheckedIn ? (
                  <button
                    type="button"
                    onClick={handleCheckIn}
                    disabled={punching || isShiftCompleted}
                    className="w-full py-3.5 px-6 rounded-[var(--radius-control)] font-bold text-sm bg-[var(--indigo-600)] hover:bg-[#1F2340] text-[var(--text-heading)] disabled:opacity-50 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{punching ? "Punching..." : isShiftCompleted ? "Shift Already Completed Today" : "Punch In / Start Shift"}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCheckOut}
                    disabled={punching}
                    className="w-full py-3.5 px-6 rounded-[var(--radius-control)] font-bold text-sm bg-[#1F2340] hover:bg-[#1F2340] text-white disabled:opacity-50 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Timer className="w-4 h-4" />
                    <span>{punching ? "Punching Out..." : "Punch Out / End Shift"}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Attendance History */}
            <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 sm:p-6 space-y-4">
              <h4 className="font-bold text-[var(--text-heading)] text-sm">Recent Shifts (Last 7 Days)</h4>
              {attendanceHistory.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] text-center py-6">No shift logs found for this week.</p>
              ) : (
                <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[var(--radius-control)] overflow-hidden">
                  {attendanceHistory.map((att, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between text-xs hover:bg-[var(--bg-page)]">
                      <div>
                        <span className="font-bold text-[var(--text-heading)] font-mono">
                          {new Date(att.date || att.createdAt).toLocaleDateString()}
                        </span>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          In: {att.checkIn ? new Date(att.checkIn).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"} | Out: {att.checkOut ? new Date(att.checkOut).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-[var(--text-heading)]">
                        {att.workingHours ? `${att.workingHours} hrs` : "PRESENT"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Quick Performance Summary */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border)]">
                <div className="p-2 bg-[var(--surface-soft)] text-[var(--text-secondary)] rounded-[var(--radius-control)]">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm">Shift Performance</h3>
                  <p className="text-xs text-[var(--text-muted)]">Bills processed during your shift</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-control)] p-3.5 space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">My Invoices</span>
                  <div className="text-xl font-bold text-[var(--text-heading)]">{todaySalesCount}</div>
                </div>
                <div className="bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-control)] p-3.5 space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">Total Revenue</span>
                  <div className="text-xl font-bold text-[var(--text-secondary)]">₹{todaySalesTotal.toLocaleString()}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("sales")}
                className="w-full py-2.5 border border-[var(--border)] hover:bg-[var(--bg-page)] rounded-[var(--radius-control)] text-xs font-bold text-[var(--text-heading)] flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <span>View Full Sales Register</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* â”€â”€ TAB 3: PERSONAL SALES PERFORMANCE REGISTER â”€â”€ */}
      {activeTab === "sales" && (
        <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-[var(--surface-soft)] text-[var(--text-secondary)] rounded-[var(--radius-control)]">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-[var(--text-heading)] text-base">
                  Personal Sales Performance Register
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Detailed checkout receipts and sales logged under your staff ID
                </p>
              </div>
            </div>

            <button
              onClick={loadMySales}
              title="Refresh personal sales"
              className="p-2 text-[var(--text-muted)] hover:text-[var(--text-secondary)] rounded-lg transition border border-[var(--border)]"
            >
              <RefreshCw className={`w-4 h-4 ${salesLoading ? "animate-spin" : ""}`} />
            </button>
          </div>

          {/* Sales Aggregate Counters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-1">
              <span className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">Total Bills Processed</span>
              <div className="text-2xl font-bold text-[var(--text-heading)]">{todaySalesCount} invoices</div>
              <div className="text-[11px] text-[var(--text-secondary)]">Processed through POS terminal</div>
            </div>

            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-4 space-y-1">
              <span className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">Total Sales Value</span>
              <div className="text-2xl font-bold text-[var(--text-heading)]">₹{todaySalesTotal.toLocaleString()}</div>
              <div className="text-[11px] text-[var(--text-secondary)]">Generated revenue for store</div>
            </div>
          </div>

          {/* Invoices Table */}
          {salesLoading ? (
            <p className="text-center text-xs text-[var(--text-muted)] py-10">Loading sales records…</p>
          ) : mySales.length === 0 ? (
            <div className="text-center py-12 text-[var(--text-muted)] bg-[var(--bg-page)] rounded-[var(--radius-panel)] border border-[var(--border)]">
              <Receipt className="w-10 h-10 mx-auto text-[var(--text-muted)] mb-2" />
              <p className="text-sm font-semibold text-[var(--text-secondary)]">No personal sales recorded</p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">Bills completed at POS checkout will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-[var(--border)] rounded-[var(--radius-control)]">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--bg-page)] border-b border-[var(--border)] text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Grand Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {mySales.map((s) => (
                    <tr key={s.id || s._id} className="hover:bg-[var(--bg-page)]">
                      <td className="py-3 px-4 font-mono font-bold text-[var(--text-heading)]">{s.invoiceNumber}</td>
                      <td className="py-3 px-4 text-[var(--text-secondary)]">{new Date(s.createdAt).toLocaleDateString()}</td>
                      <td className="py-3 px-4 text-[var(--text-secondary)]">{s.customer?.name || "Walk-in Customer"}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block text-[10px] font-bold ${ s.paymentStatus === "PAID" ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}
                        >
                          {s.paymentStatus || "PAID"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[var(--text-heading)] font-mono">
                        ₹{Number(s.grandTotal).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* â”€â”€ TAB 4: MY ROLE & ACCESS (FOR NON-ADMIN STAFF) â”€â”€ */}
      {!canManageTeam && activeTab === "my_permissions" && (
        <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border)]">
            <div className="p-2 bg-[var(--surface-soft)] text-[var(--text-heading)] rounded-[var(--radius-control)]">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[var(--text-heading)] text-base">
                Your Assigned Role &amp; Permissions
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Current role: <strong>{user?.role || "STAFF"}</strong>
              </p>
            </div>
          </div>

          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Your business administrator has granted your user account controlled access to store modules based on role-based security. Contact your store manager or administrator if you require additional authorizations.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-page)] space-y-1">
              <span className="font-bold text-[var(--text-heading)]">Billing &amp; Invoicing</span>
              <p className="text-[11px] text-[var(--text-secondary)]">Create, view, and print sales invoices</p>
              <span className="inline-block text-[10px] font-bold text-[var(--text-heading)] mt-1">
                ✓ Allowed
              </span>
            </div>

            <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-page)] space-y-1">
              <span className="font-bold text-[var(--text-heading)]">Product &amp; Price Lookup</span>
              <p className="text-[11px] text-[var(--text-secondary)]">Scan barcodes and view item prices</p>
              <span className="inline-block text-[10px] font-bold text-[var(--text-heading)] mt-1">
                ✓ Allowed
              </span>
            </div>

            <div className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-page)] space-y-1">
              <span className="font-bold text-[var(--text-heading)]">Customer Directory</span>
              <p className="text-[11px] text-[var(--text-secondary)]">Add walk-in clients during billing checkout</p>
              <span className="inline-block text-[10px] font-bold text-[var(--text-heading)] mt-1">
                ✓ Allowed
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
