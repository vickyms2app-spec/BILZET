import { useState, useRef, useEffect } from "react";
import {
  Store,
  ChevronDown,
  Check,
  RefreshCw,
  Plus,
  MapPin,
  Building2,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { useStore } from "../../store/storeContext";
import { useAuth } from "../../store/auth";

export default function StoreSwitcher({ variant = "header" }) {
  const { user } = useAuth();
  const {
    stores,
    currentStore,
    loading,
    switching,
    toast,
    fetchStores,
    switchStore,
    createStore,
    clearToast,
  } = useStore();

  const [open, setOpen] = useState(false);
  const [createModal, setCreateModal] = useState(false);
  const [newStoreName, setNewStoreName] = useState("");
  const [newStoreAddress, setNewStoreAddress] = useState("");
  const dropdownRef = useRef(null);

  const isAdmin =
    user?.role === "ADMIN" ||
    user?.role === "SUPER_ADMIN" ||
    user?.isOwner ||
    !user?.role;

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Initial fetch of stores on mount & listen to store changes across app
  useEffect(() => {
    fetchStores();
    const handleStoreChange = () => {
      fetchStores();
    };
    window.addEventListener("bilzet:store-changed", handleStoreChange);
    return () => window.removeEventListener("bilzet:store-changed", handleStoreChange);
  }, [fetchStores]);

  const handleSelect = async (storeId) => {
    if (storeId === currentStore?.id) {
      setOpen(false);
      return;
    }
    try {
      await switchStore(storeId);
      setOpen(false);
    } catch {
      // Toast handles error display
    }
  };

  const handleCreateStore = async (e) => {
    e.preventDefault();
    if (!newStoreName.trim()) return;
    try {
      await createStore({
        name: newStoreName.trim(),
        address: newStoreAddress.trim() || "Branch Store",
      });
      setCreateModal(false);
      setNewStoreName("");
      setNewStoreAddress("");
    } catch {}
  };

  const cachedStore = (() => {
    try {
      return JSON.parse(localStorage.getItem("bilzet_active_store") || "null");
    } catch {
      return null;
    }
  })();

  const hasMultipleStores = stores.length > 1;
  const storeDisplayName = currentStore?.name || cachedStore?.name || "BILZET Store";
  const storeDisplayAddress = currentStore?.address || cachedStore?.address || "Main Branch";

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // VARIANT: SIDEBAR (Bottom sidebar card)
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  if (variant === "sidebar") {
    if (!isAdmin || !hasMultipleStores) {
      // Single store display (no switcher clutter)
      return (
        <div className="bg-white/[0.06] border border-white/[0.08] rounded-[var(--radius-control)] p-2.5 flex items-center gap-2 text-left">
          <div className="w-7 h-7 rounded-lg bg-[var(--ink)]/30 text-[var(--text-heading)] border border-[var(--ink)]/30 flex items-center justify-center shrink-0">
            <Store size={14} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-white truncate leading-tight">
              {storeDisplayName}
            </p>
            <p className="text-[9px] text-[var(--text-muted)] truncate">{storeDisplayAddress}</p>
          </div>
        </div>
      );
    }

    return (
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          disabled={switching}
          className="w-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] rounded-[var(--radius-control)] p-2.5 flex items-center justify-between gap-2 text-left transition duration-150 cursor-pointer"
          title="Switch Store"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[var(--ink)]/30 text-[var(--text-heading)] border border-[var(--ink)]/30 flex items-center justify-center shrink-0">
              {switching ? (
                <RefreshCw size={14} className="animate-spin text-[var(--text-heading)]" />
              ) : (
                <Store size={14} />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-white truncate leading-tight">
                {storeDisplayName}
              </p>
              <p className="text-[9px] text-[var(--text-muted)] truncate">{storeDisplayAddress}</p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-[var(--text-heading)] font-semibold shrink-0">
            <ChevronDown
              size={12}
              className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
            />
          </div>
        </button>

        {open && (
          <div className="absolute bottom-full left-0 right-0 mb-2 bg-[#111111] border border-white/[0.12] rounded-[var(--radius-control)] shadow-2xl p-1.5 z-50 animate-in fade-in zoom-in-95 backdrop-blur-md">
            <div className="px-2 py-1.5 border-b border-white/[0.08] mb-1">
              <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Authorized Stores ({stores.length})
              </p>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-1">
              {stores.map((s) => {
                const isSelected = s.id === currentStore?.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelect(s.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-bold"
                        : "text-[var(--on-ink-muted)] hover:bg-white/[0.08] hover:text-white"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{s.name}</p>
                      <p
                        className={`truncate text-[10px] ${
                          isSelected ? "text-[var(--brand-green-hover)]" : "text-[var(--text-muted)]"
                        }`}
                      >
                        {s.address || "Main Branch"}
                      </p>
                    </div>
                    {isSelected && <Check size={14} className="shrink-0 text-white" />}
                  </button>
                );
              })}
            </div>

            {isAdmin && (
              <div className="pt-1 mt-1 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setCreateModal(true);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[var(--text-heading)] hover:text-white hover:bg-white/[0.08] flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Add Branch Store</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // VARIANT: HEADER (Top Header Bar)
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  const currentGstin = currentStore?.gstin || cachedStore?.gstin || user?.gstin || "33AAAAA0000A1Z5";

  if (!isAdmin || !hasMultipleStores) {
    // Single store Admin or staff: clean subtle display with GSTIN
    return (
      <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)] text-xs font-medium text-[var(--text-heading)]">
        <div className="w-6 h-6 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0">
          <Store size={13} />
        </div>
        <div className="flex flex-col text-left leading-tight">
          <span className="font-semibold text-[var(--text-heading)] truncate max-w-[130px]">{storeDisplayName}</span>
          <span className="text-[10px] font-mono text-[var(--text-secondary)] truncate">GSTIN: {currentGstin}</span>
        </div>
      </div>
    );
  }

  // Multiple-store Admin: Clean minimal dropdown trigger with GSTIN
  return (
    <>
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          disabled={switching}
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-[var(--radius-control)] hover:bg-[var(--canvas)] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-heading)] transition cursor-pointer"
          title="Switch Store / GSTIN"
        >
          {switching ? (
            <RefreshCw size={14} className="animate-spin text-[var(--text-heading)] shrink-0" />
          ) : (
            <div className="w-6 h-6 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0">
              <Store size={13} />
            </div>
          )}

          <div className="flex flex-col text-left leading-tight hidden sm:flex">
            <span className="font-semibold text-[var(--text-heading)] truncate max-w-[130px]">
              {storeDisplayName}
            </span>
            <span className="text-[10px] font-mono text-[var(--text-secondary)] truncate">
              GSTIN: {currentGstin}
            </span>
          </div>

          <ChevronDown
            size={13}
            className={`text-[var(--text-secondary)] transition-transform duration-200 ml-0.5 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* Dropdown Menu */}
        {open && (
          <div className="absolute right-0 mt-2 w-64 bg-[var(--surface)] rounded-[var(--radius-panel)] shadow-[var(--shadow-overlay)] border border-[var(--border)] p-2 z-50 animate-in fade-in zoom-in-95">
            <div className="px-3 py-2 border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                  Authorized Stores
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Select a store to switch application context
                </p>
              </div>
            </div>

            <div className="max-h-60 overflow-y-auto py-1 space-y-1">
              {stores.map((s) => {
                const isSelected = s.id === currentStore?.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelect(s.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-[var(--radius-control)] text-xs transition flex items-center justify-between gap-2.5 cursor-pointer ${
                      isSelected
                        ? "bg-[var(--slate-50)] border border-[var(--ink)]/30/70 text-[var(--text-heading)] font-bold"
                        : "hover:bg-[var(--canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs ${
                          isSelected
                            ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                            : "bg-[var(--canvas)] text-[var(--text-secondary)]"
                        }`}
                      >
                        <Building2 size={13} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold leading-tight">{s.name}</p>
                        <p className="truncate text-[10px] text-[var(--text-muted)] flex items-center gap-1 mt-0.5">
                          <MapPin size={9} />
                          <span>{s.address || "Main Branch"}</span>
                        </p>
                      </div>
                    </div>

                    {isSelected && (
                      <span className="w-5 h-5 rounded-full bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] flex items-center justify-center shrink-0">
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {isAdmin && (
              <div className="pt-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setCreateModal(true);
                  }}
                  className="w-full text-left px-3 py-2 rounded-[var(--radius-control)] text-xs font-bold text-[var(--text-heading)] hover:bg-[var(--slate-50)] transition flex items-center gap-2 cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Add Branch Store</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Switching / Success Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-control)] text-xs font-semibold shadow-xl border animate-in slide-in-from-bottom-5 duration-200 ${
            toast.type === "error"
              ? "bg-[var(--surface)] text-[var(--text-heading)] bg-[var(--ink)]"
              : toast.type === "success"
              ? "bg-[var(--slate-50)] text-[var(--text-heading)] border-[var(--border)]"
              : "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] border-[var(--ink-hover)]"
          }`}
        >
          {toast.type === "error" ? (
            <AlertCircle size={15} className="text-[var(--text-heading)] shrink-0" />
          ) : toast.type === "success" ? (
            <CheckCircle2 size={15} className="text-[var(--text-secondary)] shrink-0" />
          ) : (
            <RefreshCw size={14} className="animate-spin text-[var(--text-heading)] shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={clearToast}
            className="ml-2 text-[var(--text-muted)] hover:text-[var(--text-secondary)] cursor-pointer"
          >
            <X size={12} />
          </button>
        </div>
      )}

      {/* Add Store Branch Modal */}
      {createModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-[var(--radius-panel)] p-6 max-w-sm w-full shadow-2xl border border-[var(--border)] animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)] mb-4">
              <div className="flex items-center gap-2">
                <Store size={18} className="text-[var(--text-heading)]" />
                <h3 className="font-bold text-[var(--text-heading)] text-sm">Add Store Branch</h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateModal(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-1"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateStore} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">
                  Store / Branch Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. XYZ Furniture, South Branch"
                  value={newStoreName}
                  onChange={(e) => setNewStoreName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">
                  Branch Address / Location
                </label>
                <input
                  type="text"
                  placeholder="e.g. 88 Gandhi Rd, South Branch"
                  value={newStoreAddress}
                  onChange={(e) => setNewStoreAddress(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-medium"
                />
              </div>

              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCreateModal(false)}
                  className="flex-1 py-2 px-3 border border-[var(--border)] hover:bg-[var(--canvas)] text-[var(--text-secondary)] rounded-[var(--radius-control)] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={switching || !newStoreName.trim()}
                  className="flex-1 py-2 px-3 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] text-[var(--brand-green-text)] rounded-[var(--radius-control)] text-xs font-bold shadow-blue-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {switching ? "Creating…" : "Create Store"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
