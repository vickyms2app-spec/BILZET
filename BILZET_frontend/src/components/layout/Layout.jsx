import { useState, useMemo, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  Plus,
  FilePlus,
  FileText,
  Boxes,
  Package,
  Users,
  Percent,
  Briefcase,
  Star,
  CreditCard,
  LifeBuoy,
  Settings,
  ShoppingBag,
  Truck,
  Receipt,
  DollarSign,
  BarChart3,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LogOut,
  Shield,
  Warehouse,
  ArrowRightLeft,
  UserCheck,
  ShoppingBag as OnlineIcon,
  MessageSquare,
  History,
  FileCheck,
  RotateCcw,
  ClipboardList,
  Wallet,
  RefreshCw,
  Search,
  Crown,
  Store,
  ChevronUp,
  Sun,
  Moon,
  Sparkles,
  Bell,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  Lock,
  Unlock,
  CalendarCheck2,
  ShieldCheck,
  Building2,
  Scale,
  CheckSquare,
  Flag,
  Paperclip,
  FileSpreadsheet,
  SlidersHorizontal,
  Activity,
  Gift,
  FolderCheck,
  Keyboard,
} from "lucide-react";
import { useAuth } from "../../store/auth";
import { useStore } from "../../store/storeContext";
import { useConnectionStatus } from "../../hooks/useConnectionStatus";
import Logo from "../common/Logo";
import { hasClerk } from "../../config/clerk";
import { customersApi, productsApi, salesApi, settingsApi, staffApi } from "../../api";
import { isAdminEmail, isAdminUser, isSuperAdminUser } from "../../utils/security";
import { useSecurityStore } from "../../store/securityStore";
import { usePermissions } from "../../hooks/usePermissions";
import StoreSwitcher from "../common/StoreSwitcher";
import NotificationBell from "../common/NotificationBell";
import KeyboardShortcutsModal from "../common/KeyboardShortcutsModal";
import NewBillButton from "../common/NewBillButton";

const SUPER_ADMIN_NAV_SECTIONS = [
  {
    title: "OVERVIEW",
    key: "sa_overview",
    items: [
      { label: "Platform Dashboard", path: "/admin", icon: LayoutGrid },
      { label: "Platform Analytics", path: "/admin/analytics", icon: BarChart3 },
    ],
  },
  {
    title: "MANAGEMENT",
    key: "sa_management",
    items: [
      { label: "User Management", path: "/admin/users", icon: Users },
      { label: "Business Management", path: "/admin/businesses", icon: Building2 },
    ],
  },
  {
    title: "TEAM & MANAGEMENT",
    key: "sa_team_management",
    items: [
      { label: "Dealer Connect", path: "/admin/dealers", icon: Briefcase },
      { label: "CA Connect", path: "/admin/cas", icon: ShieldCheck },
    ],
  },
  {
    title: "APPROVALS",
    key: "sa_approvals",
    items: [
      { label: "Business Applications", path: "/admin/approvals/business", icon: Building2 },
      { label: "Dealer Applications", path: "/admin/approvals/dealer", icon: Briefcase },
      { label: "CA Applications", path: "/admin/approvals/ca", icon: CheckSquare },
    ],
  },
  {
    title: "SUBSCRIPTION & PLANS",
    key: "sa_subscriptions",
    items: [
      { label: "Subscription Management", path: "/admin/subscriptions", icon: CreditCard },
    ],
  },
  {
    title: "FINANCE",
    key: "sa_finance",
    items: [
      { label: "Payment Management", path: "/admin/payments", icon: Receipt },
      { label: "Commission Management", path: "/admin/commissions", icon: DollarSign },
      { label: "Payout Management", path: "/admin/payouts", icon: Wallet },
    ],
  },
  {
    title: "COMMUNICATION",
    key: "sa_communication",
    items: [
      { label: "Notification Center", path: "/admin/notifications", icon: Bell },
      { label: "Support Tickets", path: "/admin/support", icon: LifeBuoy },
      { label: "Communication Center", path: "/admin/communication", icon: MessageSquare },
    ],
  },
  {
    title: "SECURITY",
    key: "sa_security",
    items: [
      { label: "Roles and Permissions", path: "/admin/roles", icon: Shield },
      { label: "Audit Logs", path: "/admin/audit-logs", icon: History },
      { label: "Admin Console and Vault", path: "/admin/vault", icon: Lock },
    ],
  },
  {
    title: "SETTINGS",
    key: "sa_settings",
    items: [
      { label: "Platform Settings", path: "/admin/settings", icon: SlidersHorizontal },
    ],
  },
];

const caMainNavItems = [
  { label: "CA Dashboard", path: "/ca-portal/dashboard", icon: LayoutGrid },
  { label: "Clients", path: "/ca-portal/clients", icon: Building2 },
  { label: "GST & Tax", path: "/ca-portal/gst", icon: Percent },
  { label: "Audit & Workpapers", path: "/ca-portal/pipeline", icon: Activity },
  { label: "Documents", path: "/ca-portal/documents", icon: FolderCheck },
];

const caBottomNavItems = [
  { label: "Refer & Earn", path: "/ca-portal/referral", icon: Gift },
  { label: "Settings", path: "/ca-portal/settings", icon: Settings },
];

const caNavSections = [
  {
    title: "",
    key: "ca_main",
    items: caMainNavItems,
  },
  {
    title: "",
    key: "ca_bottom",
    items: caBottomNavItems,
  },
];

const navSections = [
  {
    title: "OVERVIEW",
    key: "overview",
    items: [
      { label: "Dashboard", path: "/dashboard", icon: LayoutGrid },
      { label: "Reports & Analytics", path: "/reports", icon: BarChart3 },
    ],
  },
  {
    title: "SALES",
    key: "sales",
    items: [
      { label: "New Bill", path: "/billing", icon: Plus },
      { label: "Customers", path: "/customers", icon: Users },
      { label: "Quotations", path: "/quotations", icon: ClipboardList },
      { label: "Invoices", path: "/invoices", icon: FileText, highlight: true },
      { label: "Credit Notes & Returns", path: "/sales/returns", icon: RotateCcw },
    ],
  },
  {
    title: "PURCHASE",
    key: "purchases",
    items: [
      { label: "Purchase Invoices", path: "/purchases", icon: ShoppingBag },
      { label: "Purchase Orders", path: "/purchases/orders", icon: ClipboardList },
    ],
  },
  {
    title: "INVENTORY",
    key: "inventory",
    items: [
      { label: "Products & Services", path: "/products", icon: Package },
      { label: "Stock Management", path: "/inventory", icon: Boxes },
    ],
  },
  {
    title: "FINANCE",
    key: "finance",
    items: [
      { label: "Expenses", path: "/expenses", icon: Wallet },
      { label: "Payment Collection", path: "/sales/payments-in", icon: DollarSign },
    ],
  },
  {
    title: "SUBSCRIPTION & PLANS",
    key: "subscription_plans",
    items: [
      { label: "Available Subscription Plans", path: "/subscription", icon: CreditCard },
      { label: "Plan Comparison", path: "/subscription?view=compare", icon: Scale },
      { label: "Upgrade / Subscribe", path: "/subscription?view=upgrade", icon: Sparkles },
    ],
  },
  {
    title: "GST & TAX",
    key: "gst_tax",
    items: [
      { label: "GST Control Room", path: "/gst", icon: Percent },
    ],
  },
  {
    title: "BUSINESS MANAGEMENT",
    key: "management",
    items: [
      { label: "Online Orders", path: "/online-orders", icon: OnlineIcon },
      { label: "SMS Marketing", path: "/sms-marketing", icon: MessageSquare },
    ],
  },
  {
    title: "TEAM & MANAGEMENT",
    key: "team_management",
    superAdminOnly: true,
    items: [
      { label: "Dealer Connect", path: "/dealer-connect", icon: Briefcase },
      { label: "CA Connect", path: "/ca-connect", icon: ShieldCheck },
    ],
  },
  {
    title: "SETTINGS",
    key: "settings",
    items: [
      { label: "Business Settings", path: "/settings", icon: Settings },
      { label: "Team & Permissions", path: "/team", icon: Shield },
      { label: "Audit & Security Logs", path: "/audit-logs", icon: History },
    ],
  },
];

export default function Layout({ children }) {
  // Desktop sidebar preserves user's expanded/collapsed preference across route transitions
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    try {
      const saved = localStorage.getItem("bilzet_sidebar_open");
      if (saved !== null) return saved === "true";
      return typeof window !== "undefined" ? window.innerWidth >= 1024 : true;
    } catch {
      return true;
    }
  });

  const [mobileDrawer, setMobileDrawer] = useState(false);

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("bilzet_sidebar_open", String(next));
      } catch (_) {}
      return next;
    });
  }, []);
  // All main sidebar menu topics start collapsed by default; clicking a topic opens its sub-topics
  const [expandedSections, setExpandedSections] = useState(() => {
    try {
      const saved = sessionStorage.getItem("bilzet_sidebar_expanded_sections_v1");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const desktopNavRef = useRef(null);
  const [userDropdown, setUserDropdown] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const quickCreateRef = useRef(null);
  const helpDropdownRef = useRef(null);
  const { user, logout } = useAuth();
  const { currentStore, switching: storeSwitching } = useStore();
  const { adminRevealed, toggleAdminReveal } = useSecurityStore();
  const { hasPermission, isOwner, isSuperAdmin } = usePermissions();
  const isAuthorizedAdmin = isAdminUser(user);
  const { status: connStatus, checkConnection } = useConnectionStatus();
  const nav = useNavigate();
  const location = useLocation();

  const toggleSection = (key) => {
    setExpandedSections((prev) => {
      const next = {
        ...prev,
        [key]: !prev[key],
      };
      try {
        sessionStorage.setItem("bilzet_sidebar_expanded_sections_v1", JSON.stringify(next));
      } catch (_) {}
      return next;
    });
  };

  useLayoutEffect(() => {
    const navEl = desktopNavRef.current;
    if (!navEl) return;
    try {
      const savedScroll = Number(sessionStorage.getItem("bilzet_sidebar_scroll") || 0);
      if (savedScroll > 0) {
        navEl.scrollTop = savedScroll;
      }
    } catch (_) {}
  }, [location.pathname]);

  const displayName = user?.name || "Admin User";
  const displayRole =
    user?.platformRole === "SUPER_ADMIN" || user?.role === "SUPER_ADMIN" || user?.isSuperAdmin
      ? "Super Admin"
      : user?.role === "ADMIN" || user?.role === "OWNER" || !user?.role
      ? "Business Owner"
      : user.role === "CA"
      ? "CA / Tax Consultant"
      : user.role;

  const userInitials = useMemo(() => {
    if (!displayName) return "B";
    const parts = displayName.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return displayName.slice(0, 2).toUpperCase();
  }, [displayName]);

  // Subscription plan check: user effective plan tier
  const userPlan = useMemo(() => {
    if (user?.role === "SUPER_ADMIN" || user?.isSuperAdmin) return "PREMIUM";
    const subTier = user?.subscription?.planTier || user?.currentPlan;
    if (subTier) return String(subTier).toUpperCase();
    try {
      const sub = JSON.parse(localStorage.getItem("bilzet_subscription_data") || "{}");
      if (sub.planTier || sub.currentPlan) return String(sub.planTier || sub.currentPlan).toUpperCase();
    } catch (_) {}
    return "FREE";
  }, [user]);

  const isPremium = userPlan === "PREMIUM";
  const isProOrHigher = userPlan === "PRO" || userPlan === "PREMIUM";

  // BILZET uses a consistent light enterprise theme across every workspace.
  // Clear legacy dark-mode state so older sessions cannot reintroduce dark surfaces.
  useEffect(() => {
    document.documentElement.classList.remove("dark");
    localStorage.setItem("bilzet_theme", "light");
  }, []);

  useEffect(() => {
    setMobileDrawer(false);
  }, [location.pathname]);

  // Lock body scroll when mobile drawer is open to prevent background scrolling
  useEffect(() => {
    if (mobileDrawer) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileDrawer]);

  // Notifications State & Popover
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [shopInfo, setShopInfo] = useState({
    shopName: "",
    address: "",
  });

  // Header quick punch attendance state
  const [headerAttendance, setHeaderAttendance] = useState(null);
  const [headerPunching, setHeaderPunching] = useState(false);
  const [headerPunchToast, setHeaderPunchToast] = useState("");

  const refreshHeaderAttendance = async () => {
    try {
      const res = await staffApi.getMyAttendanceToday();
      setHeaderAttendance(res?.attendance || res || null);
    } catch {}
  };

  const handleHeaderQuickPunch = async () => {
    if (headerPunching) return;
    setHeaderPunching(true);
    try {
      if (headerAttendance?.checkIn && !headerAttendance?.checkOut) {
        const res = await staffApi.checkOutSelf();
        setHeaderAttendance(res?.attendance || res);
        setHeaderPunchToast("Checked out! Shift ended.");
      } else if (!headerAttendance?.checkIn) {
        const res = await staffApi.checkInSelf();
        setHeaderAttendance(res?.attendance || res);
        setHeaderPunchToast("Checked in! Shift started.");
      }
      setTimeout(() => setHeaderPunchToast(""), 3500);
    } catch (err) {
      setHeaderPunchToast(err?.response?.data?.message || "Action failed");
      setTimeout(() => setHeaderPunchToast(""), 3500);
    } finally {
      setHeaderPunching(false);
    }
  };

  const [storeRevision, setStoreRevision] = useState(0);

  const loadLayoutData = async () => {
    refreshHeaderAttendance();
    try {
      const settings = await settingsApi.get();
      if (settings?.shopName && settings.shopName !== "BILZET Store") {
        setShopInfo({
          shopName: settings.shopName,
          address: settings.address || settings.state || "",
        });
      }
    } catch {}

    try {
      const [lowStockRes, salesRes] = await Promise.allSettled([
        productsApi.low ? productsApi.low() : Promise.resolve(null),
        salesApi.list({ page: 1, limit: 1 }),
      ]);

      const realNotes = [];
      const lowProducts =
        lowStockRes.status === "fulfilled" && (lowStockRes.value?.products || lowStockRes.value?.data?.products || []);
      if (lowProducts && lowProducts.length > 0) {
        realNotes.push({
          id: "low-stock-alert",
          title: "Low Stock Alert",
          desc: `${lowProducts.length} product(s) reached minimum reorder threshold`,
          time: "Real-time",
          type: "warning",
          link: "/inventory",
        });
      }

      const recentSale =
        salesRes.status === "fulfilled" &&
        (salesRes.value?.sales?.[0] || salesRes.value?.data?.sales?.[0] || salesRes.value?.[0]);
      if (recentSale) {
        realNotes.push({
          id: `sale-${recentSale.id || recentSale.invoiceNumber}`,
          title: "Recent Sale",
          desc: `₹${Number(recentSale.grandTotal || 0).toLocaleString("en-IN")} via ${recentSale.invoiceNumber || "Invoice"}`,
          time: "Latest",
          type: "success",
          link: "/invoices",
        });
      }

      setNotifications(realNotes);
      setUnreadCount(realNotes.length);
    } catch {}
  };

  useEffect(() => {
    loadLayoutData();
    const handleStoreChange = () => {
      setStoreRevision((prev) => prev + 1);
      loadLayoutData();
    };
    window.addEventListener("bilzet:store-changed", handleStoreChange);
    return () => window.removeEventListener("bilzet:store-changed", handleStoreChange);
  }, []);

  // Global Search State & Autocomplete
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState({ customers: [], products: [], invoices: [] });
  const [searchLoading, setSearchLoading] = useState(false);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMobileDrawer(false);
        setSearchOpen(false);
        setQuickCreateOpen(false);
        setHelpOpen(false);
        setUserDropdown(false);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if ((e.ctrlKey || e.metaKey) && e.key === "/") {
        e.preventDefault();
        setShowShortcutsModal((prev) => !prev);
      } else if (e.key === "F2" && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        setMobileDrawer(false);
        setSearchOpen(false);
        setQuickCreateOpen(false);
        setHelpOpen(false);
        setUserDropdown(false);
        if (!isSuperAdminUser(user) && location.pathname !== "/billing") {
          nav("/billing");
        }
      } else if (
        e.key === "?" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)
      ) {
        e.preventDefault();
        setShowShortcutsModal((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nav, location.pathname, user]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (quickCreateRef.current && !quickCreateRef.current.contains(e.target)) {
        setQuickCreateOpen(false);
      }
      if (helpDropdownRef.current && !helpDropdownRef.current.contains(e.target)) {
        setHelpOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults({ customers: [], products: [], invoices: [] });
      setSearchOpen(false);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const [cRes, pRes, iRes] = await Promise.all([
          customersApi.list({ search: searchQuery }).catch(() => ({})),
          productsApi.list({ search: searchQuery }).catch(() => ({})),
          salesApi.list({ search: searchQuery }).catch(() => ({})),
        ]);
        const custs = cRes?.customers || cRes?.data?.customers || [];
        const prods = pRes?.products || pRes?.data?.products || [];
        const invs = iRes?.sales || iRes?.data?.sales || [];
        setSearchResults({
          customers: custs.slice(0, 4),
          products: prods.slice(0, 4),
          invoices: invs.slice(0, 4),
        });
        setSearchOpen(true);
      } catch (_) {} finally {
        setSearchLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const isSuperAdminPlatform = isSuperAdminUser(user);
  const hasBusinessMembership = Boolean(user?.businessId || user?.isOwner);
  const storedWorkspacePref = (() => {
    try {
      return localStorage.getItem("bilzet_active_workspace") || "SUPER_ADMIN";
    } catch {
      return "SUPER_ADMIN";
    }
  })();

  const activeWorkspaceMode = isSuperAdminPlatform
    ? location.pathname.startsWith("/admin")
      ? "SUPER_ADMIN"
      : storedWorkspacePref === "BUSINESS_OWNER" && hasBusinessMembership
      ? "BUSINESS_OWNER"
      : "SUPER_ADMIN"
    : "BUSINESS";

  const switchPlatformWorkspace = (mode) => {
    try {
      localStorage.setItem("bilzet_active_workspace", mode);
    } catch (_) {}
    if (mode === "SUPER_ADMIN") {
      nav("/admin");
    } else if (hasBusinessMembership) {
      nav("/dashboard");
    }
  };

  const isCA =
    activeWorkspaceMode !== "SUPER_ADMIN" &&
    (user?.role === "CA" || location.pathname.startsWith("/ca-portal"));

  const isCaItemActive = useCallback((path) => {
    const p = location.pathname;

    if (path === "/ca-portal/dashboard") {
      return p === "/ca-portal" || p === "/ca-portal/dashboard" || p === "/ca-portal/deadlines";
    }
    if (path === "/ca-portal/clients") {
      return p === "/ca-portal/clients" || p === "/ca-portal/queries";
    }
    if (path === "/ca-portal/gst") {
      return (
        p === "/ca-portal/gst" ||
        p === "/ca-portal/sales" ||
        p === "/ca-portal/invoices" ||
        p === "/ca-portal/purchases" ||
        p === "/ca-portal/reconciliation" ||
        p === "/ca-portal/inventory" ||
        p === "/ca-portal/payments" ||
        p === "/ca-portal/expenses" ||
        p === "/ca-portal/returns"
      );
    }
    if (path === "/ca-portal/pipeline") {
      return (
        p === "/ca-portal/pipeline" ||
        p === "/ca-portal/audit" ||
        p === "/ca-portal/tasks" ||
        p === "/ca-portal/discrepancies" ||
        p === "/ca-portal/exceptions" ||
        p === "/ca-portal/workpapers" ||
        p === "/ca-portal/reports" ||
        p === "/ca-portal/closing" ||
        p === "/ca-portal/activity" ||
        p === "/ca-portal/audit-trail"
      );
    }
    if (path === "/ca-portal/documents") {
      return p === "/ca-portal/documents";
    }
    if (path === "/ca-portal/referral") {
      return (
        p === "/ca-portal/referral" ||
        p === "/ca-portal/referrals" ||
        p === "/ca-portal/refer-earn" ||
        p === "/referral"
      );
    }
    if (path === "/ca-portal/settings") {
      return (
        p === "/ca-portal/settings" ||
        p === "/ca-portal/team" ||
        p === "/ca-portal/automation"
      );
    }
    return p === path;
  }, [location.pathname]);

  const displayedNavSections = useMemo(() => {
    const permMap = {
      "/dashboard": ["reports.view", "dashboard.view"],
      "/reports": ["reports.view", "reports.sales"],
      "/billing": ["billing.create", "billing.view"],
      "/invoices": ["billing.view"],
      "/sales/challans": ["sales_ops.challan"],
      "/sales/returns": ["sales_ops.return"],
      "/sales/payments-in": ["sales_ops.payment"],
      "/customers": ["customers.view"],
      "/purchases": ["purchases.view"],
      "/purchases/orders": ["purchases.view"],
      "/purchases/debit-notes": ["purchases.debit", "purchases.view"],
      "/suppliers": ["purchases.view"],
      "/inventory": ["inventory.view"],
      "/products": ["inventory.view"],
      "/warehouses": ["inventory.view"],
      "/stock-transfers": ["inventory.transfer", "inventory.adjust", "inventory.view"],
      "/staff-dashboard": ["attendance.view_self", "attendance.check_in", "attendance.check_out"],
      "/staff": ["staff.view"],
      "/staff/attendance": ["attendance.view_all", "attendance.manage", "staff.attendance", "staff.view"],
      "/staff/payroll": ["staff.payroll", "staff.view"],
      "/team": ["users.view", "users.create", "settings.view", "settings.manage"],
      "/online-orders": ["online_orders.view"],
      "/expenses": ["expenses.view", "reports.profit_loss"],
      "/sms-marketing": ["sms.view"],
      "/settings": ["settings.view"],
      "/subscription": ["subscription.manage"],
      "/subscription?view=compare": ["subscription.manage"],
      "/subscription?view=upgrade": ["subscription.manage"],
      "/gst": ["gst.view"],
      "/ca-portal": ["gst.view"],
      "/audit-logs": ["audit_logs.view"],
    };

    if (activeWorkspaceMode === "SUPER_ADMIN") {
      return SUPER_ADMIN_NAV_SECTIONS;
    }

    if (isCA) {
      return caNavSections;
    }

    const planRequiredMap = {
      "/online-orders": "PRO",
      "/sms-marketing": "PRO",
      "/gst": "PRO",
    };

    return navSections
      .filter((sec) => !sec.superAdminOnly || isSuperAdminPlatform)
      .map((sec) => {
        let items = sec.items.filter((item) => {
          if (sec.superAdminOnly && !isSuperAdminPlatform) return false;
          // Check plan entitlements first
          const requiredPlan = planRequiredMap[item.path];
          if (requiredPlan && !isSuperAdmin) {
            if (requiredPlan === "PREMIUM" && !isPremium) return false;
            if (requiredPlan === "PRO" && !isProOrHigher) return false;
          }

          if (isSuperAdmin || isOwner) return true;
          const requiredPerms = permMap[item.path];
          // Strict RBAC: Unmapped or unauthorized items are hidden from non-owners
          if (!requiredPerms) return false;
          return requiredPerms.some((p) => hasPermission(p));
        });

        if (sec.key === "system" && isSuperAdmin) {
          if (!items.some((i) => i.path === "/ca-portal")) {
            items = [
              ...items,
              { label: "CA Portal (Auditor View)", path: "/ca-portal", icon: ShieldCheck },
            ];
          }
        }

        return { ...sec, items };
      })
      .filter((sec) => sec.items.length > 0);
  }, [user, isAuthorizedAdmin, isOwner, isSuperAdmin, hasPermission, isPremium, isProOrHigher, activeWorkspaceMode, isCA]);

  // Dynamic breadcrumb matching
  const currentBreadcrumb = useMemo(() => {
    const path = location.pathname;
    if (path === "/ca-portal") return { category: "CA Audit & Taxation", page: "Chartered Accountant Portal", icon: ShieldCheck };
    for (const sec of displayedNavSections) {
      const match = sec.items.find((i) => i.path === path);
      if (match) {
        return { category: sec.title, page: match.label, icon: match.icon };
      }
    }
    if (path.startsWith("/invoices/")) return { category: "Sales & Billing", page: "Invoice Details", icon: FileText };
    if (path.startsWith("/admin") || path === "/app-admin") return { category: "Super Admin Workspace", page: "Platform Administration", icon: Shield };
    return { category: "Overview", page: "BILZET Business ERP", icon: LayoutGrid };
  }, [location.pathname, displayedNavSections]);

  const handleLogout = async () => {
    try {
      if (typeof window !== "undefined" && window.Clerk?.signOut) {
        await window.Clerk.signOut();
      }
    } catch (e) {
      console.warn("Clerk sign-out warning:", e);
    }
    await logout();
    nav("/sign-in");
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[var(--canvas)] text-[var(--ink)] antialiased font-sans">
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          DESKTOP & TABLET SIDEBAR (Light Surface + Green Accent)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <aside
        className={`sidebar-dark h-full shrink-0 hidden md:flex flex-col transition-all duration-200 ease-in-out z-30 select-none bg-[var(--sidebar-bg)] text-[var(--on-ink)] border-r border-[var(--ink-hover)] ${
          sidebarOpen ? "w-[256px]" : "w-[68px]"
        }`}
      >
        {/* Brand Header */}
        <div
          className={`flex items-center h-16 px-4 border-b border-[var(--ink-hover)] shrink-0 ${
            sidebarOpen ? "justify-between" : "justify-center"
          }`}
        >
          <Logo collapsed={!sidebarOpen} theme="dark" size="md" />
          {sidebarOpen && (
            <button
              type="button"
              onClick={toggleSidebar}
              className="text-[var(--on-ink-muted)] hover:text-[var(--on-ink)] p-1.5 rounded-[var(--radius-control)] hover:bg-[var(--brand-green-hover)] transition duration-150 cursor-pointer"
              title="Collapse Sidebar"
              aria-label="Collapse Sidebar"
            >
              <ChevronLeft size={16} />
            </button>
          )}
        </div>

        {/* Quick Action Button: Super Admin / CA Audit / POS Billing */}
        {sidebarOpen ? (
          <div className="px-3.5 pt-3 pb-2 shrink-0">
            {activeWorkspaceMode === "SUPER_ADMIN" ? (
              <div className="space-y-1.5">
                <NavLink
                  to="/admin"
                  className="w-full flex items-center justify-between px-3.5 py-2 rounded-[var(--radius-control)] font-semibold text-[13px] text-[var(--brand-green-text)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] transition-colors group"
                >
                  <div className="flex items-center gap-2">
                    <Shield size={16} className="text-[var(--brand-green-text)] shrink-0" />
                    <span>Platform Dashboard</span>
                  </div>
                </NavLink>
                {hasBusinessMembership && (
                  <button
                    type="button"
                    onClick={() => switchPlatformWorkspace("BUSINESS_OWNER")}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium text-[var(--on-ink-muted)] hover:text-[var(--on-ink)] bg-[var(--ink-hover)] rounded-[var(--radius-control)] transition border border-[var(--ink-hover)] cursor-pointer"
                  >
                    <ArrowRightLeft size={12} className="text-[var(--on-ink-muted)]" />
                    <span>Business Workspace</span>
                  </button>
                )}
              </div>
            ) : user?.role === "CA" || location.pathname.startsWith("/ca-portal") ? (
              <div className="space-y-1.5">
                <NavLink
                  to="/ca-portal/dashboard"
                  className="w-full flex items-center justify-between px-3.5 py-2 rounded-[var(--radius-control)] font-semibold text-[13px] text-[var(--brand-green-text)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] transition-colors group"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={16} className="text-[var(--brand-green-text)] shrink-0" />
                    <span>CA Audit Suite</span>
                  </div>
                </NavLink>
                <NavLink
                  to="/dashboard"
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium text-[var(--on-ink-muted)] hover:text-[var(--on-ink)] bg-[var(--ink-hover)] rounded-[var(--radius-control)] transition border border-[var(--ink-hover)]"
                >
                  <ArrowRightLeft size={12} className="text-[var(--on-ink-muted)]" />
                  <span>Exit to Shop Dashboard</span>
                </NavLink>
              </div>
            ) : (
              <NavLink
                to="/billing"
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-[var(--radius-control)] font-semibold text-[13.5px] text-[var(--brand-green-text)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] transition-colors group"
              >
                <div className="flex items-center gap-2">
                  <Plus size={16} className="text-[var(--brand-green-text)] shrink-0" />
                  <span>New Bill</span>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-white/75 border border-[var(--light-green-border)] text-[11px] font-mono font-bold tracking-wide text-[var(--brand-green-text)]">
                  F2
                </span>
              </NavLink>
            )}
          </div>
        ) : (
          <div className="px-2 pt-3 pb-2 shrink-0 flex flex-col items-center gap-1.5">
            {isCA ? (
              <>
                <NavLink
                  to="/ca-portal/dashboard"
                  title="CA Audit Suite"
                  className="w-10 h-10 rounded-[var(--radius-control)] flex items-center justify-center text-[var(--brand-green-text)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] transition-colors"
                >
                  <ShieldCheck size={18} />
                </NavLink>
                <NavLink
                  to="/dashboard"
                  title="Exit to Shop Dashboard"
                  className="w-10 h-8 rounded-[var(--radius-control)] flex items-center justify-center text-[var(--on-ink-muted)] hover:text-[var(--on-ink)] bg-[var(--ink-hover)] transition-colors"
                >
                  <ArrowRightLeft size={14} />
                </NavLink>
              </>
            ) : (
              <NavLink
                to="/billing"
                title="New Bill (F2)"
                className="w-10 h-10 rounded-[var(--radius-control)] flex items-center justify-center text-[var(--brand-green-text)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] transition-colors"
              >
                <Plus size={18} />
              </NavLink>
            )}
          </div>
        )}

        {/* Navigation list */}
        {isCA ? (
          <div className="flex-1 flex flex-col justify-between overflow-y-auto px-2.5 py-2">
            {/* Main navigation */}
            <nav className="space-y-1">
              {caMainNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = isCaItemActive(item.path);

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    title={!sidebarOpen ? item.label : undefined}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-xs transition-colors duration-150 relative group ${
                      isActive
                        ? "bg-[var(--ink-hover)] text-[var(--on-ink)] font-semibold border-l-[3px] border-[var(--brand-green)]"
                        : "text-[var(--on-ink-muted)] font-medium hover:text-[var(--on-ink)] hover:bg-[var(--ink-hover)]"
                    } ${!sidebarOpen ? "justify-center px-0 py-2.5 border-l-0" : ""}`}
                  >
                    <Icon
                      size={16}
                      className={`shrink-0 transition-colors duration-150 ${
                        isActive ? "text-[var(--brand-green)]" : "text-[var(--on-ink-muted)] group-hover:text-[var(--on-ink)]"
                      }`}
                      strokeWidth={isActive ? 2.2 : 1.8}
                    />
                    {sidebarOpen && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </nav>

            {/* Bottom navigation */}
            <div className="pt-2.5 border-t border-[var(--ink-hover)] mt-auto space-y-0.5 shrink-0">
              {caBottomNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = isCaItemActive(item.path);

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    title={!sidebarOpen ? item.label : undefined}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-xs transition-colors duration-150 relative group ${
                      isActive
                        ? "bg-[var(--ink-hover)] text-[var(--on-ink)] font-semibold border-l-[3px] border-[var(--brand-green)]"
                        : "text-[var(--on-ink-muted)] font-medium hover:text-[var(--on-ink)] hover:bg-[var(--ink-hover)]"
                    } ${!sidebarOpen ? "justify-center px-0 py-2.5 border-l-0" : ""}`}
                  >
                    <Icon
                      size={16}
                      className={`shrink-0 transition-colors duration-150 ${
                        isActive ? "text-[var(--brand-green)]" : "text-[var(--on-ink-muted)] group-hover:text-[var(--on-ink)]"
                      }`}
                      strokeWidth={isActive ? 2.2 : 1.8}
                    />
                    {sidebarOpen && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ) : (
          <nav
            ref={desktopNavRef}
            onScroll={(e) => {
              try {
                sessionStorage.setItem("bilzet_sidebar_scroll", String(e.currentTarget.scrollTop));
              } catch (_) {}
            }}
            className="flex-1 overflow-y-auto px-2.5 py-2 space-y-1.5"
          >
            {displayedNavSections.map((section, sIdx) => {
              const sectionKey = section.key || section.title || String(sIdx);
              const isSectionExpanded = !!expandedSections[sectionKey];

              return (
                <div key={sectionKey} className="space-y-0.5">
                  {sidebarOpen ? (
                    <button
                      type="button"
                      onClick={() => toggleSection(sectionKey)}
                      aria-expanded={isSectionExpanded}
                      className="w-full flex items-center justify-between px-3 pt-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--on-ink-muted)] hover:text-[var(--on-ink)] transition cursor-pointer rounded-[var(--radius-control)]"
                    >
                      <span className="truncate">{section.title}</span>
                      <ChevronDown
                        size={12}
                        className={`text-[var(--on-ink-muted)] transition-transform duration-200 ${
                          isSectionExpanded ? "" : "-rotate-90"
                        }`}
                      />
                    </button>
                  ) : (
                    sIdx > 0 && <div className="mx-3 my-1.5 border-t border-[var(--ink-hover)]" />
                  )}

                  {(isSectionExpanded || !sidebarOpen) && (
                    <div className="space-y-0.5">
                      {section.items.map((item) => {
                        const Icon = item.icon;
                        const isActive = item.path.includes("?")
                          ? `${location.pathname}${location.search}` === item.path
                          : item.path === "/subscription"
                          ? (location.pathname === "/subscription" && !location.search) || location.pathname === "/plans"
                          : location.pathname === item.path ||
                            (item.path === "/ca-portal/dashboard" && location.pathname === "/ca-portal") ||
                            (item.path === "/ca-portal/sales" && (location.pathname === "/ca-portal/invoices" || location.pathname === "/ca-portal/sales")) ||
                            (item.path === "/ca-portal/reports" && (location.pathname === "/ca-portal/workpapers" || location.pathname === "/ca-portal/reports")) ||
                            (item.path === "/staff/attendance" && location.pathname === "/attendance") ||
                            (item.path !== "/" &&
                              !["/staff", "/staff/attendance", "/staff/payroll", "/ca-portal"].includes(item.path) &&
                              location.pathname.startsWith(`${item.path}/`));

                        return (
                          <NavLink
                            key={item.path}
                            to={item.path}
                            title={!sidebarOpen ? item.label : undefined}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-[13.5px] leading-snug transition-colors duration-150 relative group ${
                              isActive
                                ? "bg-[var(--ink-hover)] text-[var(--on-ink)] font-semibold border-l-[3px] border-[var(--brand-green)]"
                                : "text-[var(--on-ink-muted)] font-medium hover:text-[var(--on-ink)] hover:bg-[var(--ink-hover)]"
                            } ${!sidebarOpen ? "justify-center px-0 py-2.5 border-l-0" : ""}`}
                          >
                            <Icon
                              size={16}
                              className={`shrink-0 transition-colors duration-150 ${
                                isActive ? "text-[var(--brand-green)]" : "text-[var(--on-ink-muted)] group-hover:text-[var(--on-ink)]"
                              }`}
                              strokeWidth={isActive ? 2.2 : 1.8}
                            />
                            {sidebarOpen && <span className="truncate">{item.label}</span>}
                          </NavLink>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        )}

        {/* Admin Console & Vault — Strictly Super Admin only */}
        {isSuperAdminPlatform && !isCA && (
          <div className="p-2.5 border-t border-[var(--ink-hover)] shrink-0">
            {sidebarOpen ? (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-xs transition-colors duration-150 ${
                    isActive || location.pathname === "/app-admin"
                      ? "bg-[var(--ink-hover)] text-[var(--on-ink)] font-semibold border-l-[3px] border-[var(--brand-green)]"
                      : "text-[var(--on-ink-muted)] font-medium hover:text-[var(--on-ink)] hover:bg-[var(--ink-hover)]"
                  }`
                }
              >
                <Shield
                  size={16}
                  className={`shrink-0 transition-colors duration-150 ${
                    location.pathname === "/admin" || location.pathname === "/app-admin"
                      ? "text-[var(--on-ink)]"
                      : "text-[var(--on-ink-muted)]"
                  }`}
                />
                <span className="truncate">Admin Console &amp; Vault</span>
              </NavLink>
            ) : (
              <div className="flex justify-center relative group">
                <NavLink
                  to="/admin"
                  title="Admin Console &amp; Vault"
                  className={({ isActive }) =>
                    `w-10 h-10 rounded-[var(--radius-control)] flex items-center justify-center transition-colors duration-150 ${
                      isActive || location.pathname === "/app-admin"
                        ? "bg-[var(--ink-hover)] text-[var(--on-ink)]"
                        : "text-[var(--on-ink-muted)] hover:text-[var(--on-ink)] hover:bg-[var(--ink-hover)]"
                    }`
                  }
                >
                  <Shield size={18} />
                </NavLink>
                <div className="hidden group-hover:flex absolute left-full ml-2 z-50 px-2.5 py-1 bg-[var(--ink)] border border-[var(--ink-hover)] text-white text-xs font-medium rounded-[var(--radius-control)] whitespace-nowrap shadow-[var(--shadow-overlay)] pointer-events-none items-center">
                  Admin Console &amp; Vault
                </div>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MOBILE DRAWER (FOR SCREENS < 768px)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {mobileDrawer && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[var(--ink)]/60 backdrop-blur-[2px] animate-in fade-in duration-200"
            onClick={() => setMobileDrawer(false)}
          />
          <div
            className="sidebar-dark relative w-72 max-w-[85vw] h-full flex flex-col z-10 p-4 overflow-y-auto animate-in slide-in-from-left duration-200 shadow-[var(--shadow-overlay)] bg-[var(--sidebar-bg)] text-[var(--on-ink)] border-r border-[var(--ink-hover)]"
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-[var(--ink-hover)]">
              <Logo variant="full" theme="dark" size="md" />
              <button
                onClick={() => setMobileDrawer(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--on-ink-muted)] hover:text-[var(--on-ink)] rounded-[var(--radius-control)] hover:bg-[var(--ink-hover)] transition cursor-pointer"
                aria-label="Close Navigation"
              >
                <X size={18} />
              </button>
            </div>

            <div className="pt-3 pb-2 shrink-0">
              {isCA ? (
                <div className="space-y-1.5">
                  <div className="w-full flex items-center justify-between px-3 py-2.5 rounded-[var(--radius-control)] font-semibold text-xs text-[var(--ink)] bg-[var(--paper)]">
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={16} className="text-[var(--brand-green-text)] shrink-0" />
                      <span>CA Audit Suite</span>
                    </div>
                  </div>
                  <NavLink
                    to="/dashboard"
                    onClick={() => setMobileDrawer(false)}
                    className="w-full min-h-[44px] flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-[var(--on-ink-muted)] hover:text-[var(--on-ink)] bg-[var(--ink-hover)] rounded-[var(--radius-control)] transition"
                  >
                    <ArrowRightLeft size={13} />
                    <span>Exit to Shop Dashboard</span>
                  </NavLink>
                </div>
              ) : (
                <NewBillButton
                  fullWidth
                  showShortcut
                  shortcutText="F2"
                  onClick={() => setMobileDrawer(false)}
                />
              )}
            </div>

            {/* Mobile Navigation List */}
            {isCA ? (
              <div className="flex-1 flex flex-col justify-between py-2">
                <nav className="space-y-1">
                  {caMainNavItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = isCaItemActive(item.path);

                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={() => setMobileDrawer(false)}
                        className={`flex items-center gap-2.5 px-3 min-h-[44px] rounded-[var(--radius-control)] text-xs transition-colors ${
                          isActive
                            ? "bg-[var(--ink-hover)] text-[var(--on-ink)] font-semibold border-l-[3px] border-[var(--brand-green)]"
                            : "text-[var(--on-ink-muted)] font-medium hover:text-[var(--on-ink)] hover:bg-[var(--ink-hover)]"
                        }`}
                      >
                        <Icon
                          size={16}
                          className={isActive ? "text-[var(--brand-green)]" : "text-[var(--on-ink-muted)]"}
                          strokeWidth={isActive ? 2.2 : 1.8}
                        />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </nav>

                <div className="pt-2.5 border-t border-[var(--ink-hover)] mt-auto space-y-0.5">
                  {caBottomNavItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = isCaItemActive(item.path);

                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={() => setMobileDrawer(false)}
                        className={`flex items-center gap-2.5 px-3 min-h-[44px] rounded-[var(--radius-control)] text-xs transition-colors ${
                          isActive
                            ? "bg-[var(--ink-hover)] text-[var(--on-ink)] font-semibold border-l-[3px] border-[var(--brand-green)]"
                            : "text-[var(--on-ink-muted)] font-medium hover:text-[var(--on-ink)] hover:bg-[var(--ink-hover)]"
                        }`}
                      >
                        <Icon
                          size={16}
                          className={isActive ? "text-[var(--brand-green)]" : "text-[var(--on-ink-muted)]"}
                          strokeWidth={isActive ? 2.2 : 1.8}
                        />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ) : (
              <nav className="flex-1 overflow-y-auto py-2 space-y-1.5">
                {displayedNavSections.map((section, sIdx) => {
                  const sectionKey = section.key || section.title || String(sIdx);
                  const isSectionExpanded = !!expandedSections[sectionKey];

                  return (
                  <div key={sectionKey} className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => toggleSection(sectionKey)}
                      aria-expanded={isSectionExpanded}
                      className="w-full flex items-center justify-between px-2.5 pt-2.5 pb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--on-ink-muted)] hover:text-[var(--on-ink)] transition cursor-pointer rounded-[var(--radius-control)]"
                    >
                      <span className="truncate">{section.title}</span>
                      <ChevronDown
                        size={12}
                        className={`text-[var(--on-ink-muted)] transition-transform duration-200 ${
                          isSectionExpanded ? "" : "-rotate-90"
                        }`}
                      />
                    </button>
                    {isSectionExpanded && section.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = item.path.includes("?")
                        ? `${location.pathname}${location.search}` === item.path
                        : item.path === "/subscription"
                        ? (location.pathname === "/subscription" && !location.search) || location.pathname === "/plans"
                        : location.pathname === item.path ||
                          (item.path === "/staff/attendance" && location.pathname === "/attendance");

                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          onClick={() => setMobileDrawer(false)}
                          className={`flex items-center gap-2.5 px-3 min-h-[44px] rounded-[var(--radius-control)] text-sm transition-colors ${
                            isActive
                              ? "bg-[var(--ink-hover)] text-[var(--on-ink)] font-semibold border-l-[3px] border-[var(--brand-green)]"
                              : "text-[var(--on-ink-muted)] font-medium hover:text-[var(--on-ink)] hover:bg-[var(--ink-hover)]"
                          }`}
                        >
                          <Icon
                            size={16}
                            className={isActive ? "text-[var(--brand-green)]" : "text-[var(--on-ink-muted)]"}
                            strokeWidth={isActive ? 2.2 : 1.8}
                          />
                          <span>{item.label}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                  );
                })}
              </nav>
            )}

            {/* User Profile Summary & Actions at bottom of Mobile Drawer */}
            <div className="pt-2.5 border-t border-[var(--ink-hover)] shrink-0 space-y-2">
              <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-control)] bg-[var(--ink-hover)]">
                <div className="w-8 h-8 rounded-[var(--radius-control)] bg-[var(--paper)] text-[var(--ink)] font-semibold text-xs flex items-center justify-center shrink-0">
                  {userInitials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[var(--on-ink)] truncate">{displayName}</p>
                  <p className="text-[11px] text-[var(--on-ink-muted)] truncate">{displayRole}</p>
                </div>
              </div>

              {isSuperAdminPlatform && !isCA && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileDrawer(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 min-h-[44px] rounded-[var(--radius-control)] text-xs transition-colors ${
                      isActive || location.pathname === "/app-admin"
                        ? "bg-[var(--ink-hover)] text-[var(--on-ink)] font-semibold border-l-[3px] border-[var(--brand-green)]"
                        : "text-[var(--on-ink-muted)] font-medium hover:text-[var(--on-ink)] hover:bg-[var(--ink-hover)]"
                    }`
                  }
                >
                  <Shield size={15} className={location.pathname === "/admin" || location.pathname === "/app-admin" ? "text-[var(--on-ink)]" : "text-[var(--on-ink-muted)]"} />
                  <span>Admin Console &amp; Vault</span>
                </NavLink>
              )}

              <button
                type="button"
                onClick={() => {
                  setMobileDrawer(false);
                  handleLogout();
                }}
                className="w-full min-h-[44px] flex items-center gap-2.5 px-3 rounded-[var(--radius-control)] text-xs font-semibold text-[var(--on-ink)] hover:bg-[var(--ink-hover)] transition cursor-pointer"
              >
                <LogOut size={15} />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MAIN VIEWPORT (FLEX COLUMN WITH INDEPENDENT SCROLL)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        {/* â”€â”€ Top Header Bar â”€â”€ */}
        <header className="h-16 shrink-0 bg-[var(--paper)] border-b border-[var(--border)] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 z-20 max-w-full">
          {/* Left: Mobile trigger & Global Search with Ctrl+K */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0 md:flex-1 md:max-w-md">
            {/* Mobile Navigation Drawer Toggle (44x44 touch target) */}
            <button
              type="button"
              onClick={() => setMobileDrawer(true)}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-[var(--radius-control)] text-[var(--ink)] bg-[var(--paper)] hover:bg-[var(--canvas)] border border-[var(--border)] transition-colors cursor-pointer shrink-0"
              title="Open Navigation"
              aria-label="Open Navigation"
            >
              <Menu size={18} />
            </button>

            {/* Mobile BILZET Logo Brand Mark */}
            <div className="md:hidden flex items-center shrink-0">
              <Logo variant="compact" theme="light" size="sm" />
            </div>

            {/* Desktop Navigation Toggle Button */}
            <button
              type="button"
              onClick={toggleSidebar}
              className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-[var(--radius-control)] text-[var(--ink)] bg-[var(--paper)] hover:bg-[var(--canvas)] border border-[var(--border)] transition-colors cursor-pointer shrink-0"
              title={sidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
              aria-label={sidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
            >
              <Menu size={17} />
            </button>

            {/* Compact Global Search Bar with Ctrl+K (Desktop) */}
            <div className="hidden md:block relative w-full">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] text-xs text-[var(--text-secondary)] w-full focus-within:bg-[var(--paper)] focus-within:border-[var(--ink)] focus-within:ring-2 focus-within:ring-[var(--slate-50)] transition">
                <Search size={14} className="text-[var(--text-muted)] shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => {
                    if (searchQuery.trim()) setSearchOpen(true);
                  }}
                  placeholder="Search customers, products, bills..."
                  className="bg-transparent outline-none focus:outline-none focus-visible:outline-none w-full text-[var(--ink)] text-xs placeholder:text-[var(--text-muted)] font-normal"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSearchOpen(false);
                    }}
                    className="text-[var(--text-secondary)] hover:text-[var(--ink)] p-0.5 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X size={13} />
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-medium text-[var(--text-secondary)] bg-[var(--paper)] border border-[var(--border)] rounded shrink-0 select-none">
                    Ctrl K
                  </kbd>
                )}
              </div>

              {/* Instant Search Results Dropdown */}
              {searchOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setSearchOpen(false)}
                  />
                  <div className="absolute left-0 right-0 mt-2 bg-[var(--paper)] rounded-[var(--radius-panel)] p-3 shadow-[var(--shadow-overlay)] border border-[var(--border)] z-40 max-h-[80vh] overflow-y-auto animate-in fade-in zoom-in-95">
                    {searchLoading ? (
                      <div className="py-6 text-center text-xs text-[var(--text-secondary)] flex items-center justify-center gap-2">
                        <RefreshCw size={14} className="animate-spin text-[var(--ink)]" />
                        <span>Searching records…</span>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {/* CUSTOMERS */}
                        {searchResults.customers.length > 0 && (
                          <div>
                            <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider px-2 mb-1.5">
                              Customers ({searchResults.customers.length})
                            </p>
                            <div className="space-y-1">
                              {searchResults.customers.map((c) => (
                                <div
                                  key={c.id || c._id}
                                  onClick={() => {
                                    setSearchOpen(false);
                                    nav(`/customers`);
                                  }}
                                  className="flex items-center justify-between p-2 rounded-[var(--radius-control)] hover:bg-[var(--canvas)] cursor-pointer transition text-xs"
                                >
                                  <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--ink)] border border-[var(--ink)]/20 flex items-center justify-center font-semibold text-xs">
                                      {c.name?.[0] || "C"}
                                    </div>
                                    <div>
                                      <p className="font-semibold text-[var(--ink)]">{c.name}</p>
                                      <p className="text-[11px] text-[var(--text-secondary)]">{c.phone || "No phone"}</p>
                                    </div>
                                  </div>
                                  <span className="text-xs font-medium tabular-nums text-[var(--ink)]">
                                    ₹{Number(c.balance || 0).toLocaleString("en-IN")}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* PRODUCTS */}
                        {searchResults.products.length > 0 && (
                          <div>
                            <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider px-2 mb-1.5">
                              Products ({searchResults.products.length})
                            </p>
                            <div className="space-y-1">
                              {searchResults.products.map((p) => (
                                <div
                                  key={p.id || p._id}
                                  onClick={() => {
                                    setSearchOpen(false);
                                    nav(`/products`);
                                  }}
                                  className="flex items-center justify-between p-2 rounded-[var(--radius-control)] hover:bg-[var(--canvas)] cursor-pointer transition text-xs"
                                >
                                  <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--ink)] border border-[var(--ink)]/20 flex items-center justify-center">
                                      <Package size={14} />
                                    </div>
                                    <div>
                                      <p className="font-semibold text-[var(--ink)]">{p.name}</p>
                                      <p className="text-[11px] text-[var(--text-secondary)]">Stock: {p.stock ?? 0} {p.unit || ""}</p>
                                    </div>
                                  </div>
                                  <span className="text-xs font-medium tabular-nums text-[var(--ink)]">
                                    ₹{p.sellingPrice}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* INVOICES */}
                        {searchResults.invoices.length > 0 && (
                          <div>
                            <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider px-2 mb-1.5">
                              Invoices ({searchResults.invoices.length})
                            </p>
                            <div className="space-y-1">
                              {searchResults.invoices.map((inv) => (
                                <div
                                  key={inv.id || inv._id}
                                  onClick={() => {
                                    setSearchOpen(false);
                                    nav(`/invoices`);
                                  }}
                                  className="flex items-center justify-between p-2 rounded-[var(--radius-control)] hover:bg-[var(--canvas)] cursor-pointer transition text-xs"
                                >
                                  <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--ink)] border border-[var(--border)] flex items-center justify-center font-mono text-[9px] font-bold">
                                      INV
                                    </div>
                                    <div>
                                      <p className="font-semibold text-[var(--ink)]">{inv.invoiceNumber}</p>
                                      <p className="text-[11px] text-[var(--text-secondary)]">{inv.customer?.name || "Walk-in"}</p>
                                    </div>
                                  </div>
                                  <span className="text-xs font-medium tabular-nums text-[var(--ink)]">
                                    ₹{Number(inv.grandTotal || 0).toLocaleString("en-IN")}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {searchResults.customers.length === 0 &&
                          searchResults.products.length === 0 &&
                          searchResults.invoices.length === 0 && (
                            <div className="py-6 text-center text-xs text-[var(--text-muted)]">
                              No matching records found for &quot;{searchQuery}&quot;
                            </div>
                          )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right: Store, Status, Notifications, Help, Shortcuts, Plan, Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Workspace Switcher (Super Admin) or Store Switcher (Business Owner) */}
            <div className="hidden md:flex items-center gap-2">
              {activeWorkspaceMode === "SUPER_ADMIN" ? (
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] text-xs font-semibold">
                    Super Admin Workspace
                  </span>
                  {hasBusinessMembership && (
                    <button
                      type="button"
                      onClick={() => switchPlatformWorkspace("BUSINESS_OWNER")}
                      className="px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--paper)] hover:bg-[var(--canvas)] border border-[var(--border)] text-xs font-semibold text-[var(--text-heading)] flex items-center gap-1 cursor-pointer"
                      title="Switch to Business Owner Workspace"
                    >
                      <ArrowRightLeft size={12} />
                      <span>Business Workspace</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <StoreSwitcher variant="header" />
                  {isSuperAdminPlatform && (
                    <button
                      type="button"
                      onClick={() => switchPlatformWorkspace("SUPER_ADMIN")}
                      className="px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      title="Return to Super Admin Workspace"
                    >
                      <Shield size={12} />
                      <span>Super Admin</span>
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="h-5 w-px bg-[var(--border)] hidden md:block" />

            {/* Online Status */}
            {connStatus === "online" ? (
              <div className="hidden lg:flex items-center gap-1.5 text-xs text-[var(--text-secondary)] select-none px-1.5">
                <span className="w-2 h-2 rounded-full bg-[var(--brand-green)] shrink-0" />
                <span className="text-xs font-semibold text-[var(--text-heading)]">Online</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={checkConnection}
                className="hidden lg:flex items-center gap-1.5 text-xs text-[var(--ink)] hover:underline px-1 cursor-pointer"
                title="Click to retry server connection"
              >
                <span className="w-2 h-2 rounded-full bg-[var(--ink)] animate-ping shrink-0" />
                <span className="text-xs font-medium">Offline (Retry)</span>
              </button>
            )}

            {/* Notifications & Invitations Center */}
            <NotificationBell />

            {/* Help & Support Popover (Large screens only; accessible in mobile drawer & profile) */}
            <div className="relative hidden lg:block" ref={helpDropdownRef}>
              <button
                type="button"
                onClick={() => setHelpOpen(!helpOpen)}
                className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--paper)] hover:bg-[var(--canvas)] border border-[var(--border)] text-[var(--ink)] flex items-center justify-center transition-colors cursor-pointer"
                title="Help & Support"
                aria-label="Help & Support"
              >
                <LifeBuoy size={16} />
              </button>

              {helpOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-[var(--paper)] rounded-[var(--radius-panel)] p-2.5 shadow-[var(--shadow-overlay)] border border-[var(--border)] z-50 animate-in fade-in zoom-in-95 text-xs">
                  <div className="px-2 py-1.5 border-b border-[var(--border)] mb-1.5">
                    <p className="font-semibold text-[var(--ink)]">Help & GST Support</p>
                    <p className="text-[11px] text-[var(--text-secondary)]">BILZET Business Assistance</p>
                  </div>
                  <div className="space-y-1">
                    <a
                      href="https://wa.me/919876543210"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-control)] text-[var(--ink)] hover:bg-[var(--canvas)] transition font-medium"
                    >
                      <MessageSquare size={14} className="text-[var(--ink)]" />
                      <div>
                        <p className="leading-tight font-semibold">WhatsApp GST Helpline</p>
                        <p className="text-[11px] text-[var(--text-secondary)]">+91 98765 43210</p>
                      </div>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setHelpOpen(false);
                        setShowShortcutsModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-control)] text-[var(--ink)] hover:bg-[var(--canvas)] transition font-medium text-left cursor-pointer"
                    >
                      <Keyboard size={14} className="text-[var(--ink)]" />
                      <div>
                        <p className="leading-tight font-semibold">Keyboard Shortcuts Guide</p>
                        <p className="text-[11px] text-[var(--text-secondary)]">Press Ctrl + / or ?</p>
                      </div>
                    </button>
                    <NavLink
                      to="/support"
                      onClick={() => setHelpOpen(false)}
                      className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-control)] text-[var(--ink)] hover:bg-[var(--canvas)] transition font-medium"
                    >
                      <LifeBuoy size={14} className="text-[var(--text-secondary)]" />
                      <div>
                        <p className="leading-tight font-semibold">Knowledge Base &amp; Guides</p>
                        <p className="text-[11px] text-[var(--text-secondary)]">GST E-Way &amp; E-Invoicing FAQs</p>
                      </div>
                    </NavLink>
                  </div>
                </div>
              )}
            </div>

            {/* Keyboard Shortcuts Guide Trigger (Large screens only) */}
            <button
              type="button"
              onClick={() => setShowShortcutsModal(true)}
              className="hidden lg:inline-flex w-9 h-9 rounded-[var(--radius-control)] bg-[var(--paper)] hover:bg-[var(--canvas)] border border-[var(--border)] text-[var(--ink)] items-center justify-center transition-colors cursor-pointer"
              title="Keyboard Shortcuts (Ctrl + / or ?)"
              aria-label="Keyboard Shortcuts"
            >
              <Keyboard size={16} />
            </button>

            {/* Subscription Plan Label (Desktop only) */}
            <div className="hidden md:flex items-center">
              {isPremium ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink)] shrink-0">
                  <span>Premium</span>
                </span>
              ) : isProOrHigher ? (
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink)]">
                    <span>Pro</span>
                  </span>
                  <NavLink
                    to="/plans?tier=PREMIUM&redirect=/dashboard"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] text-[var(--brand-green-text)] text-xs font-semibold transition-colors shrink-0"
                    title="Upgrade to Premium"
                  >
                    <Crown size={12} />
                    <span>Upgrade</span>
                  </NavLink>
                </div>
              ) : (
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
                    <span>Free</span>
                  </span>
                  <NavLink
                    to="/plans?tier=PRO&redirect=/dashboard"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] border border-[var(--brand-green)] text-white text-xs font-semibold transition-colors shrink-0"
                    title="Upgrade to Pro"
                  >
                    <Sparkles size={13} />
                    <span>Upgrade to Pro</span>
                  </NavLink>
                </div>
              )}
            </div>

            <div className="h-5 w-px bg-[var(--border)] hidden sm:block" />

            {/* Profile Section: Avatar, name, and dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserDropdown(!userDropdown)}
                className="flex items-center gap-2 p-1 sm:px-2 py-1 rounded-[var(--radius-control)] hover:bg-[var(--canvas)] transition-colors cursor-pointer text-left group border border-transparent hover:border-[var(--border)] min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-[36px]"
                title="Account & Profile"
                aria-label="Account & Profile"
              >
                <div className="w-8 h-8 rounded-[var(--radius-control)] bg-[var(--ink)] text-[var(--paper)] flex items-center justify-center font-semibold text-xs shrink-0">
                  {userInitials}
                </div>
                <div className="hidden lg:flex flex-col text-left leading-tight">
                  <span className="text-xs font-semibold text-[var(--ink)] truncate max-w-[120px]">
                    {displayName}
                  </span>
                  <span className="text-[11px] text-[var(--text-secondary)] capitalize">
                    {displayRole}
                  </span>
                </div>
                <ChevronDown size={14} className="text-[var(--text-secondary)] group-hover:text-[var(--ink)] transition shrink-0 hidden sm:block" />
              </button>

              {userDropdown && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserDropdown(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] bg-[var(--paper)] rounded-[var(--radius-panel)] p-2.5 shadow-[var(--shadow-overlay)] border border-[var(--border)] z-50 animate-in fade-in zoom-in-95">
                    <div className="px-3 py-2 border-b border-[var(--border)] mb-1">
                      <p className="text-xs font-semibold text-[var(--ink)] truncate">{displayName}</p>
                      <p className="text-[11px] text-[var(--text-secondary)] truncate">{user?.email || "owner@bilzet.com"}</p>
                      <p className="mt-0.5 text-[11px] font-medium text-[var(--text-secondary)] capitalize">
                        {displayRole}
                      </p>
                    </div>

                    {/* Mobile Upgrade Banner if not on Premium */}
                    {!isPremium && (
                      <div className="p-2.5 my-1.5 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)] flex items-center justify-between gap-2 md:hidden">
                        <div className="flex items-center gap-2 min-w-0">
                          <Crown size={15} className="text-[var(--ink)] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[var(--ink)] truncate">Upgrade to Pro</p>
                            <p className="text-[11px] text-[var(--text-secondary)]">Unlimited bills &amp; GST</p>
                          </div>
                        </div>
                        <NavLink
                          to="/plans?tier=PRO&redirect=/dashboard"
                          onClick={() => setUserDropdown(false)}
                          className="px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] text-[var(--brand-green-text)] font-semibold text-[11px] shrink-0"
                        >
                          Upgrade
                        </NavLink>
                      </div>
                    )}

                    {/* Mobile Quick Store / Workspace Switcher Trigger */}
                    {activeWorkspaceMode === "SUPER_ADMIN" ? (
                      hasBusinessMembership && (
                        <div className="px-2 py-1 md:hidden">
                          <button
                            type="button"
                            onClick={() => {
                              setUserDropdown(false);
                              switchPlatformWorkspace("BUSINESS_OWNER");
                            }}
                            className="w-full py-1.5 px-2.5 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)] text-xs font-semibold text-[var(--text-heading)] flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <ArrowRightLeft size={13} />
                            <span>Switch to Business Workspace</span>
                          </button>
                        </div>
                      )
                    ) : (
                      <div className="px-1 py-1 md:hidden">
                        <StoreSwitcher variant="sidebar" />
                      </div>
                    )}

                    <div className="my-1 border-t border-[var(--border)] md:hidden" />

                    {isCA && !user?.isOwner ? (
                      <NavLink
                        to="/ca-portal"
                        onClick={() => setUserDropdown(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-xs text-[var(--text-secondary)] hover:text-[var(--ink)] hover:bg-[var(--canvas)] font-medium transition"
                      >
                        <Shield size={14} className="text-[var(--ink)]" />
                        <span>CA Audit Portal</span>
                      </NavLink>
                    ) : (
                      <>
                        <NavLink
                          to="/settings"
                          onClick={() => setUserDropdown(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-xs text-[var(--text-secondary)] hover:text-[var(--ink)] hover:bg-[var(--canvas)] font-medium transition"
                        >
                          <Settings size={14} />
                          <span>Business Settings</span>
                        </NavLink>

                        <NavLink
                          to="/subscription"
                          onClick={() => setUserDropdown(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-xs text-[var(--text-secondary)] hover:text-[var(--ink)] hover:bg-[var(--canvas)] font-medium transition"
                        >
                          <CreditCard size={14} />
                          <span>Subscription &amp; Plans</span>
                        </NavLink>
                      </>
                    )}

                    <NavLink
                      to="/audit-logs"
                      onClick={() => setUserDropdown(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-xs text-[var(--text-secondary)] hover:text-[var(--ink)] hover:bg-[var(--canvas)] font-medium transition"
                    >
                      <History size={14} />
                      <span>Security Logs</span>
                    </NavLink>

                    {/* Admin section only accessible if user is Super Admin */}
                    {isSuperAdminPlatform && (
                      <NavLink
                        to="/admin"
                        onClick={() => setUserDropdown(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-xs text-[var(--ink)] bg-[var(--canvas)] hover:bg-[var(--border)]/50 font-semibold transition mt-1 border border-[var(--border)]"
                      >
                        <Shield size={14} />
                        <span>Admin Console &amp; Vault</span>
                      </NavLink>
                    )}

                    {/* Preserved Sensitive Data Mask Toggle */}
                    {isAuthorizedAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          toggleAdminReveal();
                          setUserDropdown(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-[var(--radius-control)] text-xs text-[var(--text-secondary)] hover:text-[var(--ink)] hover:bg-[var(--canvas)] font-medium transition cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          {adminRevealed ? (
                            <Unlock size={14} className="text-[var(--ink)]" />
                          ) : (
                            <Lock size={14} className="text-[var(--text-secondary)]" />
                          )}
                          <span>{adminRevealed ? "Vault Unmasked" : "Secure Masked"}</span>
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)] font-mono">Toggle</span>
                      </button>
                    )}

                    {/* Preserved Quick Punch */}
                    {user && (
                      <button
                        type="button"
                        onClick={() => {
                          handleHeaderQuickPunch();
                          setUserDropdown(false);
                        }}
                        disabled={headerPunching || Boolean(headerAttendance?.checkIn && headerAttendance?.checkOut)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-[var(--radius-control)] text-xs text-[var(--text-secondary)] hover:text-[var(--ink)] hover:bg-[var(--canvas)] font-medium transition cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <span className={`w-2 h-2 rounded-full ${
                            headerAttendance?.checkIn && !headerAttendance?.checkOut
                              ? "bg-[var(--ink)] animate-pulse"
                              : headerAttendance?.checkIn && headerAttendance?.checkOut
                              ? "bg-[var(--text-muted)]"
                              : "bg-[var(--ink)]"
                          }`} />
                          <span>
                            {headerPunching
                              ? "Updating Shift..."
                              : headerAttendance?.checkIn && !headerAttendance?.checkOut
                              ? "End Shift (Punch Out)"
                              : headerAttendance?.checkIn && headerAttendance?.checkOut
                              ? "Shift Completed"
                              : "Start Shift (Punch In)"}
                          </span>
                        </span>
                      </button>
                    )}

                    <div className="border-t border-[var(--border)] my-1" />

                    <button
                      onClick={() => {
                        setUserDropdown(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-xs text-[var(--ink)] hover:bg-[var(--paper)] font-semibold transition cursor-pointer"
                    >
                      <LogOut size={14} />
                      <span>Log Out</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* â”€â”€ Main Content Canvas with Independent Vertical Scroll â”€â”€ */}
        <main key={storeRevision} className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5 lg:p-6 bg-[var(--canvas)] min-w-0">
          <div className="max-w-[1440px] w-full mx-auto pb-4 md:pb-6 min-w-0">
            {/* Consistent Wayfinding Breadcrumb Strip */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] mb-3">
              <span>{currentBreadcrumb.category}</span>
              <ChevronRight size={13} className="text-[var(--text-muted)] shrink-0" />
              <span className="font-medium text-[var(--ink)] truncate">{currentBreadcrumb.page}</span>
            </nav>
            {children}
          </div>
        </main>

        {/* â”€â”€ Mobile Bottom Navigation Bar (<768px) â”€â”€ */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden h-14 shrink-0 bg-[var(--paper)] border-t border-[var(--border)] px-1 flex items-center justify-around z-20"
        >
          {(isCA
            ? [
                { label: "Home", path: "/ca-portal/dashboard", icon: LayoutGrid },
                { label: "Clients", path: "/ca-portal/clients", icon: Building2 },
                { label: "GST", path: "/ca-portal/gst", icon: Percent },
                { label: "Docs", path: "/ca-portal/documents", icon: FolderCheck },
              ]
            : [
                { label: "Home", path: "/dashboard", icon: LayoutGrid },
                { label: "New Bill", path: "/billing", icon: Plus, primary: true },
                { label: "Invoices", path: "/invoices", icon: FileText },
                { label: "Items", path: "/products", icon: Package },
              ]
          ).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `min-w-[44px] min-h-[44px] px-2 flex flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] text-[11px] font-medium transition-colors ${
                    item.primary
                      ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] px-3"
                      : isActive
                      ? "text-[var(--ink)] font-semibold"
                      : "text-[var(--text-secondary)]"
                  }`
                }
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileDrawer(true)}
            className="min-w-[44px] min-h-[44px] px-2 flex flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] text-[11px] font-medium text-[var(--text-secondary)] cursor-pointer"
            aria-label="More navigation"
          >
            <Menu size={16} />
            <span>More</span>
          </button>
        </nav>

        {/* ── Fixed Clean Footer (Desktop/Tablet) ── */}
        <footer className="hidden md:flex min-h-10 shrink-0 bg-[var(--paper)] border-t border-[var(--border)] px-4 sm:px-6 py-2 flex-wrap items-center justify-between gap-2 z-10">
          <div className="flex items-center gap-2.5 sm:gap-3 text-xs">
            <span className="font-semibold text-[var(--ink)] tracking-tight">
              {activeWorkspaceMode === "SUPER_ADMIN"
                ? "BILZET Platform Administration"
                : currentStore?.name ||
                  (shopInfo?.shopName && shopInfo.shopName !== "BILZET Store" ? shopInfo.shopName : "") ||
                  "No business selected"}
            </span>
            <span className="h-3.5 w-px bg-[var(--border)]" aria-hidden="true" />
            <span className="text-[var(--text-secondary)] font-normal">© 2026 BILZET ERP. All rights reserved.</span>
          </div>
          <nav className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs font-medium text-[var(--text-secondary)]">
            <Link to="/about-us" className="hover:text-[var(--ink)] transition">
              About Us
            </Link>
            <Link to="/contact-us" className="hover:text-[var(--ink)] transition">
              Contact Us
            </Link>
            <Link to="/privacy-policy" className="hover:text-[var(--ink)] transition">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="hover:text-[var(--ink)] transition">
              Terms &amp; Conditions
            </Link>
            <Link to="/refund-policy" className="hover:text-[var(--ink)] transition">
              Refund &amp; Cancellation Policy
            </Link>
          </nav>
        </footer>
      </div>

      {/* Global Keyboard Navigation & Shortcuts Cheatsheet */}
      <KeyboardShortcutsModal
        isOpen={showShortcutsModal}
        onClose={() => setShowShortcutsModal(false)}
      />
    </div>
  );
}
