import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield,
  Plus,
  Edit2,
  Trash2,
  Lock,
  Crown,
  CheckSquare,
  Square,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Layers,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Link2,
  Clock,
  ExternalLink,
  Sparkles,
  Share2,
} from "lucide-react";
import { rolesApi, subscriptionApi, roleInvitationApi } from "../../api";
import { usePermissions } from "../../hooks/usePermissions";
import { useAuth } from "../../store/auth";

export default function RolesManagement() {
  const navigate = useNavigate();
  const { isOwner, isSuperAdmin } = usePermissions();
  const authUser = useAuth((s) => s.user);

  const [roles, setRoles] = useState([]);
  const [catalog, setCatalog] = useState({ permissions: [], grouped: {}, modules: [] });
  const [usage, setUsage] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modal & Locked Feature state
  const [lockedModal, setLockedModal] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleForm, setRoleForm] = useState({
    name: "",
    description: "",
    permissionKeys: [],
  });

  const [expandedModules, setExpandedModules] = useState({});
  const [feedback, setFeedback] = useState({ message: "", type: "success" });
  const [submitting, setSubmitting] = useState(false);
  // Registration Link States
  const [copiedRoleId, setCopiedRoleId] = useState(null);
  const [linkLoadingId, setLinkLoadingId] = useState(null);
  const [linkSettingsModal, setLinkSettingsModal] = useState(null); // { role, linkData, loading, actionLoading }
  const [createdLinkModal, setCreatedLinkModal] = useState(null); // { roleName, link, expiresAt, maxUses }


  // Effective Subscription Tier Evaluation
  const effectiveTier = (() => {
    if (authUser?.role === "SUPER_ADMIN" || authUser?.isSuperAdmin) {
      return "PREMIUM";
    }
    if (usage?.isExpired || usage?.status === "EXPIRED" || usage?.status === "CANCELLED") {
      return "FREE";
    }
    if (usage?.planTier) {
      return usage.planTier.toUpperCase();
    }
    if (authUser?.subscription?.planTier) {
      return authUser.subscription.planTier.toUpperCase();
    }
    try {
      const savedData = localStorage.getItem("bilzet_subscription_data");
      if (savedData) {
        const parsed = JSON.parse(savedData);
        if (parsed.status === "EXPIRED" || parsed.status === "CANCELLED" || parsed.isExpired) return "FREE";
        if (parsed.planTier) return parsed.planTier.toUpperCase();
        if (parsed.currentPlan) return parsed.currentPlan.toUpperCase();
      }
    } catch (_) {}
    return "FREE";
  })();

  const isPremium = effectiveTier === "PREMIUM" || effectiveTier === "ENTERPRISE";

  const loadData = async () => {
    setLoading(true);
    try {
      const [rolesRes, catalogRes, usageRes] = await Promise.all([
        rolesApi.list().catch(() => ({ roles: [] })),
        rolesApi.permissionsCatalog().catch(() => null),
        subscriptionApi.getUsage().catch(() => null),
      ]);

      setRoles(rolesRes.roles || []);
      if (usageRes) setUsage(usageRes);
      if (catalogRes) {
        setCatalog(catalogRes);
        // Expand all modules by default
        const exp = {};
        (catalogRes.modules || []).forEach((m) => {
          exp[m] = true;
        });
        setExpandedModules(exp);
      }
    } catch (err) {
      console.warn("Failed to load roles:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);


  const handleCopyRoleLink = async (role, e) => {
    if (e) e.stopPropagation();
    const rId = role.id || role._id;
    setLinkLoadingId(rId);
    try {
      const res = await roleInvitationApi.generateRoleLink({
        role: role.code || role.name,
        appRoleId: role.isSystem ? undefined : role.id,
        name: role.name,
      });

      const linkToCopy = res.registrationLink || res.inviteLink;
      await navigator.clipboard.writeText(linkToCopy);
      setCopiedRoleId(rId);
      setTimeout(() => setCopiedRoleId(null), 2500);
      showNotification(`Registration link for "${role.name}" copied to clipboard!`);
    } catch (err) {
      showNotification(err.response?.data?.message || err.message || "Failed to generate registration link.", "error");
    } finally {
      setLinkLoadingId(null);
    }
  };

  const handleOpenLinkSettings = async (role) => {
    setLinkSettingsModal({ role, linkData: null, loading: true, actionLoading: false });
    try {
      const res = await roleInvitationApi.generateRoleLink({
        role: role.code || role.name,
        appRoleId: role.isSystem ? undefined : role.id,
        name: role.name,
      });
      setLinkSettingsModal({ role, linkData: res, loading: false, actionLoading: false });
    } catch (err) {
      showNotification(err.response?.data?.message || "Failed to fetch link settings.", "error");
      setLinkSettingsModal(null);
    }
  };

  const handleRegenerateRoleLink = async (role) => {
    if (!linkSettingsModal) return;
    setLinkSettingsModal((prev) => ({ ...prev, actionLoading: true }));
    try {
      const res = await roleInvitationApi.generateRoleLink({
        role: role.code || role.name,
        appRoleId: role.isSystem ? undefined : role.id,
        name: role.name,
        forceNew: true,
      });
      setLinkSettingsModal({ role, linkData: res, loading: false, actionLoading: false });
      showNotification("A fresh registration link has been generated!");
    } catch (err) {
      showNotification(err.response?.data?.message || "Failed to regenerate link.", "error");
      setLinkSettingsModal((prev) => ({ ...prev, actionLoading: false }));
    }
  };

  const showNotification = (message, type = "success") => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback({ message: "", type: "success" }), 4000);
  };

  const handleOpenCreate = () => {
    if (!isPremium) {
      setLockedModal({
        title: "Custom Roles Studio — Premium Feature",
        requiredPlan: "PREMIUM",
        description: "Upgrade to Premium to unlock advanced team management and create tailored roles for your staff.",
      });
      return;
    }
    setEditingRole(null);
    setRoleForm({
      name: "",
      description: "",
      permissionKeys: [],
    });
    setShowModal(true);
  };

  const handleOpenEdit = (role) => {
    if (role.isSystem) {
      showNotification("System roles are standard presets and cannot be modified.", "error");
      return;
    }
    if (!isPremium) {
      setLockedModal({
        title: "Custom Roles Studio — Premium Feature",
        requiredPlan: "PREMIUM",
        description: "Upgrade to Premium to unlock advanced team management and modify custom roles.",
      });
      return;
    }
    setEditingRole(role);
    setRoleForm({
      name: role.name || "",
      description: role.description || "",
      permissionKeys: role.permissions?.map((p) => p.key) || [],
    });
    setShowModal(true);
  };

  const handleTogglePermission = (permKey) => {
    setRoleForm((prev) => {
      const exists = prev.permissionKeys.includes(permKey);
      return {
        ...prev,
        permissionKeys: exists
          ? prev.permissionKeys.filter((k) => k !== permKey)
          : [...prev.permissionKeys, permKey],
      };
    });
  };

  const handleToggleModuleAll = (moduleName) => {
    const modulePerms = catalog.grouped[moduleName] || [];
    const moduleKeys = modulePerms.map((p) => p.key);
    const allSelected = moduleKeys.every((k) => roleForm.permissionKeys.includes(k));

    setRoleForm((prev) => {
      let updated;
      if (allSelected) {
        // Deselect all in module
        updated = prev.permissionKeys.filter((k) => !moduleKeys.includes(k));
      } else {
        // Select all in module
        const set = new Set([...prev.permissionKeys, ...moduleKeys]);
        updated = Array.from(set);
      }
      return { ...prev, permissionKeys: updated };
    });
  };

  const handleSaveRole = async (e) => {
    e.preventDefault();
    if (!roleForm.name.trim()) return;

    setSubmitting(true);
    try {
      if (editingRole) {
        await rolesApi.update(editingRole.id || editingRole._id, {
          name: roleForm.name,
          description: roleForm.description,
          permissionKeys: roleForm.permissionKeys,
        });
        showNotification("Custom role updated successfully.");
      } else {
        const createdRes = await rolesApi.create({
          name: roleForm.name,
          description: roleForm.description,
          permissionKeys: roleForm.permissionKeys,
        });
        showNotification("Custom role created successfully.");

        // Automatically generate registration invitation link for newly created role
        try {
          const roleObj = createdRes?.role || createdRes;
          const roleCode = roleObj?.code || roleForm.name.toUpperCase().replace(/\s+/g, "_");
          const linkRes = await roleInvitationApi.generateRoleLink({
            role: roleCode,
            appRoleId: roleObj?.id,
            name: roleForm.name,
            permissions: roleForm.permissionKeys,
          });

          if (linkRes?.registrationLink) {
            setCreatedLinkModal({
              roleName: roleForm.name,
              link: linkRes.registrationLink,
              expiresAt: linkRes.expiresAt,
              maxUses: linkRes.maxUses,
            });
          }
        } catch (_) {}
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      showNotification(err.response?.data?.message || err.message || "Failed to save role.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRole = async (role) => {
    if (role.isSystem) {
      showNotification("System roles cannot be deleted.", "error");
      return;
    }

    if (!isPremium) {
      setLockedModal({
        title: "Custom Roles Studio — Premium Feature",
        requiredPlan: "PREMIUM",
        description: "Upgrade to Premium to manage and delete custom roles.",
      });
      return;
    }

    if (!window.confirm(`Are you sure you want to delete role "${role.name}"?`)) {
      return;
    }

    try {
      await rolesApi.remove(role.id || role._id);
      showNotification("Role deleted successfully.");
      loadData();
    } catch (err) {
      showNotification(err.response?.data?.message || "Failed to delete role.", "error");
    }
  };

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

      {/* Premium Lock Banner for Free & Pro tiers */}
      {!isPremium && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-sm text-[var(--text-heading)] font-heading">Custom Roles &amp; Permissions Studio</h4>
                <span className="text-[10px] font-bold text-[var(--text-heading)] uppercase tracking-wide">
                  Premium Feature
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed max-w-xl font-medium">
                Upgrade to Premium to unlock advanced team management, build tailored custom roles, and configure granular action privileges.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("/plans?tier=PREMIUM&redirect=/roles")}
            className="px-5 py-2.5 bg-[var(--ink)] hover:bg-[#111111] text-[var(--text-heading)] rounded-[var(--radius-control)] text-xs font-bold flex items-center gap-2 transition shrink-0 cursor-pointer"
          >
            <Crown className="w-4 h-4 text-[var(--text-heading)]" />
            Upgrade to Premium
          </button>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-[var(--radius-panel)] border border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[var(--text-heading)]" />
            <h3 className="font-bold text-[var(--text-heading)] text-base">Roles &amp; Permissions Studio</h3>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            System preset roles are locked for security. You can define custom roles with tailored privileges for specialized staff positions.
          </p>
        </div>

        {isPremium ? (
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] rounded-[var(--radius-control)] text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Custom Role
          </button>
        ) : (
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-[var(--canvas)] hover:bg-[var(--slate-50)] text-[var(--text-secondary)] border border-[var(--border)] rounded-[var(--radius-control)] text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <Lock className="w-4 h-4 text-[var(--text-heading)]" />
            <span>Create Custom Role</span>
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[var(--canvas)] text-[var(--text-heading)]">
              PREMIUM
            </span>
          </button>
        )}
      </div>

      {/* Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map((role) => (
          <div
            key={role.id || role._id}
            className="bg-white rounded-[var(--radius-control)] border border-[var(--border)] p-5 hover: transition flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-1.5">
                    {role.name}
                    {role.isSystem ? (
                      <span className="p-0.5 text-[var(--text-muted)]" title="System Locked Preset">
                        <Lock className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-[var(--text-heading)]">
                        Custom
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-2">
                    {role.description || "Standard role preset"}
                  </p>
                </div>

                <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                  {role.permissionsCount || role.permissions?.length || 0} Actions
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border)] space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>{role.userCount || 0} member(s) assigned</span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenLinkSettings(role)}
                    className="p-1.5 hover:bg-[var(--canvas)] text-[var(--text-secondary)] hover:bg-[var(--slate-600)] rounded-md transition"
                    title="Link Settings, Expiry & Details"
                  >
                    <Clock className="w-3.5 h-3.5" />
                  </button>

                  {!role.isSystem && (
                    <>
                      <button
                        onClick={() => handleOpenEdit(role)}
                        className="p-1.5 hover:bg-[var(--slate-50)] text-[var(--text-secondary)] hover:bg-[var(--slate-600)] rounded-md transition"
                        title="Edit role"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteRole(role)}
                        className="p-1.5 hover:bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--slate-600)] rounded-md transition"
                        title="Delete role"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Requirement 2: Dedicated Copy Registration Link button on each role */}
              <button
                type="button"
                onClick={(e) => handleCopyRoleLink(role, e)}
                disabled={linkLoadingId === (role.id || role._id)}
                className="w-full py-2 px-3 bg-[var(--slate-50)]/80 hover:bg-[var(--canvas)] text-[var(--text-heading)] hover:bg-[var(--slate-600)] rounded-[var(--radius-control)] text-xs font-semibold flex items-center justify-center gap-1.5 transition border border-[var(--border)]/70 cursor-pointer active:scale-[0.98]"
                title="Copy Registration Link for this role"
              >
                {copiedRoleId === (role.id || role._id) ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                    <span className="text-[var(--text-heading)] font-bold">Registration Link Copied!</span>
                  </>
                ) : linkLoadingId === (role.id || role._id) ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--text-heading)]" />
                    <span>Generating Link…</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[var(--text-heading)]" />
                    <span>Copy Registration Link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>


      {/* â”€â”€ MODAL: REGISTRATION LINK CREATED (Auto-shown after custom role creation) â”€â”€ */}
      {createdLinkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-[var(--radius-panel)] max-w-lg w-full border border-[var(--border)] shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-[var(--text-heading)] text-base">Custom Role &amp; Link Ready!</h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Role <span className="font-semibold text-[var(--text-heading)]">{createdLinkModal.roleName}</span> was created. Share this registration link with candidates:
                </p>
              </div>
            </div>

            <div className="p-3 bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[var(--text-heading)] shrink-0" />
              <span className="font-mono text-xs text-[var(--text-secondary)] truncate select-all flex-1">
                {createdLinkModal.link}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] pt-1">
              <span>Expires: {createdLinkModal.expiresAt ? new Date(createdLinkModal.expiresAt).toLocaleDateString() : "7 days"}</span>
              <span>Single or Multi-use within plan</span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setCreatedLinkModal(null)}
                className="px-4 py-2 border border-[var(--border)] hover:bg-[var(--canvas)] text-[var(--text-secondary)] text-xs font-semibold rounded-[var(--radius-control)] transition"
              >
                Close
              </button>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(createdLinkModal.link);
                  showNotification("Registration link copied to clipboard!");
                  setCreatedLinkModal(null);
                }}
                className="px-4 py-2 bg-[var(--ink)] hover:bg-[var(--ink)] text-white text-xs font-semibold rounded-[var(--radius-control)] flex items-center gap-1.5 transition"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Registration Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* â”€â”€ MODAL: LINK SETTINGS, EXPIRY & REVOCATION â”€â”€ */}
      {linkSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-[var(--radius-panel)] max-w-lg w-full border border-[var(--border)] shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2">
                <Link2 className="w-5 h-5 text-[var(--text-heading)]" />
                <h3 className="font-bold text-[var(--text-heading)] text-base">
                  Registration Link: {linkSettingsModal.role.name}
                </h3>
              </div>
              <button
                onClick={() => setLinkSettingsModal(null)}
                className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-1 rounded-lg"
              >
                âœ•
              </button>
            </div>

            {linkSettingsModal.loading ? (
              <div className="py-8 text-center text-[var(--text-muted)]">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[var(--text-heading)]" />
                Retrieving active registration link…
              </div>
            ) : linkSettingsModal.linkData ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">Shareable Registration Link</label>
                  <div className="p-3 bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] flex items-center gap-2">
                    <span className="font-mono text-xs text-[var(--text-secondary)] truncate select-all flex-1">
                      {linkSettingsModal.linkData.registrationLink || linkSettingsModal.linkData.inviteLink}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        const link = linkSettingsModal.linkData.registrationLink || linkSettingsModal.linkData.inviteLink;
                        await navigator.clipboard.writeText(link);
                        showNotification("Registration link copied to clipboard!");
                      }}
                      className="p-1.5 hover:bg-[var(--slate-50)] text-[var(--text-heading)] rounded-lg transition"
                      title="Copy Link"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)]">
                    <span className="text-[var(--text-muted)] block text-[11px]">Expiration Date</span>
                    <span className="font-bold text-[var(--text-heading)]">
                      {linkSettingsModal.linkData.expiresAt ? new Date(linkSettingsModal.linkData.expiresAt).toLocaleDateString() : "7 Days"}
                    </span>
                  </div>
                  <div className="p-3 bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)]">
                    <span className="text-[var(--text-muted)] block text-[11px]">Usage Limits</span>
                    <span className="font-bold text-[var(--text-heading)]">
                      {linkSettingsModal.linkData.usesCount || 0} / {linkSettingsModal.linkData.maxUses || 1} uses
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-[var(--surface)] border border-[var(--ink)] rounded-[var(--radius-control)] text-xs text-[var(--text-heading)] flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[var(--text-heading)] shrink-0 mt-0.5" />
                  <span>
                    When a candidate registers through this link, they are automatically connected to your store with this role and assigned permissions.
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => handleRegenerateRoleLink(linkSettingsModal.role)}
                    disabled={linkSettingsModal.actionLoading}
                    className="px-3 py-1.5 text-xs text-[var(--text-heading)] hover:bg-[var(--surface)] border border-[var(--ink)] rounded-[var(--radius-control)] font-semibold transition cursor-pointer"
                  >
                    {linkSettingsModal.actionLoading ? "Regenerating…" : "Revoke & Regenerate Link"}
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      const link = linkSettingsModal.linkData.registrationLink || linkSettingsModal.linkData.inviteLink;
                      await navigator.clipboard.writeText(link);
                      showNotification("Registration link copied!");
                      setLinkSettingsModal(null);
                    }}
                    className="px-4 py-2 bg-[var(--ink)] hover:bg-[var(--ink)] text-white text-xs font-semibold rounded-[var(--radius-control)] flex items-center gap-1.5 transition"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Link &amp; Close
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* â”€â”€ MODAL: CREATE / EDIT CUSTOM ROLE â”€â”€ */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-[var(--radius-panel)] max-w-2xl w-full border border-[var(--border)] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-5 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[var(--text-heading)]" />
                <h3 className="font-bold text-[var(--text-heading)] text-base">
                  {editingRole ? "Edit Custom Role" : "Create Custom Role"}
                </h3>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-1.5 rounded-lg transition"
              >
                âœ•
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="flex-1 flex flex-col overflow-hidden">
              <div className="p-5 space-y-4 border-b border-[var(--border)] bg-[var(--canvas)]">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Role Title <span className="text-[var(--text-heading)]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Cashier &amp; Inventory Lead"
                    value={roleForm.name}
                    onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[var(--border)] rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--border)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    placeholder="Short summary of this role's duties"
                    value={roleForm.description}
                    onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[var(--border)] rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--border)]"
                  />
                </div>
              </div>

              {/* Permission Checkboxes */}
              <div className="p-5 overflow-y-auto space-y-4 flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wide">
                    Mapped Actions ({roleForm.permissionKeys.length} selected)
                  </h4>
                </div>

                {catalog.modules?.map((mod) => {
                  const perms = catalog.grouped[mod] || [];
                  const allInModSelected = perms.every((p) => roleForm.permissionKeys.includes(p.key));

                  return (
                    <div key={mod} className="border border-[var(--border)] rounded-[var(--radius-control)] overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-2.5 bg-[var(--canvas)] select-none border-b border-[var(--border)]">
                        <div
                          onClick={() => handleToggleModuleAll(mod)}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          {allInModSelected ? (
                            <CheckSquare className="w-4 h-4 text-[var(--text-heading)]" />
                          ) : (
                            <Square className="w-4 h-4 text-[var(--text-muted)]" />
                          )}
                          <span className="text-xs font-bold text-[var(--text-heading)] uppercase">
                            {mod}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedModules((prev) => ({ ...prev, [mod]: !prev[mod] }))
                          }
                          className="p-1 text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                        >
                          {expandedModules[mod] ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      {expandedModules[mod] && (
                        <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white">
                          {perms.map((p) => {
                            const checked = roleForm.permissionKeys.includes(p.key);
                            return (
                              <label
                                key={p.key}
                                className={`flex items-start gap-2.5 p-2 rounded-lg border text-xs cursor-pointer transition ${
                                  checked
                                    ? "bg-[var(--slate-50)]/50 border-[var(--border)] text-[var(--text-heading)]"
                                    : "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--canvas)]"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => handleTogglePermission(p.key)}
                                  className="mt-0.5 rounded text-[var(--text-heading)] focus:border-[var(--slate-600)]"
                                />
                                <div>
                                  <div className="font-semibold">{p.key}</div>
                                  <div className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                                    {p.description || p.action}
                                  </div>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-[var(--border)] bg-[var(--canvas)] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-[var(--border)] rounded-[var(--radius-control)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] rounded-[var(--radius-control)] text-xs font-semibold disabled:opacity-50"
                >
                  {submitting ? "Saving…" : editingRole ? "Update Role" : "Create Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* â”€â”€ LOCKED FEATURE MODAL â”€â”€ */}
      {lockedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-[var(--radius-panel)] max-w-md w-full border border-[var(--border)] shadow-2xl overflow-hidden p-6 text-center space-y-4 animate-in zoom-in-95">
            <div className="w-14 h-14 rounded-[var(--radius-panel)] bg-[var(--slate-50)] border border-[var(--border)] flex items-center justify-center mx-auto text-[var(--text-heading)]">
              <Lock className="w-7 h-7" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--canvas)] text-[var(--text-heading)] border border-[var(--border)] uppercase mb-2">
                {lockedModal.requiredPlan} Feature
              </div>
              <h3 className="text-lg font-bold text-[var(--text-heading)]">{lockedModal.title}</h3>
              <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                {lockedModal.description}
              </p>
            </div>
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setLockedModal(null)}
                className="px-4 py-2 border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--canvas)] rounded-[var(--radius-control)] text-xs font-semibold transition cursor-pointer"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = lockedModal.requiredPlan;
                  setLockedModal(null);
                  navigate(`/plans?tier=${target}&redirect=/roles`);
                }}
                className="px-5 py-2 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--ink)] text-[var(--brand-green-text)] rounded-[var(--radius-control)] text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
              >
                <Crown className="w-4 h-4" />
                Upgrade to Premium
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
