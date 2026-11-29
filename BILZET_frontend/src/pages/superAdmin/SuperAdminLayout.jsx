import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../store/auth";
import Logo from "../../components/common/Logo";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Contact,
  Sliders,
  LogOut,
  ExternalLink,
  Shield,
  Sparkles,
  Menu,
  X,
  Server,
  Gift,
} from "lucide-react";

const adminNav = [
  { label: "Platform Overview", path: "/app-admin", icon: LayoutDashboard, exact: true },
  { label: "Users & Shops", path: "/app-admin/users", icon: Users },
  { label: "Subscriptions & Plans", path: "/app-admin/subscriptions", icon: CreditCard },
  { label: "Global Customers", path: "/app-admin/customers", icon: Contact },
  { label: "CA Referrals & Payouts", path: "/app-admin/referrals", icon: Gift },
  { label: "Platform Settings", path: "/app-admin/settings", icon: Sliders },
];

export default function SuperAdminLayout({ children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    nav("/app-admin/login");
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-body)] flex flex-col font-sans">
      {/* Top Super Admin Banner */}
      <header className="h-16 bg-[var(--surface)] border-b border-[var(--border)] px-6 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-[var(--text-heading)] hover:bg-[var(--indigo-50)]"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          {/* Logo */}
          <div className="flex items-center gap-3">
            <Logo variant="full" theme="light" size="sm" />
            <span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-heading)]">
              SUPER ADMIN
            </span>
          </div>
        </div>

        {/* Status Indicator & Profile */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--surface-soft)] border border-[var(--border)] text-[var(--text-heading)] text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-[var(--indigo-600)] animate-pulse" />
            Master Mode: Vickyms2app@gmail.com
          </div>

          <a
            href="/dashboard"
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--surface)] hover:bg-[var(--indigo-50)] text-xs font-bold text-[var(--text-heading)] border border-[var(--border-strong)] transition"
          >
            <ExternalLink size={13} />
            Regular Shop POS
          </a>

          <button
            onClick={handleLogout}
            title="Log Out"
            className="p-2 rounded-[var(--radius-control)] text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--indigo-50)] transition"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar (--navy-800) */}
        <aside
          className={`fixed md:sticky top-16 h-[calc(100vh-4rem)] w-64 bg-[var(--navy-800)] text-[var(--on-navy)] border-r border-[var(--navy-900)] flex flex-col justify-between p-4 z-30 transition-transform duration-300 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}
        >
          {/* Navigation Links */}
          <div className="space-y-1">
            <div className="text-[11px] font-medium uppercase tracking-[0.25px] text-[var(--on-navy-muted)] px-2.5 py-1.5">
              Platform Controls
            </div>
            {adminNav.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? location.pathname === item.path
                : location.pathname.startsWith(item.path);

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.exact}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-[7px] text-[13px] transition-[background-color,color] duration-180 ${
                    isActive
                      ? "bg-[var(--navy-700)] text-[var(--on-navy)] font-bold border-l-[3px] border-[var(--on-navy)]"
                      : "text-[var(--on-navy-muted)] font-medium hover:text-[var(--on-navy)] hover:bg-[var(--navy-700)]/60"
                  }`}
                >
                  <Icon size={15} className={isActive ? "text-[var(--on-navy)]" : "text-[var(--on-navy-muted)]"} />
                  {item.label}
                </NavLink>
              );
            })}
          </div>

          {/* User info in sidebar bottom */}
          <div className="pt-4 border-t border-[var(--navy-900)] space-y-3">
            <div className="p-3 rounded-[var(--radius-control)] bg-[var(--navy-900)] border border-[var(--navy-700)]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[var(--navy-700)] grid place-items-center text-[var(--on-navy)]">
                  <Shield size={14} className="text-[var(--on-navy)]" />
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-bold text-[var(--on-navy)] truncate">admin</p>
                  <p className="text-[10px] text-[var(--on-navy-muted)] truncate">Vickyms2app@gmail.com</p>
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-[var(--on-navy-muted)] hover:text-[var(--on-navy)] hover:bg-[var(--navy-700)] border border-transparent transition"
            >
              <LogOut size={14} />
              Sign Out Master
            </button>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-[#F4F5FB]">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
