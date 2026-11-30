import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  UserPlus,
  Shield,
  Key,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Search,
  Filter,
  MoreVertical,
  Edit2,
  Trash2,
  Power,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Lock,
  Unlock,
  Crown,
  RefreshCw,
  ExternalLink,
  Eye,
  EyeOff,
  Copy,
  Check,
  UserCheck,
  Printer,
  FileSpreadsheet,
} from "lucide-react";
import { teamApi, rolesApi, subscriptionApi } from "../../api";
import { usePermissions } from "../../hooks/usePermissions";
import { useAuth } from "../../store/auth";
import Button from "../common/Button";

const ROLE_PREVIEWS = {
  MANAGER: {
    title: "Manager",
    badgeColor: "bg-[var(--slate-50)] text-[var(--brand-green-hover)] bg-[var(--ink)]/30",
    description: "Operational supervisor with authority over Billing, Inventory, Purchases, Customers, Staff Attendance, and Business Reports.",
    badges: ["Full POS Billing", "Inventory & Stock", "Purchases & PO", "Customer Details", "Staff Attendance", "Sales Reports"],
    matrix: [
      { module: "Billing & POS", view: true, create: true, edit: true, delete: false, print: true, export: true },
      { module: "Inventory & Stock", view: true, create: true, edit: true, delete: false, print: true, export: true },
      { module: "Purchases & PO", view: true, create: true, edit: true, delete: false, print: true, export: true },
      { module: "Customer Details", view: true, create: true, edit: true, delete: false, print: true, export: true },
      { module: "Staff Attendance", view: true, create: true, edit: false, delete: false, print: true, export: true },
      { module: "Reports & Analytics", view: true, create: false, edit: false, delete: false, print: true, export: true },
      { module: "Business Settings", view: true, create: false, edit: false, delete: false, print: false, export: false },
    ],
  },
  STAFF: {
    title: "Staff",
    badgeColor: "bg-[var(--slate-50)] text-[var(--text-heading)] border-[var(--border)]",
    description: "General store staff handling POS checkout, inventory catalog lookup, delivery challans, customer registration, and shift punches.",
    badges: ["POS Billing", "Inventory Lookup", "Delivery Challans", "Customer Details", "Shift Punch Clock"],
    matrix: [
      { module: "Billing & POS", view: true, create: true, edit: false, delete: false, print: true, export: false },
      { module: "Inventory & Stock", view: true, create: false, edit: false, delete: false, print: false, export: false },
      { module: "Purchases & PO", view: false, create: false, edit: false, delete: false, print: false, export: false },
      { module: "Customer Details", view: true, create: true, edit: false, delete: false, print: false, export: false },
      { module: "Staff Attendance", view: true, create: true, edit: false, delete: false, print: false, export: false },
      { module: "Reports & Analytics", view: false, create: false, edit: false, delete: false, print: false, export: false },
      { module: "Business Settings", view: false, create: false, edit: false, delete: false, print: false, export: false },
    ],
  },
  CASHIER: {
    title: "Cashier",
    badgeColor: "bg-[var(--surface)] text-[var(--text-heading)] bg-[var(--ink)]",
    description: "Counter billing specialist. Can process sales transactions, print customer receipts, register walk-in clients, and punch shift hours.",
    badges: ["Fast POS Checkout", "Receipt Printing", "Customer Lookup", "Shift Punch Clock"],
    matrix: [
      { module: "Billing & POS", view: true, create: true, edit: false, delete: false, print: true, export: false },
      { module: "Inventory & Stock", view: true, create: false, edit: false, delete: false, print: false, export: false },
      { module: "Purchases & PO", view: false, create: false, edit: false, delete: false, print: false, export: false },
      { module: "Customer Details", view: true, create: true, edit: false, delete: false, print: false, export: false },
      { module: "Staff Attendance", view: true, create: true, edit: false, delete: false, print: false, export: false },
      { module: "Reports & Analytics", view: false, create: false, edit: false, delete: false, print: false, export: false },
      { module: "Business Settings", view: false, create: false, edit: false, delete: false, print: false, export: false },
    ],
  },
  ADMIN: {
    title: "Administrator",
    badgeColor: "bg-[var(--canvas)] text-[var(--text-heading)] border-[var(--border)]",
    description: "Complete unrestricted business administrative authority across all modules, sensitive financial settings, and user management.",
    badges: ["Full Unrestricted Access", "Store Settings", "Sub-User Control", "Audit Trail"],
    matrix: [
      { module: "Billing & POS", view: true, create: true, edit: true, delete: true, print: true, export: true },
      { module: "Inventory & Stock", view: true, create: true, edit: true, delete: true, print: true, export: true },
      { module: "Purchases & PO", view: true, create: true, edit: true, delete: true, print: true, export: true },
      { module: "Customer Details", view: true, create: true, edit: true, delete: true, print: true, export: true },
      { module: "Staff Attendance", view: true, create: true, edit: true, delete: true, print: true, export: true },
      { module: "Reports & Analytics", view: true, create: true, edit: true, delete: true, print: true, export: true },
      { module: "Business Settings", view: true, create: true, edit: true, delete: true, print: true, export: true },
    ],
  },
  CA: {
    title: "Chartered Accountant (CA)",
    badgeColor: "bg-[var(--canvas)] text-[var(--text-heading)] border-[var(--border)]",
    description: "External auditor and tax consultant. Review sales ledgers, purchase registers, GST computations, bank reconciliations, and compliance workpapers in the CA Workspace.",
    badges: ["CA Workspace", "Sales & Invoices Audit", "GST & Tax Review", "Bank Reconciliation", "Audit Reports"],
    matrix: [
      { module: "Billing & POS", view: true, create: false, edit: false, delete: false, print: true, export: true },
      { module: "Inventory & Stock", view: true, create: false, edit: false, delete: false, print: true, export: true },
      { module: "Purchases & PO", view: true, create: false, edit: false, delete: false, print: true, export: true },
      { module: "Customer Details", view: true, create: false, edit: false, delete: false, print: true, export: true },
      { module: "Staff Attendance", view: false, create: false, edit: false, delete: false, print: false, export: false },
      { module: "Reports & Analytics", view: true, create: false, edit: false, delete: false, print: true, export: true },
      { module: "Business Settings", view: false, create: false, edit: false, delete: false, print: false, export: false },
    ],
  },
};

export default function TeamManagement() {
  const navigate = useNavigate();
  const { isOwner, isSuperAdmin } = usePermissions();
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [usage, setUsage] = useState({
    usedSeats: 0,
    maxSeats: 0,
    remainingSeats: 0,
    canAddUser: false,
    planTier: "FREE",
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modals & Locked Feature Prompt
  const [lockedModal, setLockedModal] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [permissionModalUser, setPermissionModalUser] = useState(null);
  const [permissionBreakdown, setPermissionBreakdown] = useState(null);
  const [loadingPerms, setLoadingPerms] = useState(false);
  const [permSearch, setPermSearch] = useState("");
  const [expandedModules, setExpandedModules] = useState({});

  // Effective Subscription Tier Evaluation
  // Source of truth priority: (1) verified auth store subscription → (2) validated localStorage → (3) FREE
  // NEVER default to PREMIUM or infer from role/isOwner.
  const authUser = useAuth((s) => s.user);
  const effectiveTier = (() => {
    // Expired or cancelled subscriptions always resolve to FREE
    if (usage?.isExpired || usage?.status === "EXPIRED" || usage?.status === "CANCELLED") {
      return "FREE";
    }

    // 1. Backend-verified usage data (from /subscription/usage API) — highest trust
    if (usage?.planTier) {
      const t = String(usage.planTier).toUpperCase();
      const isValidPaid = ["PRO", "PREMIUM", "ENTERPRISE"].includes(t) && usage.isExpired !== true;
      if (isValidPaid) return t;
      if (t === "FREE") return "FREE";
    }

    // 2. Verified auth store subscription (set by /auth/me response)
    if (authUser?.subscription?.planTier) {
      const t = String(authUser.subscription.planTier).toUpperCase();
      const isActive = authUser.subscription.isActive !== false;
      const isExpired = authUser.subscription.isExpired === true;
      if (["PRO", "PREMIUM", "ENTERPRISE"].includes(t) && isActive && !isExpired) return t;
    }
    if (authUser?.currentPlan) {
      const t = String(authUser.currentPlan).toUpperCase();
      if (["PRO", "PREMIUM", "ENTERPRISE"].includes(t)) return t;
    }

    // 3. Validated cached subscription data (must check expiry and status)
    try {
      const savedData = localStorage.getItem("bilzet_subscription_data");
      if (savedData) {
        const parsed = JSON.parse(savedData);
        const pStatus = String(parsed.status || "").toUpperCase();
        if (pStatus === "EXPIRED" || pStatus === "CANCELLED") return "FREE";
        const isActive = parsed.isActive !== false;
        const isExpired = parsed.expiresAt ? new Date(parsed.expiresAt) <= new Date() : false;
        if (!isActive || isExpired) return "FREE";
        const t = String(parsed.planTier || parsed.currentPlan || "").toUpperCase();
        if (["PRO", "PREMIUM", "ENTERPRISE"].includes(t)) return t;
      }
    } catch (_) {}

    // 4. Final strict default — FREE. NEVER infer from role or isOwner.
    return "FREE";
  })();

  const isFree = effectiveTier === "FREE";
  const isPro = effectiveTier === "PRO";
  const isPremium = effectiveTier === "PREMIUM" || effectiveTier === "ENTERPRISE";
  const isExpired = Boolean(usage?.isExpired || usage?.status === "EXPIRED" || usage?.status === "CANCELLED");

  const isUnlimited =
    !isFree &&
    (isPremium ||
      effectiveTier === "PREMIUM" ||
      effectiveTier === "ENTERPRISE" ||
      (usage?.isUnlimited && String(usage?.planTier || "").toUpperCase() === effectiveTier) ||
      (usage?.maxSeats === -1 && String(usage?.planTier || "").toUpperCase() === effectiveTier));

  // Derived effective seat limits and capabilities
  const effectiveMaxSeats = (() => {
    if (isUnlimited) return -1;
    if (usage?.maxSeats && usage.maxSeats > 0 && String(usage.planTier || "").toUpperCase() === effectiveTier) {
      return usage.maxSeats;
    }
    if (isPro) return 5;
    return 0;
  })();

  const effectiveUsedSeats =
    usage?.usedSeats !== undefined && usage?.usedSeats !== null
      ? usage.usedSeats
      : users?.filter((u) => !u.isOwner)?.length || 0;

  const effectiveRemainingSeats = isUnlimited ? -1 : Math.max(0, effectiveMaxSeats - effectiveUsedSeats);
  const effectiveCanAddUser = isUnlimited ? true : (isPro && effectiveUsedSeats < effectiveMaxSeats);

  // Pagination state for handling large teams
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Created credentials modal (for secure handoff)
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Password visibility & generator
  const [showPassword, setShowPassword] = useState(false);

  // Feedback states
  const [feedback, setFeedback] = useState({ message: "", type: "success" });
  const [submitting, setSubmitting] = useState(false);

  // Form states for Add/Edit
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    role: "STAFF",
    customRoleId: "",
    password: "",
    isActive: true,
  });

  const generateSecurePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
    let pwd = "Bilzet@";
    for (let i = 0; i < 4; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData((prev) => ({ ...prev, password: pwd }));
    setShowPassword(true);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [usersRes, rolesRes, usageRes] = await Promise.all([
        teamApi.list().catch(() => ({ users: [] })),
        rolesApi.list().catch(() => ({ roles: [] })),
        subscriptionApi.getUsage().catch(() => null),
      ]);

      setUsers(usersRes.users || []);
      setRoles(rolesRes.roles || []);

      // Always accept whatever the backend sends — it is the source of truth.
      // Never discard FREE plan usage data; FREE users have 0 seats.
      if (usageRes && usageRes.planTier !== undefined) {
        setUsage(usageRes);
      } else if (usersRes.usage && usersRes.usage.planTier !== undefined) {
        setUsage(usersRes.usage);
      } else {
        // Backend offline: construct a safe FREE baseline. Never default to paid tier.
        const subCount = (usersRes.users || []).filter((u) => !u.isOwner).length;
        setUsage({
          businessId: usageRes?.businessId || authUser?.businessId || null,
          planTier: "FREE",
          planName: "Free Starter",
          usedSeats: usageRes?.usedSeats ?? subCount,
          maxSeats: 0,
          remainingSeats: 0,
          canAddUser: false,
          isUnlimited: false,
          status: "ACTIVE",
          isExpired: false,
        });
      }
    } catch (err) {
      console.warn("Failed to load team data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showNotification = (message, type = "success") => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback({ message: "", type: "success" }), 4000);
  };

  const handleOpenAdd = () => {
    if (isFree) {
      setLockedModal({
        title: "Team Management — Pro Feature",
        requiredPlan: "PRO",
        description: "Upgrade to Pro to unlock this feature and invite up to 5 team members.",
      });
      return;
    }
    if (!effectiveCanAddUser) {
      setLockedModal({
        title: "Team Seat Quota Reached",
        requiredPlan: "PREMIUM",
        description: `You have utilized ${effectiveUsedSeats} of ${effectiveMaxSeats} allocated team seats on your current plan. Upgrade to Premium for unlimited team members.`,
      });
      return;
    }
    setFormData({
      name: "",
      email: "",
      phone: "",
      role: "STAFF",
      customRoleId: "",
      password: "",
      isActive: true,
    });
    setEditingUser(null);
    setShowPassword(false);
    setShowAddModal(true);
  };

  const handleOpenEdit = (user) => {
    setEditingUser(user);
    setFormData({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      role: user.role || "STAFF",
      customRoleId: user.appRole?.id || "",
      password: "",
      isActive: user.isActive !== undefined ? user.isActive : true,
    });
    setShowPassword(false);
    setShowAddModal(true);
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email) return;

    setSubmitting(true);
    try {
      if (editingUser) {
        await teamApi.update(editingUser.id || editingUser._id, {
          name: formData.name,
          phone: formData.phone,
          role: formData.role,
          customRoleId: formData.customRoleId || null,
          password: formData.password || undefined,
          isActive: formData.isActive,
        });
        showNotification("Sub-user updated successfully.");
      } else {
        const targetStoreId =
          currentUser?.businessId ||
          (typeof localStorage !== "undefined" ? localStorage.getItem("bilzet_active_store_id") : null);

        const res = await teamApi.create({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          role: formData.role,
          customRoleId: formData.customRoleId || null,
          password: formData.password || undefined,
          isActive: formData.isActive,
          storeId: targetStoreId || undefined,
          businessId: targetStoreId || undefined,
        });
        showNotification("Sub-user created successfully.");

        const issuedPassword = formData.password || res?.temporaryPassword;
        const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:5173";
        const inviteLink =
          res?.invitationLink ||
          (res?.inviteToken
            ? `${origin}/accept-invitation?token=${res.inviteToken}&role=${(formData.role || "STAFF").toLowerCase()}`
            : `${origin}/join-team`);

        if (issuedPassword || inviteLink) {
          setCreatedCredentials({
            name: formData.name,
            email: formData.email,
            role: formData.role,
            password: issuedPassword,
            inviteLink: inviteLink,
          });
        }
      }
      setShowAddModal(false);
      loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Failed to save sub-user.";
      showNotification(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickRoleChange = async (user, newRole) => {
    if (user.isOwner) {
      showNotification("The primary store owner role cannot be altered.", "error");
      return;
    }
    if (user.id === currentUser?.id || user.id === currentUser?._id) {
      showNotification("Anti-Privilege Escalation: You cannot change your own role.", "error");
      return;
    }
    try {
      await teamApi.update(user.id || user._id, { role: newRole });
      showNotification(`Role updated to ${newRole} for ${user.name}.`);
      loadData();
    } catch (err) {
      showNotification(err.response?.data?.message || "Failed to update role.", "error");
    }
  };

  const handleToggleStatus = async (user) => {
    if (user.isOwner) {
      showNotification("The primary store owner cannot be deactivated.", "error");
      return;
    }
    if (user.id === currentUser?.id || user.id === currentUser?._id) {
      showNotification("You cannot deactivate your own account.", "error");
      return;
    }

    try {
      await teamApi.toggleStatus(user.id || user._id, !user.isActive);
      showNotification(
        `User ${!user.isActive ? "activated" : "deactivated"} successfully.`
      );
      setUsers((prev) =>
        prev.map((u) =>
          (u.id || u._id) === (user.id || user._id) ? { ...u, isActive: !user.isActive } : u
        )
      );
      loadData();
    } catch (err) {
      showNotification(err.response?.data?.message || "Action failed.", "error");
    }
  };

  const handleDeleteUser = async (user) => {
    if (user.isOwner) {
      showNotification("The primary store owner cannot be removed.", "error");
      return;
    }
    if (user.id === currentUser?.id || user.id === currentUser?._id) {
      showNotification("You cannot delete your own account.", "error");
      return;
    }

    if (!window.confirm(`Are you sure you want to remove ${user.name} from your team?`)) {
      return;
    }

    try {
      await teamApi.remove(user.id || user._id);
      showNotification("Team member removed successfully.");
      setUsers((prev) => prev.filter((u) => (u.id || u._id) !== (user.id || user._id)));
      loadData();
    } catch (err) {
      showNotification(err.response?.data?.message || "Failed to delete user.", "error");
    }
  };

  const handleOpenPermissions = async (user) => {
    if (user.isOwner) {
      showNotification("The primary store owner always retains full permissions across all modules.", "info");
      return;
    }
    if (user.id === currentUser?.id || user.id === currentUser?._id) {
      showNotification("You cannot modify your own permission overrides (Anti-Privilege Escalation).", "error");
      return;
    }
    if (!isPremium) {
      setLockedModal({
        title: "Granular Permission Overrides",
        requiredPlan: "PREMIUM",
        description: "Upgrade to Premium to unlock advanced team management and configure individual permission overrides per user.",
      });
      return;
    }

    setPermissionModalUser(user);
    setLoadingPerms(true);
    try {
      const res = await teamApi.getPermissions(user.id || user._id);
      setPermissionBreakdown(res);
      // Auto expand all modules initially
      const initialExpanded = {};
      if (res?.permissions) {
        res.permissions.forEach((p) => {
          initialExpanded[p.module] = true;
        });
      }
      setExpandedModules(initialExpanded);
    } catch (err) {
      showNotification("Failed to load permissions.", "error");
    } finally {
      setLoadingPerms(false);
    }
  };

  const handleResetAllOverrides = () => {
    if (!permissionBreakdown?.permissions) return;
    setPermissionBreakdown((prev) => {
      const reset = prev.permissions.map((p) => ({
        ...p,
        effective: p.roleDefault,
        hasOverride: false,
        overrideAllowed: null,
        source: "ROLE",
      }));
      return { ...prev, permissions: reset };
    });
    showNotification("All overrides reset to role defaults. Click Save to persist.", "info");
  };

  const handleSetModuleOverrides = (modName, allow) => {
    if (!permissionBreakdown?.permissions) return;
    setPermissionBreakdown((prev) => {
      const updated = prev.permissions.map((p) => {
        if (p.module !== modName) return p;
        return {
          ...p,
          effective: allow,
          hasOverride: allow !== p.roleDefault,
          overrideAllowed: allow !== p.roleDefault ? allow : null,
          source: allow !== p.roleDefault ? (allow ? "USER_OVERRIDE_ALLOW" : "USER_OVERRIDE_DENY") : "ROLE",
        };
      });
      return { ...prev, permissions: updated };
    });
  };

  const handleToggleOverride = (permKey, currentOverride) => {
    if (!permissionBreakdown?.permissions) return;

    setPermissionBreakdown((prev) => {
      const updated = prev.permissions.map((p) => {
        if (p.key !== permKey) return p;

        let nextOverride = null;
        if (currentOverride === null) {
          // If no override, toggle opposite of roleDefault
          nextOverride = !p.roleDefault;
        } else if (currentOverride === true) {
          nextOverride = false;
        } else {
          // Revert back to role default
          nextOverride = null;
        }

        const effective = nextOverride !== null ? nextOverride : p.roleDefault;
        const source =
          nextOverride === true
            ? "USER_OVERRIDE_ALLOW"
            : nextOverride === false
            ? "USER_OVERRIDE_DENY"
            : "ROLE";

        return {
          ...p,
          effective,
          hasOverride: nextOverride !== null,
          overrideAllowed: nextOverride,
          source,
        };
      });

      return { ...prev, permissions: updated };
    });
  };

  const handleSavePermissions = async () => {
    if (!permissionModalUser || !permissionBreakdown?.permissions) return;

    setSubmitting(true);
    try {
      const overrides = permissionBreakdown.permissions
        .filter((p) => p.hasOverride)
        .map((p) => ({
          permissionId: p.id,
          key: p.key,
          allowed: p.overrideAllowed,
        }));

      await teamApi.updatePermissions(permissionModalUser.id || permissionModalUser._id, overrides);
      showNotification("Permissions updated successfully.");
      setPermissionModalUser(null);
      loadData();
    } catch (err) {
      showNotification(err.response?.data?.message || "Failed to update permissions.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase();
    const matchesSearch =
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.phone?.includes(q);

    const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && u.isActive) ||
      (statusFilter === "INACTIVE" && !u.isActive);

    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Feedback Toast */}
      {feedback.message && (
        <div
          className={`flex items-center gap-3 p-3.5 rounded-[var(--radius-control)] border text-sm font-medium ${
            feedback.type === "error"
              ? "bg-[var(--surface)] bg-[var(--ink)] text-[var(--text-heading)]"
              : "bg-[var(--slate-50)] border-[var(--border)] text-[var(--text-heading)]"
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

      {/* Subscription Expiration Warning Banner */}
      {isExpired && (
        <div className="bg-[var(--surface)] border border-[var(--ink)] text-[var(--text-heading)] px-4 py-3 rounded-[var(--radius-control)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-[var(--text-heading)] shrink-0" />
            <span>
              <strong>Subscription Expired:</strong> Your subscription has expired. Existing team data and roles remain preserved, but adding new members and permission overrides require an active subscription.
            </span>
          </div>
          <button
            onClick={() => navigate("/plans")}
            className="px-3.5 py-1.5 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--ink)] text-[var(--brand-green-text)] font-semibold rounded-lg shrink-0 transition cursor-pointer"
          >
            Renew Subscription
          </button>
        </div>
      )}

      {/* Free Plan Pro Feature Banner */}
      {isFree && !isExpired && (
        <div className="bg-[var(--surface)] border border-[var(--border)] text-[var(--text-heading)] px-5 py-4 rounded-[var(--radius-control)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[var(--text-heading)] shrink-0" />
            <span>
              <strong>Free Starter Plan:</strong> Team &amp; Sub-User access requires a Pro or Premium subscription. You have 1 Owner account (0 sub-users). Upgrade to Pro to invite up to 5 team members.
            </span>
          </div>
          <button
            onClick={() => navigate("/plans?tier=PRO")}
            className="px-4 py-2 bg-[var(--ink)] hover:bg-[#111111] text-[var(--text-heading)] font-bold rounded-[var(--radius-control)] shrink-0 transition cursor-pointer"
          >
            Upgrade to Pro
          </button>
        </div>
      )}

      {/* â”€â”€ SIMPLIFIED STATISTICS (3 COMPACT CARDS IN ONE ROW) â”€â”€ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Members */}
        <div className="bg-white rounded-[var(--radius-control)] border border-[#F7F8F7] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#111111]">Total Members</p>
            <p className="text-2xl font-semibold text-[#111111] mt-1 tracking-tight">
              {users.length}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#EAF7F0] border border-[#F7F8F7] flex items-center justify-center text-[#111111]">
            <Users className="w-4 h-4 text-[#111111]" />
          </div>
        </div>

        {/* Active Members */}
        <div className="bg-white rounded-[var(--radius-control)] border border-[#F7F8F7] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#111111]">Active Members</p>
            <p className="text-2xl font-semibold text-[#111111] mt-1 tracking-tight">
              {users.filter((u) => u.isActive !== false).length}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#EAF7F0] border border-[#F7F8F7] flex items-center justify-center text-[#111111]">
            <UserCheck className="w-4 h-4 text-[var(--text-secondary)]" />
          </div>
        </div>

        {/* Team Members Quota */}
        <div className="bg-white rounded-[var(--radius-control)] border border-[#F7F8F7] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#111111]">Team Seats Quota</p>
            <div className="flex items-center gap-2 mt-1">
              <p className="text-2xl font-semibold text-[#111111] tracking-tight">
                {isUnlimited ? "Unlimited" : isFree ? "0" : `${effectiveUsedSeats} / ${effectiveMaxSeats}`}
              </p>
              {isFree && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--text-heading)]">
                  <Lock className="w-2.5 h-2.5" /> Pro Feature
                </span>
              )}
              {isPro && !isUnlimited && (
                <span className="text-[11px] text-[#111111] font-medium">
                  ({effectiveRemainingSeats} left)
                </span>
              )}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#EAF7F0] border border-[#F7F8F7] flex items-center justify-center text-[#111111]">
            {isUnlimited ? (
              <Sparkles className="w-4 h-4 text-[#111111]" />
            ) : isFree ? (
              <Lock className="w-4 h-4 text-[var(--text-heading)]" />
            ) : (
              <Users className="w-4 h-4 text-[#111111]" />
            )}
          </div>
        </div>
      </div>

      {/* â”€â”€ CLEAN TEAM MANAGEMENT TOOLBAR â”€â”€ */}
      <div className="bg-white rounded-[var(--radius-control)] border border-[#F7F8F7] p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
            <Search className="w-4 h-4 text-[#111111] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search team members..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full h-9 pl-9 pr-3 text-xs bg-[#EAF7F0] border border-[#F7F8F7] rounded-lg text-[#111111] placeholder-[#D1E7DC] focus:outline-none focus:border-[#111111] focus:ring-1 focus:ring-[#111111] transition"
            />
          </div>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 px-3 text-xs bg-[#EAF7F0] border border-[#F7F8F7] rounded-lg text-[#111111] font-medium focus:outline-none focus:border-[#111111] focus:ring-1 focus:ring-[#111111] transition"
          >
            <option value="ALL">All Roles</option>
            <option value="ADMIN">Admin / Owner</option>
            <option value="MANAGER">Manager</option>
            <option value="CASHIER">Cashier</option>
            <option value="INVENTORY_STAFF">Inventory Staff</option>
            <option value="SALES_STAFF">Sales Staff</option>
            <option value="HR_MANAGER">HR Manager</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 px-3 text-xs bg-[#EAF7F0] border border-[#F7F8F7] rounded-lg text-[#111111] font-medium focus:outline-none focus:border-[#111111] focus:ring-1 focus:ring-[#111111] transition"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <div className="flex items-center gap-2 justify-end shrink-0">
          {/* Refresh Button */}
          <button
            type="button"
            onClick={loadData}
            title="Refresh list"
            className="h-9 w-9 flex items-center justify-center bg-[#EAF7F0] border border-[#F7F8F7] rounded-lg text-[#111111] hover:text-[#111111] hover:bg-[#EAF7F0] transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>

          {/* Quick Access to Roles Registration Links */}
          <button
            type="button"
            onClick={() => {
              navigate("/settings?tab=roles");
            }}
            className="h-9 px-3 text-xs font-semibold rounded-lg flex items-center gap-1.5 bg-[#EAF7F0] border border-[#F7F8F7] text-[#111111] hover:bg-[#EAF7F0] transition cursor-pointer"
            title="View and copy shareable registration links in Roles Studio"
          >
            <Copy className="w-3.5 h-3.5 text-[var(--text-heading)]" />
            <span className="hidden sm:inline">Role Registration Links</span>
          </button>

          {/* Add Team Member Button (Guarded by Subscription) */}
          <button
            type="button"
            onClick={handleOpenAdd}
            className={`h-9 px-3.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
              isFree
                ? "bg-[var(--surface)] border border-[var(--brand-green)] text-[var(--text-heading)] hover:bg-[var(--surface)]"
                : "bg-[#F7F8F7] hover:bg-[#F7F8F7] text-[#111111]"
            }`}
          >
            {isFree ? (
              <>
                <Lock className="w-3.5 h-3.5 text-[var(--text-heading)]" />
                <span>+ Add Team Member</span>
                <span className="text-[10px] bg-[var(--slate-50)] text-[var(--text-heading)] font-bold px-1.5 py-0.2 rounded-full">PRO</span>
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5" />
                <span>+ Add Team Member</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* â”€â”€ PROFESSIONAL TEAM MEMBERS TABLE â”€â”€ */}
      <div className="bg-white rounded-[var(--radius-control)] border border-[#F7F8F7] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#F7F8F7] bg-[#F7F8F7] text-[11px] font-semibold text-[#111111] uppercase tracking-wider">
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Permissions</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F7F8F7] text-xs">
              {filteredUsers.length === 0 ? (
                /* â”€â”€ MINIMAL EMPTY STATE â”€â”€ */
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center">
                    <div className="max-w-xs mx-auto flex flex-col items-center">
                      <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] flex items-center justify-center text-[#111111] mb-3">
                        <Users className="w-5 h-5 text-[#111111]" />
                      </div>
                      <p className="text-sm font-semibold text-[#111111]">No team members yet</p>
                      <p className="text-xs text-[#111111] mt-1 mb-4">
                        {search || roleFilter !== "ALL" || statusFilter !== "ALL"
                          ? "No members match the current filter criteria."
                          : "Add your first team member to get started."}
                      </p>
                      {!search && roleFilter === "ALL" && statusFilter === "ALL" && (
                        <button
                          type="button"
                          onClick={handleOpenAdd}
                          className={`h-8 px-3.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                            isFree
                              ? "bg-[var(--surface)] border border-[var(--ink)] text-[var(--text-heading)] hover:bg-[var(--surface)]"
                              : "bg-[#F7F8F7] hover:bg-[#F7F8F7] text-[#111111]"
                          }`}
                        >
                          {isFree ? (
                            <>
                              <Lock className="w-3.5 h-3.5 text-[var(--text-heading)]" />
                              <span>+ Add Team Member</span>
                              <span className="text-[10px] bg-[var(--slate-50)] text-[var(--text-heading)] font-bold px-1.5 py-0.2 rounded-full">PRO</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>+ Add Team Member</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredUsers
                  .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                  .map((u) => (
                    <tr key={u.id || u._id} className="hover:bg-[#EAF7F0] transition group">
                      {/* Member Column */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs uppercase shrink-0 ${
                              u.isOwner
                                ? "bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--ink)]"
                                : "bg-[#EAF7F0] text-[#111111] border border-[#F7F8F7]"
                            }`}
                          >
                            {u.name?.slice(0, 2) || "U"}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-[#111111] flex items-center gap-1.5 truncate">
                              <span>{u.name}</span>
                              {u.isOwner && (
                                <span className="text-[10px] font-semibold text-[var(--text-heading)] shrink-0">
                                  Owner
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#111111] truncate">{u.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Contact Column */}
                      <td className="py-3 px-4 text-[#111111]">
                        {u.phone || <span className="text-[#D1E7DC] italic">—</span>}
                      </td>

                      {/* Role Column */}
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#111111]">
                          <Shield className="w-3 h-3 text-[#111111]" />
                          {u.roleName || u.role}
                        </span>
                      </td>

                      {/* Permissions Column */}
                      <td className="py-3 px-4">
                        {u.isOwner ? (
                          <span className="text-xs font-medium text-[var(--text-heading)]">
                            Full Access
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenPermissions(u)}
                            className={`text-xs font-medium flex items-center gap-1.5 border px-2.5 py-1 rounded-lg transition cursor-pointer ${
                              isPremium
                                ? "text-[#111111] hover:text-[#111111] bg-[#EAF7F0] hover:bg-[#F7F8F7] border-[#F7F8F7]"
                                : "text-[#111111] hover:text-[#111111] bg-[#EAF7F0] border-[#F7F8F7]"
                            }`}
                            title="Configure permission overrides"
                          >
                            <Key className="w-3 h-3 text-[#111111]" />
                            <span>
                              {u.overridesCount > 0 ? `${u.overridesCount} Overrides` : "Standard Access"}
                            </span>
                          </button>
                        )}
                      </td>

                      {/* Status Column */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${ u.isActive !== false ? "text-[#111111]" : "text-[#111111]" }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.isActive !== false ? "bg-[var(--slate-50)]" : "bg-[var(--slate-50)]"
                            }`}
                          />
                          {u.isActive !== false ? "Active" : "Inactive"}
                        </span>
                      </td>

                      {/* Actions Column */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {!u.isOwner && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(u)}
                                title="Edit user"
                                className="p-1.5 text-[#111111] hover:text-[#111111] hover:bg-[#EAF7F0] rounded-md transition cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleToggleStatus(u)}
                                title={u.isActive !== false ? "Deactivate user" : "Activate user"}
                                className={`p-1.5 rounded-md transition cursor-pointer ${
                                  u.isActive !== false
                                    ? "text-[#111111] hover:bg-[var(--slate-600)] hover:bg-[var(--surface)]"
                                    : "text-[var(--text-secondary)] hover:bg-[var(--slate-50)]"
                                }`}
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                title="Delete user"
                                className="p-1.5 text-[#111111] hover:bg-[var(--slate-600)] hover:bg-[var(--surface)] rounded-md transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>

        {/* â”€â”€ PAGINATION CONTROLS â”€â”€ */}
        {filteredUsers.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-white border-t border-[#F7F8F7] text-xs text-[#111111]">
            <div>
              Showing <span className="font-semibold text-[#111111]">{(currentPage - 1) * pageSize + 1}</span> to{" "}
              <span className="font-semibold text-[#111111]">
                {Math.min(currentPage * pageSize, filteredUsers.length)}
              </span>{" "}
              of <span className="font-semibold text-[#111111]">{filteredUsers.length}</span> members
            </div>
            {Math.ceil(filteredUsers.length / pageSize) > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1 border border-[#F7F8F7] rounded-md hover:bg-[#EAF7F0] disabled:opacity-40 disabled:pointer-events-none text-[#111111] font-medium transition cursor-pointer"
                >
                  Previous
                </button>
                <span className="px-2 font-medium text-[#111111]">
                  {currentPage} / {Math.ceil(filteredUsers.length / pageSize)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((p) =>
                      Math.min(Math.ceil(filteredUsers.length / pageSize), p + 1)
                    )
                  }
                  disabled={currentPage === Math.ceil(filteredUsers.length / pageSize)}
                  className="px-2.5 py-1 border border-[#F7F8F7] rounded-md hover:bg-[#EAF7F0] disabled:opacity-40 disabled:pointer-events-none text-[#111111] font-medium transition cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* â”€â”€ MODAL 1: ADD / EDIT TEAM MEMBER â”€â”€ */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-[var(--radius-panel)] max-w-lg w-full border border-[var(--border)] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-5 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-[var(--slate-50)] border border-[var(--ink)]/30 rounded-[var(--radius-control)] text-[var(--text-heading)]">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-base">
                    {editingUser ? "Edit Team Member" : "Add Team Member"}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {editingUser ? "Update profile and role settings" : "Assign access within your business store"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-1.5 rounded-lg transition"
              >
                âœ•
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Full Name <span className="text-[var(--text-heading)]">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Suresh Kumar"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--ink)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Email Address <span className="text-[var(--text-heading)]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(editingUser)}
                    placeholder="user@bilzet.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--ink)] disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Mobile Phone
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--ink)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Assigned Role <span className="text-[var(--text-heading)]">*</span>
                </label>
                <select
                  value={formData.role}
                  disabled={Boolean(editingUser && (editingUser.id === currentUser?.id || editingUser.id === currentUser?._id))}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] disabled:opacity-60 disabled:bg-[var(--canvas)] font-medium"
                >
                  <option value="MANAGER">Manager (Operational Store Supervisor: Billing, Stock, Purchases, Reports)</option>
                  <option value="STAFF">Staff (Retail Sales: POS Billing, Delivery Challans, Customers)</option>
                  <option value="CASHIER">Cashier (Point-of-Sale Counter Billing &amp; Receipts)</option>
                  <option value="CA">Chartered Accountant (CA: Sales, Purchases, GST Review &amp; Audit Portal)</option>
                  <option value="ADMIN">Administrator (Full Store Ownership &amp; System Settings)</option>
                  {roles
                    .filter((r) => !["ADMIN", "MANAGER", "STAFF", "CASHIER", "CA"].includes(r.code))
                    .map((r) => (
                      <option
                        key={r.id || r._id}
                        value={r.code}
                        disabled={!isPremium}
                      >
                        {r.name} {!isPremium ? "— (Premium Feature Locked)" : "(Custom Role)"}
                      </option>
                    ))}
                </select>
                {!isPremium && roles.some((r) => !["ADMIN", "MANAGER", "STAFF", "CASHIER"].includes(r.code)) && (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-[var(--slate-50)]/80 border border-[var(--border)] mt-1.5 text-[11px] text-[var(--text-heading)]">
                    <span className="flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[var(--text-heading)] shrink-0" />
                      <span>Custom role assignment requires Premium plan.</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddModal(false);
                        navigate("/plans?tier=PREMIUM&redirect=/team");
                      }}
                      className="font-bold text-[var(--text-heading)] hover:bg-[var(--slate-600)] underline ml-2 shrink-0 cursor-pointer"
                    >
                      Upgrade to Premium
                    </button>
                  </div>
                )}
                {Boolean(editingUser && (editingUser.id === currentUser?.id || editingUser.id === currentUser?._id)) && (
                  <p className="text-[11px] text-[var(--text-heading)] bg-[var(--surface)] p-2 rounded-lg border border-[var(--ink)] mt-1.5 font-medium flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Anti-Privilege Escalation: You cannot modify your own assigned role.</span>
                  </p>
                )}
              </div>

              {/* Live Role Capability Preview */}
              <div className="p-3 bg-[var(--slate-50)]/70 border border-[var(--border)] rounded-[var(--radius-control)] space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text-heading)] flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[var(--text-heading)]" />
                    {ROLE_PREVIEWS[formData.role]?.title || formData.role} Role Permissions
                  </span>
                  <span className="text-[10px] font-bold text-[var(--text-heading)] uppercase">
                    Default Profile
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {ROLE_PREVIEWS[formData.role]?.description || "Assigned permissions per organizational hierarchy."}
                </p>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {(ROLE_PREVIEWS[formData.role]?.badges || ["View", "Create", "Print"]).map((b, i) => (
                    <span key={i} className="text-[10px] text-[var(--text-secondary)] font-medium">
                      ✓ {b}
                    </span>
                  ))}
                </div>
              </div>

              {/* Status Toggle */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Account Status
                </label>
                <div className="flex items-center justify-between bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] p-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        formData.isActive ? "bg-[var(--slate-50)] animate-pulse" : "bg-[var(--slate-600)]"
                      }`}
                    />
                    <span className="text-xs font-semibold text-[var(--text-heading)]">
                      {formData.isActive ? "Active (Member can login & work)" : "Inactive / Suspended"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, isActive: !prev.isActive }))}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      formData.isActive ? "bg-[var(--ink)]" : "bg-[var(--slate-50)]"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white ring-0 transition duration-200 ease-in-out ${
                        formData.isActive ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Password Field */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[var(--text-secondary)]">
                    {editingUser ? "Reset Password (Optional)" : "Login Password"}
                  </label>
                  {!editingUser && (
                    <button
                      type="button"
                      onClick={generateSecurePassword}
                      className="text-[11px] font-semibold text-[var(--text-heading)] hover:bg-[var(--slate-700)] flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-[var(--text-heading)]" />
                      Generate Secure Password
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder={
                      editingUser
                        ? "Leave blank to keep unchanged"
                        : "Enter password (or click generate above)"
                    }
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full pl-3.5 pr-10 py-2 text-sm bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--ink)] font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-0.5"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <p className="text-[10px] text-[var(--text-muted)] mt-1">
                  Encrypted using industry standard bcrypt. Never exposed in plain text.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-[var(--border)] rounded-[var(--radius-control)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] text-[var(--brand-green-text)] rounded-[var(--radius-control)] text-xs font-semibold disabled:opacity-50"
                >
                  {submitting ? "Saving…" : editingUser ? "Update Member" : "Create Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* â”€â”€ MODAL 2: GRANULAR PERMISSION INSPECTION & OVERRIDES â”€â”€ */}
      {permissionModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-[var(--radius-panel)] max-w-2xl w-full border border-[var(--border)] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Header */}
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-[var(--slate-50)] border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-heading)]">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-base">
                    Permissions: {permissionModalUser.name}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <span>Role: <strong className="text-[var(--text-secondary)]">{permissionModalUser.role}</strong></span>
                    <span>•</span>
                    <span className="text-[var(--text-muted)]">Role-Based Access Control</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setPermissionModalUser(null)}
                className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-1.5 rounded-lg transition"
              >
                âœ•
              </button>
            </div>

            {/* View Mode Selector Tabs */}
            <div className="flex items-center gap-1 px-5 pt-3 border-b border-[var(--border)] bg-[var(--canvas)]">
              <button
                type="button"
                onClick={() => setPermSearch("") || setExpandedModules({}) || setFormData((p) => ({ ...p, _permTab: "matrix" }))}
                className={`px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
                  (formData._permTab || "matrix") === "matrix"
                    ? "bg-[var(--ink)] text-[var(--text-heading)] bg-white rounded-t-lg"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-secondary)]"
                }`}
              >
                Assigned Permissions Matrix (View / Create / Edit / Delete / Print / Export)
              </button>
              <button
                type="button"
                onClick={() => setFormData((p) => ({ ...p, _permTab: "overrides" }))}
                className={`px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
                  formData._permTab === "overrides"
                    ? "bg-[var(--ink)] text-[var(--text-heading)] bg-white rounded-t-lg"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-secondary)]"
                }`}
              >
                Manage Access &amp; Overrides
              </button>
            </div>

            {(formData._permTab === "overrides") && (
              /* Legend & Search Bar for Overrides Mode */
              <div className="px-5 py-3 bg-[var(--canvas)] border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 text-[var(--text-secondary)]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--slate-600)]" /> Role Default
                  </span>
                  <span className="flex items-center gap-1 text-[var(--brand-green-hover)] font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--ink)]" /> Override: Granted
                  </span>
                  <span className="flex items-center gap-1 text-[var(--text-heading)] font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--ink)]" /> Override: Revoked
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetAllOverrides}
                    className="px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--slate-700)] bg-white hover:bg-[var(--canvas)] border border-[var(--border)] rounded-lg transition cursor-pointer"
                  >
                    Reset All to Defaults
                  </button>
                  <input
                    type="text"
                    placeholder="Filter permissions…"
                    value={permSearch}
                    onChange={(e) => setPermSearch(e.target.value)}
                    className="px-2.5 py-1 text-xs bg-white border border-[var(--border)] rounded-lg w-40 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Matrix View Content */}
            {(!formData._permTab || formData._permTab === "matrix") && (
              <div className="p-5 overflow-y-auto space-y-4 flex-1">
                <div className="p-3 bg-[var(--slate-50)]/60 border border-[var(--ink)]/30/80 rounded-[var(--radius-control)] flex items-center justify-between text-xs text-[var(--text-heading)]">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[var(--text-heading)] shrink-0" />
                    <span>
                      Permissions assigned to <strong>{permissionModalUser.name}</strong> according to role <strong>{permissionModalUser.role}</strong> and active overrides.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData((p) => ({ ...p, _permTab: "overrides" }))}
                    className="px-2.5 py-1 bg-white hover:bg-[var(--slate-50)] border border-[var(--ink)]/30 rounded-lg font-bold text-[var(--brand-green-hover)] transition shrink-0 cursor-pointer"
                  >
                    Customize Overrides →
                  </button>
                </div>

                <div className="border border-[var(--border)] rounded-[var(--radius-control)] overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--canvas)] text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                        <th className="py-2.5 px-3.5">Module Name</th>
                        <th className="py-2.5 px-2 text-center">View</th>
                        <th className="py-2.5 px-2 text-center">Create</th>
                        <th className="py-2.5 px-2 text-center">Edit</th>
                        <th className="py-2.5 px-2 text-center">Delete</th>
                        <th className="py-2.5 px-2 text-center">Print</th>
                        <th className="py-2.5 px-2 text-center">Export</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {[
                        { name: "Billing & Sales POS", prefix: "billing." },
                        { name: "Inventory & Stock", prefix: "inventory." },
                        { name: "Sales Operations (Challans & Returns)", prefix: "sales_ops." },
                        { name: "Purchases & Suppliers", prefix: "purchases." },
                        { name: "Customer Details", prefix: "customers." },
                        { name: "Staff & Attendance", prefix: "staff." },
                        { name: "Reports & Analytics", prefix: "reports." },
                        { name: "Business Settings & Team", prefix: "settings." },
                      ].map((mod) => {
                        const checkAction = (act) => {
                          if (!permissionBreakdown?.permissions) {
                            const preset = ROLE_PREVIEWS[permissionModalUser.role]?.matrix?.find(m => m.module.toLowerCase().includes(mod.name.toLowerCase().split(" ")[0]));
                            return preset ? Boolean(preset[act]) : false;
                          }
                          const found = permissionBreakdown.permissions.find(p => p.key.startsWith(mod.prefix) && (p.action === act || p.key.endsWith(`.${act}`)));
                          return found ? Boolean(found.effective) : false;
                        };

                        return (
                          <tr key={mod.name} className="hover:bg-[var(--canvas)] transition">
                            <td className="py-3 px-3.5 font-bold text-[var(--text-heading)]">
                              {mod.name}
                            </td>
                            {["view", "create", "edit", "delete", "print", "export"].map((act) => {
                              const allowed = checkAction(act);
                              return (
                                <td key={act} className="py-3 px-2 text-center">
                                  {allowed ? (
                                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--slate-50)] text-[var(--text-heading)] font-bold text-xs" title={`${act}: Allowed`}>
                                      ✓
                                    </span>
                                  ) : (
                                    <span className="inline-block text-[var(--text-muted)] font-mono text-sm" title={`${act}: Denied`}>
                                      —
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Overrides List Content */}
            {formData._permTab === "overrides" && (
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {loadingPerms ? (
                <div className="py-12 text-center text-[var(--text-muted)] flex flex-col items-center gap-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-[var(--text-heading)]" />
                  <p className="text-xs">Loading effective permissions…</p>
                </div>
              ) : !permissionBreakdown?.permissions ? (
                <p className="text-center text-[var(--text-muted)] text-xs py-8">No permissions catalog loaded.</p>
              ) : (
                (() => {
                  // Group permissions by module
                  const grouped = {};
                  permissionBreakdown.permissions.forEach((p) => {
                    if (
                      permSearch &&
                      !p.key.toLowerCase().includes(permSearch.toLowerCase()) &&
                      !p.description?.toLowerCase().includes(permSearch.toLowerCase())
                    ) {
                      return;
                    }
                    if (!grouped[p.module]) grouped[p.module] = [];
                    grouped[p.module].push(p);
                  });

                  return Object.keys(grouped).map((mod) => (
                    <div key={mod} className="border border-[var(--border)] rounded-[var(--radius-control)] overflow-hidden">
                      <div
                        className="flex items-center justify-between px-4 py-2.5 bg-[var(--canvas)] border-b border-[var(--border)] select-none"
                      >
                        <div
                          onClick={() =>
                            setExpandedModules((prev) => ({ ...prev, [mod]: !prev[mod] }))
                          }
                          className="flex items-center gap-2 cursor-pointer flex-1"
                        >
                          <span className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wide">
                            {mod} Module ({grouped[mod].length})
                          </span>
                          {expandedModules[mod] ? (
                            <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px]">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSetModuleOverrides(mod, true);
                            }}
                            className="px-2 py-0.5 text-[var(--text-heading)] hover:bg-[var(--slate-50)] border border-[var(--ink)]/30 rounded font-semibold transition"
                          >
                            Grant All
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSetModuleOverrides(mod, false);
                            }}
                            className="px-2 py-0.5 text-[var(--text-heading)] hover:bg-[var(--surface)] border border-[var(--ink)] rounded font-semibold transition"
                          >
                            Deny All
                          </button>
                        </div>
                      </div>

                      {expandedModules[mod] && (
                        <div className="divide-y divide-[var(--border)]">
                          {grouped[mod].map((perm) => (
                            <div
                              key={perm.key}
                              className="px-4 py-2.5 flex items-center justify-between hover:bg-[var(--canvas)] transition"
                            >
                              <div className="pr-3">
                                <div className="text-xs font-semibold text-[var(--text-heading)] flex items-center gap-2">
                                  <span>{perm.key}</span>
                                  {perm.hasOverride && (
                                    <span
                                      className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                        perm.overrideAllowed
                                          ? "bg-[var(--slate-50)] text-[var(--brand-green-hover)] border border-[var(--ink)]/30"
                                          : "bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--ink)]"
                                      }`}
                                    >
                                      {perm.overrideAllowed ? "Force Grant" : "Force Deny"}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-[var(--text-muted)]">
                                  {perm.description || perm.action}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleToggleOverride(perm.key, perm.overrideAllowed)}
                                className={`px-3 py-1 rounded-lg text-xs font-semibold transition border flex items-center gap-1.5 ${
                                  perm.effective
                                    ? perm.hasOverride
                                      ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] bg-[var(--ink)]"
                                      : "bg-[var(--slate-50)] text-[var(--text-heading)] border-[var(--border)] hover:bg-[var(--slate-50)]"
                                    : perm.hasOverride
                                    ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] bg-[var(--ink)]"
                                    : "bg-[var(--canvas)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--slate-50)]"
                                }`}
                              >
                                {perm.effective ? (
                                  <>
                                    <Unlock className="w-3 h-3" />
                                    <span>Allowed</span>
                                  </>
                                ) : (
                                  <>
                                    <Lock className="w-3 h-3" />
                                    <span>Denied</span>
                                  </>
                                )}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ));
                })()
              )}
            </div>
            )}

            {/* Footer */}
            <div className="p-4 border-t border-[var(--border)] bg-[var(--canvas)] flex items-center justify-between">
              <p className="text-[11px] text-[var(--text-muted)]">
                Overrides take immediate precedence over role inheritance.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPermissionModalUser(null)}
                  className="px-3.5 py-1.5 border border-[var(--border)] rounded-[var(--radius-control)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSavePermissions}
                  className="px-4 py-1.5 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] text-[var(--brand-green-text)] rounded-[var(--radius-control)] text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Saving…" : "Save Permissions"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* â”€â”€ MODAL 3: CREATED CREDENTIALS HANDOFF DIALOG â”€â”€ */}
      {createdCredentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-[var(--radius-panel)] max-w-md w-full border border-[var(--border)] shadow-2xl p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-heading)] flex items-center justify-center shrink-0">
                <CheckCircle2 size={22} />
              </div>
              <div>
                <h3 className="font-bold text-[var(--text-heading)] text-base">Sub-User Account Created!</h3>
                <p className="text-xs text-[var(--text-secondary)]">Provide these credentials securely to your employee.</p>
              </div>
            </div>

            <div className="bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)] font-medium">Name:</span>
                <span className="font-bold text-[var(--text-heading)]">{createdCredentials.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)] font-medium">Username / Email:</span>
                <span className="font-mono font-semibold text-[var(--text-heading)]">{createdCredentials.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)] font-medium">Assigned Role:</span>
                <span className="font-bold text-[var(--text-heading)]">{createdCredentials.role}</span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-[var(--border)]">
                <span className="text-[var(--text-secondary)] font-medium">Login Password:</span>
                <span className="font-mono font-bold text-[var(--text-heading)]">
                  {createdCredentials.password}
                </span>
              </div>

              {createdCredentials.inviteLink && (
                <div className="pt-2 border-t border-[var(--border)] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-secondary)] font-medium">Invitation Link:</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(createdCredentials.inviteLink);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }}
                      className="text-[11px] text-[var(--text-heading)] hover:bg-[var(--slate-700)] font-semibold inline-flex items-center gap-1 cursor-pointer transition"
                    >
                      {copiedLink ? <Check size={12} className="text-[var(--text-secondary)]" /> : <Copy size={12} />}
                      <span>{copiedLink ? "Link Copied!" : "Copy Link"}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-[var(--border)]">
                    <ExternalLink size={13} className="text-[var(--text-heading)] shrink-0" />
                    <span className="font-mono text-[11px] text-[var(--text-secondary)] truncate select-all flex-1">
                      {createdCredentials.inviteLink}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const details = [
                    "BILZET Login Credentials & Invitation:",
                    `Name: ${createdCredentials.name}`,
                    `Username / Email: ${createdCredentials.email}`,
                    `Assigned Role: ${createdCredentials.role}`,
                    `Login Password: ${createdCredentials.password}`,
                    createdCredentials.inviteLink ? `Invitation Link: ${createdCredentials.inviteLink}` : "",
                  ]
                    .filter(Boolean)
                    .join("\n");

                  navigator.clipboard.writeText(details);
                  setCopiedKey(true);
                  setTimeout(() => setCopiedKey(false), 2500);
                }}
                className="flex-1 py-2 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] text-[var(--brand-green-text)] rounded-[var(--radius-control)] text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {copiedKey ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedKey ? "Copied to Clipboard!" : "Copy Login Credentials"}</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatedCredentials(null)}
                className="px-4 py-2 border border-[var(--border)] rounded-[var(--radius-control)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas)] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* â”€â”€ LOCKED FEATURE MODAL â”€â”€ */}
      {lockedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-[var(--radius-panel)] max-w-md w-full border border-[var(--border)] shadow-2xl overflow-hidden p-6 text-center space-y-4 animate-in zoom-in-95">
            <div className="w-14 h-14 rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--ink)] flex items-center justify-center mx-auto text-[var(--text-heading)]">
              <Lock className="w-7 h-7" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--ink)] uppercase mb-2">
                {lockedModal.requiredPlan} Feature
              </div>
              <h3 className="text-lg font-bold text-[var(--text-heading)]">{lockedModal.title}</h3>
              <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                {lockedModal.description}
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setLockedModal(null)}
                className="w-full sm:w-auto px-5 py-2.5 border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--canvas)] rounded-[var(--radius-control)] text-xs font-semibold transition cursor-pointer"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() => {
                  setLockedModal(null);
                  navigate("/plans?tier=PRO&redirect=/team");
                }}
                className="w-full sm:w-auto px-5 py-2.5 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[#111111] text-[var(--brand-green-text)] rounded-[var(--radius-control)] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-[var(--text-heading)]" />
                <span>Choose Pro (5 Seats)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLockedModal(null);
                  navigate("/plans?tier=PREMIUM&redirect=/team");
                }}
                className="w-full sm:w-auto px-5 py-2.5 bg-[var(--ink)] hover:bg-[#E7EAE8] text-[var(--brand-green-hover)] rounded-[var(--radius-control)] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Choose Premium (Unlimited Seats)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
