import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCircle2,
  XCircle,
  Clock,
  Building2,
  ShieldCheck,
  UserCheck,
  Sparkles,
  Check,
  X,
  AlertTriangle,
  ArrowUpRight,
  Inbox,
  RefreshCw,
  Mail,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "../../store/auth";
import { notificationApi, roleInvitationApi } from "../../api";
import { getWorkspaceRedirectPath } from "../../utils/workspaceRouter";

export default function NotificationBell({ theme = "light" }) {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener("bilzet:open-notifications", handleOpen);
    return () => window.removeEventListener("bilzet:open-notifications", handleOpen);
  }, []);
  const [activeTab, setActiveTab] = useState("all"); // 'all' | 'invitations'
  const [notifications, setNotifications] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);

  const panelRef = useRef(null);

  const fetchNotificationData = useCallback(async () => {
    if (!user) return;
    try {
      const [notesRes, unreadRes, invitesRes] = await Promise.allSettled([
        notificationApi.list({ limit: 20 }),
        notificationApi.getUnreadCount(),
        roleInvitationApi.getMyInvitations(),
      ]);

      const notesData = notesRes.status === "fulfilled" ? notesRes.value : null;
      const fetchedNotes =
        notesData?.notifications ||
        notesData?.data?.notifications ||
        (Array.isArray(notesData) ? notesData : []);
      setNotifications(fetchedNotes);

      const invitesData = invitesRes.status === "fulfilled" ? invitesRes.value : null;
      const fetchedInvites =
        invitesData?.invitations ||
        invitesData?.data?.invitations ||
        (Array.isArray(invitesData) ? invitesData : []);
      setInvitations(fetchedInvites);

      const unreadData = unreadRes.status === "fulfilled" ? unreadRes.value : null;
      const rawUnread =
        typeof unreadData?.unreadCount === "number"
          ? unreadData.unreadCount
          : typeof unreadData?.data?.unreadCount === "number"
          ? unreadData.data.unreadCount
          : fetchedNotes.filter((n) => !n.isRead).length;

      // Pending invitations should also alert the user!
      const totalBadge = rawUnread + fetchedInvites.length;
      setUnreadCount(totalBadge);
    } catch (err) {
      console.warn("[NotificationBell] Failed to fetch notifications:", err);
    }
  }, [user]);

  // Initial load + periodic polling (every 12s) + refetch on window focus & realtime events
  useEffect(() => {
    fetchNotificationData();

    const interval = setInterval(fetchNotificationData, 12000);
    const onFocus = () => fetchNotificationData();
    const onCustomRefresh = () => fetchNotificationData();
    const onRealtime = (e) => {
      const type = e?.detail?.type;
      if (
        type === "INVITATION_CREATED" ||
        type === "CA_INVITATION_CREATED" ||
        type === "NOTIFICATION_RECEIVED" ||
        type === "ROLE_ASSIGNED" ||
        type === "CA_INVITATION_ACCEPTED"
      ) {
        fetchNotificationData();
      }
    };

    window.addEventListener("focus", onFocus);
    window.addEventListener("bilzet:refresh-notifications", onCustomRefresh);
    window.addEventListener("bilzet:realtime", onRealtime);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("bilzet:refresh-notifications", onCustomRefresh);
      window.removeEventListener("bilzet:realtime", onRealtime);
    };
  }, [fetchNotificationData]);

  // Refetch when dropdown opens
  useEffect(() => {
    if (isOpen) {
      fetchNotificationData();
    }
  }, [isOpen, fetchNotificationData]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(invitations.length);
    } catch (err) {
      console.warn("Failed to mark all as read:", err);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await notificationApi.markRead(notif.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (_) {}
    }

    if (notif.type === "ROLE_INVITATION" || notif.invitationId) {
      setActiveTab("invitations");
      return;
    }

    if (notif.data?.link) {
      setIsOpen(false);
      navigate(notif.data.link);
    }
  };

  const handleAcceptInvite = async (invite) => {
    setActionLoadingId(invite.id);
    setStatusMessage(null);
    try {
      const res = await roleInvitationApi.accept({
        token: invite.token || invite.id,
      });

      setStatusMessage({
        type: "success",
        text: `Invitation accepted! Welcome to ${invite.business?.name || "the business"}.`,
      });

      // Refresh authentication/session context
      if (refreshUser) {
        await refreshUser();
      }

      // Re-fetch notification data
      await fetchNotificationData();

      // Dispatch global store change event
      window.dispatchEvent(new CustomEvent("bilzet:store-changed", { detail: { businessId: invite.businessId } }));

      setTimeout(() => {
        setIsOpen(false);
        const nextPath = getWorkspaceRedirectPath({ role: invite.role, businessId: invite.businessId });
        navigate(nextPath);
      }, 1200);
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err?.response?.data?.message || err?.message || "Failed to accept invitation.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeclineInvite = async (invite) => {
    if (!window.confirm(`Decline the invitation to join ${invite.business?.name || "this business"}?`)) {
      return;
    }
    setActionLoadingId(invite.id);
    setStatusMessage(null);
    try {
      await roleInvitationApi.decline({
        token: invite.token || invite.id,
      });

      setStatusMessage({
        type: "info",
        text: "Invitation declined.",
      });

      await fetchNotificationData();
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err?.response?.data?.message || err?.message || "Failed to decline invitation.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const pendingInvitesCount = invitations.length;

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        id="notification-bell-btn"
        onClick={() => setIsOpen(!isOpen)}
        className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--surface)] hover:bg-[var(--bg-page)] text-[var(--text-heading)] border border-[var(--border)] transition cursor-pointer flex items-center justify-center relative"
        title="Notifications & Invitations"
        aria-label="Notifications"
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--indigo-600)] ring-2 ring-[var(--surface)]" />
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-84 sm:w-96 bg-[var(--surface)] rounded-[var(--radius-panel)] shadow-[var(--shadow-overlay)] border border-[var(--border)] z-50 animate-in fade-in zoom-in-95 overflow-hidden">
          {/* Header */}
          <div className="p-3.5 border-b border-[var(--border)] bg-[var(--bg-page)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--text-heading)] border border-[var(--indigo-600)]/20 flex items-center justify-center font-bold">
                  <Bell size={14} />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-[var(--text-heading)]">Notification Center</h4>
                  <p className="text-[10px] text-[var(--text-secondary)]">Activity and role invitations</p>
                </div>
              </div>

              {notifications.some((n) => !n.isRead) && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-[11px] font-semibold text-[var(--text-heading)] hover:underline cursor-pointer"
                >
                  Mark all as read
                </button>
              )}
            </div>

            {/* Status Message (Toast inside panel) */}
            {statusMessage && (
              <div
                className={`mt-2.5 p-2 rounded-lg text-[11px] font-medium flex items-center gap-1.5 ${
                  statusMessage.type === "success"
                    ? "bg-[var(--surface-soft)] text-[var(--text-heading)] border border-[var(--border)]"
                    : statusMessage.type === "error"
                    ? "bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--indigo-600)]"
                    : "bg-[var(--bg-page)] text-[var(--text-secondary)] border border-[var(--border)]"
                }`}
              >
                {statusMessage.type === "success" ? (
                  <CheckCircle2 size={13} className="shrink-0 text-[var(--text-secondary)]" />
                ) : (
                  <AlertTriangle size={13} className="shrink-0 text-[var(--text-heading)]" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-semibold transition ${
                  activeTab === "all"
                    ? "bg-white text-[var(--text-heading)] border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-[var(--bg-page)]"
                }`}
              >
                All Activity
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("invitations")}
                className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-semibold transition flex items-center justify-center gap-1.5 ${
                  activeTab === "invitations"
                    ? "bg-white text-[var(--text-heading)] border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-[var(--bg-page)]"
                }`}
              >
                <span>Invitations</span>
                {pendingInvitesCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--indigo-600)]">
                    {pendingInvitesCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border)] p-2">
            {activeTab === "invitations" ? (
              // Invitations Tab
              invitations.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                  <Inbox size={26} className="mx-auto text-[var(--text-muted)] mb-2" />
                  <p className="font-semibold text-[var(--text-secondary)]">No pending invitations</p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    When an admin invites you to a store, it will appear here.
                  </p>
                </div>
              ) : (
                invitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-3 my-1 rounded-[var(--radius-control)] bg-[var(--bg-page)] border border-[var(--border)] hover:border-[var(--indigo-600)]/30 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-[var(--surface-soft)]/80 text-[var(--indigo-700)] flex items-center justify-center shrink-0">
                          <Building2 size={16} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[var(--text-heading)]">
                            {inv.business?.name || "Business Workspace"}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] font-bold text-[var(--text-heading)]">
                              {inv.role}
                            </span>
                            {inv.department && (
                              <span className="text-[10px] text-[var(--text-secondary)] font-medium">
                                • {inv.department}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">
                        {new Date(inv.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    {inv.message && (
                      <p className="mt-2 text-[11px] text-[var(--text-secondary)] bg-white p-2 rounded-lg border border-[var(--border)] italic">
                        &quot;{inv.message}&quot;
                      </p>
                    )}

                    <div className="mt-2 text-[10px] text-[var(--text-muted)] flex items-center justify-between">
                      <span>Invited by: {inv.inviter?.name || inv.inviter?.email || "Store Admin"}</span>
                      {inv.expiresAt && (
                        <span>Expires: {new Date(inv.expiresAt).toLocaleDateString()}</span>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="mt-3 flex items-center gap-2 pt-2 border-t border-[var(--border)]">
                      <button
                        type="button"
                        onClick={() => handleAcceptInvite(inv)}
                        disabled={actionLoadingId === inv.id}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                      >
                        {actionLoadingId === inv.id ? (
                          <RefreshCw size={13} className="animate-spin" />
                        ) : (
                          <Check size={13} />
                        )}
                        <span>Accept Invitation</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeclineInvite(inv)}
                        disabled={actionLoadingId === inv.id}
                        className="py-1.5 px-3 rounded-lg bg-[var(--indigo-100)]/70 hover:bg-[var(--surface)] hover:text-[var(--indigo-600)] text-[var(--text-secondary)] text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                ))
              )
            ) : (
              // All Activity Tab
              notifications.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                  <CheckCircle2 size={24} className="mx-auto text-[var(--text-secondary)] mb-1.5 opacity-80" />
                  <p className="font-semibold text-[var(--text-secondary)]">All caught up</p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">No unread notifications</p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => handleNotificationClick(n)}
                    className={`py-2.5 px-2.5 rounded-[var(--radius-control)] cursor-pointer transition flex items-start gap-2.5 my-0.5 ${
                      !n.isRead ? "bg-[var(--surface-soft)]/50 hover:bg-[var(--surface-soft)]" : "hover:bg-[var(--bg-page)]"
                    }`}
                  >
                    <div className="mt-0.5">
                      {n.type === "ROLE_INVITATION" ? (
                        <UserCheck size={16} className="text-[var(--text-heading)]" />
                      ) : n.type === "INVITATION_ACCEPTED" ? (
                        <CheckCircle2 size={16} className="text-[var(--text-secondary)]" />
                      ) : n.type === "INVITATION_REJECTED" ? (
                        <XCircle size={16} className="text-[var(--text-heading)]" />
                      ) : (
                        <Sparkles size={16} className="text-[var(--text-heading)]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className={`text-xs ${!n.isRead ? "font-bold text-[var(--text-heading)]" : "font-medium text-[var(--text-secondary)]"}`}>
                          {n.title}
                        </p>
                        {!n.isRead && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--indigo-600)] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">{n.message}</p>
                      <span className="text-[10px] text-[var(--text-muted)] mt-1 block font-mono">
                        {new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <ArrowUpRight size={13} className="text-[var(--text-muted)] shrink-0 mt-1" />
                  </div>
                ))
              )
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-[var(--bg-page)] border-t border-[var(--border)] flex items-center justify-between text-[10px] text-[var(--text-muted)]">
            <span>BILZET Realtime In-App Notification Engine</span>
            <button
              type="button"
              onClick={fetchNotificationData}
              className="hover:text-[var(--text-secondary)] transition flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw size={11} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
