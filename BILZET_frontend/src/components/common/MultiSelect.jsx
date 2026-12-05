import { useState, useRef, useEffect, useMemo, useId } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search, Check, X } from "lucide-react";

/**
 * MultiSelect
 * Searchable multi-selection dropdown on desktop and bottom-sheet picker on mobile (<640px).
 */
export default function MultiSelect({
  options = [],
  value = [],
  onChange,
  label,
  placeholder = "Select options...",
  searchPlaceholder = "Search...",
  emptyMessage = "No options found.",
  disabled = false,
  required = false,
  error = "",
  className = "",
}) {
  const autoId = useId();
  const controlId = `multi-select-${autoId}`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  const containerRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mql.matches);
    update();
    if (mql.addEventListener) {
      mql.addEventListener("change", update);
      return () => mql.removeEventListener("change", update);
    }
    mql.addListener(update);
    return () => mql.removeListener(update);
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const timer = setTimeout(() => searchRef.current?.focus(), 20);
    const onOutside = (e) => {
      if (!isMobile && containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open, isMobile]);

  const normalized = useMemo(
    () =>
      (options || []).map((o) =>
        typeof o === "string" || typeof o === "number"
          ? { value: String(o), label: String(o) }
          : { value: String(o.value), label: o.label ?? String(o.value), subtitle: o.subtitle }
      ),
    [options]
  );

  const selectedSet = useMemo(() => new Set((value || []).map(String)), [value]);
  const selectedOptions = useMemo(
    () => normalized.filter((o) => selectedSet.has(o.value)),
    [normalized, selectedSet]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalized;
    return normalized.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.subtitle && o.subtitle.toLowerCase().includes(q))
    );
  }, [normalized, query]);

  const toggleValue = (val) => {
    const next = new Set(selectedSet);
    if (next.has(val)) next.delete(val);
    else next.add(val);
    onChange?.(Array.from(next));
  };

  const listUI = (
    <div className="flex flex-col">
      <div className="p-2.5 border-b border-[var(--border)] bg-[var(--canvas)]">
        <div className="relative flex items-center">
          <Search size={15} className="absolute left-3 text-[var(--text-muted)] pointer-events-none" />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full min-h-[40px] sm:min-h-[36px] pl-9 pr-3 py-1.5 text-sm sm:text-xs bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)]"
          />
        </div>
      </div>
      <ul className="overflow-y-auto p-1.5 space-y-0.5 max-h-[55vh] sm:max-h-60">
        {filtered.map((opt) => {
          const checked = selectedSet.has(opt.value);
          return (
            <li key={opt.value}>
              <button
                type="button"
                onClick={() => toggleValue(opt.value)}
                className={`w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-[var(--radius-control)] text-left text-sm sm:text-xs flex items-center justify-between gap-2 cursor-pointer ${
                  checked
                    ? "bg-[var(--light-green)] text-[var(--brand-green-text)] font-semibold"
                    : "text-[var(--text-heading)] hover:bg-[var(--canvas)]"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                <span
                  className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                    checked
                      ? "bg-[var(--brand-green)] border-[var(--brand-green)] text-[var(--on-ink)]"
                      : "border-[var(--border-strong)] bg-[var(--surface)]"
                  }`}
                >
                  {checked && <Check size={12} />}
                </span>
              </button>
            </li>
          );
        })}
        {filtered.length === 0 && (
          <li className="px-3 py-6 text-center text-xs text-[var(--text-muted)]">{emptyMessage}</li>
        )}
      </ul>
    </div>
  );

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {label && (
        <label htmlFor={controlId} className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
          {label} {required && <span className="text-[var(--text-heading)]">*</span>}
        </label>
      )}
      <button
        id={controlId}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        onClick={() => !disabled && setOpen((p) => !p)}
        className={`w-full min-h-[44px] sm:min-h-[38px] px-3 py-1.5 bg-[var(--surface)] border rounded-[var(--radius-control)] text-left text-sm sm:text-xs flex items-center justify-between gap-2 cursor-pointer ${
          error ? "border-[var(--danger)]" : "border-[var(--border)]"
        }`}
      >
        <div className="flex flex-wrap gap-1 min-w-0 flex-1">
          {selectedOptions.length === 0 ? (
            <span className="text-[var(--text-muted)]">{placeholder}</span>
          ) : (
            selectedOptions.map((opt) => (
              <span
                key={opt.value}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--light-green)] text-[var(--brand-green-text)] border border-[var(--light-green-border)]"
              >
                <span className="truncate max-w-[140px]">{opt.label}</span>
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Remove ${opt.label}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleValue(opt.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleValue(opt.value);
                    }
                  }}
                  className="hover:text-[var(--ink)] cursor-pointer"
                >
                  <X size={11} />
                </span>
              </span>
            ))
          )}
        </div>
        <ChevronDown size={15} className="shrink-0 text-[var(--text-muted)]" />
      </button>
      {error && <p className="mt-1 text-xs font-medium text-[var(--danger)]">{error}</p>}

      {open && !isMobile && (
        <div className="absolute left-0 right-0 mt-1.5 z-[120] bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] shadow-[var(--shadow-overlay)] overflow-hidden">
          {listUI}
        </div>
      )}

      {open &&
        isMobile &&
        createPortal(
          <div
            className="fixed inset-0 z-[10050] flex items-end justify-center bg-[var(--ink)]/60"
            onClick={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[85dvh] bg-[var(--surface)] rounded-t-2xl border-t border-[var(--border)] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--canvas)]">
                <span className="text-sm font-semibold text-[var(--text-heading)]">
                  {label || placeholder}
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="w-9 h-9 rounded-[var(--radius-control)] border border-[var(--border)] flex items-center justify-center"
                >
                  <X size={16} />
                </button>
              </div>
              {listUI}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
