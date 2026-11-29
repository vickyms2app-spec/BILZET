import { Navigate } from "react-router-dom";
import { useAuth } from "../../store/auth";
import { ShieldAlert, ArrowRight, Lock } from "lucide-react";

export const SUPER_ADMIN_EMAIL = "vickyms2app@gmail.com";

export default function SuperAdminRoute({ children }) {
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#FAFAFA] text-[#0A0A0A]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-[var(--radius-control)] border-3 border-[#F4F4F5] border-t-[#0A0A0A] animate-spin" />
          <p className="text-sm font-semibold tracking-wider text-[#0A0A0A] uppercase">
            Verifying Master Credentials…
          </p>
        </div>
      </div>
    );
  }

  // Not logged in at all -> Go to dedicated super admin login
  if (!user) {
    return <Navigate to="/app-admin/login" replace />;
  }

  // Logged in as someone else -> Show unauthorized lock screen
  const isSuperAdmin = (user.email || "").toLowerCase() === SUPER_ADMIN_EMAIL;
  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#FAFAFA] p-6 text-[#0A0A0A]">
        <div className="max-w-md w-full rounded-[var(--radius-panel)] bg-white border border-[#F4F4F5] p-8 text-center shadow-xl">
          <div className="w-14 h-14 rounded-[var(--radius-panel)] bg-[#F4F4F5] border border-[#E4E4E7] grid place-items-center text-[#0A0A0A] mx-auto mb-5">
            <ShieldAlert size={28} />
          </div>
          <h2 className="text-xl font-bold mb-2 text-[#0A0A0A]">Restricted Platform Control</h2>
          <p className="text-sm text-[#0A0A0A] mb-6 leading-relaxed">
            The Application Admin Panel is strictly reserved for the platform master admin (<span className="text-[#0A0A0A] font-mono font-medium">{SUPER_ADMIN_EMAIL}</span>).
            <br />
            You are currently signed in as <span className="text-[#0A0A0A] font-medium">{user.email}</span>.
          </p>
          <div className="space-y-3">
            <button
              onClick={() => {
                logout();
                window.location.href = "/app-admin/login";
              }}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-[var(--radius-control)] font-bold text-sm bg-[#F4F4F5] hover:bg-[#F4F4F5] text-[#0A0A0A] transition-all"
            >
              <Lock size={15} />
              Sign in as Platform Admin
            </button>
            <a
              href="/dashboard"
              className="block w-full py-2.5 text-xs font-semibold text-[#A1A1AA] hover:text-[#0A0A0A] transition"
            >
              Return to Shop Dashboard →
            </a>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
