import { useState, useRef, useEffect, useMemo, useId } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search, Check, X, Plus, Loader2 } from "lucide-react";

/**
 * Shared SearchableSelect
 * - Desktop (>=640px): Accessible popover listbox with keyboard navigation (ArrowUp/Down, Enter, Escape, Tab)
 * - Mobile (<640px): Responsive bottom-sheet / full-width searchable picker with >=44px touch targets
 * - Supports native <form> integration via hidden input (name, required)
 */
export default function SearchableSelect({
  options = [],
  value = "",
  onChange,
  name,
  id,
  label,
  placeholder = "Select an option...",
  searchPlaceholder = "Search...",
  emptyMessage = "No matching options found.",
  required = false,
  disabled = false,
  clearable = false,
  allowCreate = false,
  createLabel = "Add",
  onCreateOption,
  error = "",
  helperText = "",
  className = "",
  buttonClassName = "",
  renderOption,
  renderValue,
}) {
  const autoId = useId();
  const controlId = id || `searchable-select-${autoId}`;
  const listboxId = `${controlId}-listbox`;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const searchInputRef = useRef(null);
  const hiddenInputRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobileViewport(mql.matches);
    update();
    if (mql.addEventListener) {
      mql.addEventListener("change", update);
      return () => mql.removeEventListener("change", update);
    }
    mql.addListener(update);
    return () => mql.removeListener(update);
  }, []);

  const normalizedOptions = useMemo(
    () =>
      (options || []).map((opt) =>
        typeof opt === "string" || typeof opt === "number"
          ? { value: String(opt), label: String(opt), raw: opt }
          : {
              value: opt.value !== undefined && opt.value !== null ? String(opt.value) : "",
              label: opt.label ?? String(opt.value ?? ""),
              subtitle: opt.subtitle,
              badge: opt.badge,
              keywords: opt.keywords || "",
              disabled: Boolean(opt.disabled),
              raw: opt,
            }
      ),
    [options]
  );

  const selectedOption = useMemo(
    () => normalizedOptions.find((opt) => opt.value === String(value ?? "")),
    [normalizedOptions, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalizedOptions;
    return normalizedOptions.filter((opt) => {
      const haystack = `${opt.label} ${opt.subtitle || ""} ${opt.badge || ""} ${opt.keywords || ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [normalizedOptions, query]);

  const exactMatchExists = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return false;
    return normalizedOptions.some((opt) => opt.label.trim().toLowerCase() === q);
  }, [normalizedOptions, query]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setCreateError("");
      return;
    }

    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 20);

    const handleOutside = (e) => {
      if (isMobileViewport) return;
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const handleEsc = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open, isMobileViewport]);

  // Lock body scroll on mobile bottom sheet
  useEffect(() => {
    if (!open || !isMobileViewport) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, isMobileViewport]);

  const selectOption = (opt) => {
    if (opt?.disabled) return;
    const nextValue = opt ? opt.value : "";
    onChange?.(nextValue, opt?.raw || null);
    if (hiddenInputRef.current) {
      hiddenInputRef.current.setCustomValidity("");
    }
    setOpen(false);
    setQuery("");
    setTimeout(() => triggerRef.current?.focus(), 0);
  };

  const handleCreate = async () => {
    const trimmed = query.trim();
    if (!trimmed || !onCreateOption || creating) return;
    setCreating(true);
    setCreateError("");
    try {
      const created = await onCreateOption(trimmed);
      if (created && created.value !== undefined) {
        onChange?.(String(created.value), created.raw || created);
      }
      setOpen(false);
      setQuery("");
      setTimeout(() => triggerRef.current?.focus(), 0);
    } catch (err) {
      setCreateError(err?.response?.data?.message || err?.message || "Failed to create option.");
    } finally {
      setCreating(false);
    }
  };

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        if (!disabled) setOpen(true);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredOptions[highlightedIndex];
      if (target && !target.disabled) {
        selectOption(target);
      } else if (allowCreate && onCreateOption && query.trim() && !exactMatchExists) {
        handleCreate();
      }
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const showCreateAction =
    allowCreate && onCreateOption && query.trim().length > 0 && !exactMatchExists;

  const listPanel = (
    <div className="flex flex-col max-h-full">
      {/* Search bar */}
      <div className="p-2.5 border-b border-[var(--border)] bg-[var(--canvas)] shrink-0">
        <div className="relative flex items-center">
          <Search size={15} className="absolute left-3 text-[var(--text-muted)] pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (createError) setCreateError("");
            }}
            onKeyDown={handleKeyDown}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full min-h-[40px] sm:min-h-[36px] pl-9 pr-8 py-1.5 text-sm sm:text-xs bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-heading)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--ink)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-2 p-1 text-[var(--text-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>
        {createError && (
          <p className="mt-1.5 text-xs font-medium text-[var(--danger)]">{createError}</p>
        )}
      </div>

      {/* Options list */}
      <ul
        id={listboxId}
        role="listbox"
        aria-label={label || placeholder}
        className="overflow-y-auto overscroll-contain p-1.5 space-y-0.5 max-h-[55vh] sm:max-h-60"
      >
        {clearable && selectedOption && (
          <li>
            <button
              type="button"
              onClick={() => selectOption(null)}
              className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-2 rounded-[var(--radius-control)] text-left text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--canvas)] flex items-center justify-between cursor-pointer"
            >
              <span>Clear selection</span>
              <X size={14} />
            </button>
          </li>
        )}

        {filteredOptions.map((opt, idx) => {
          const isSelected = opt.value === String(value ?? "");
          const isHighlighted = idx === highlightedIndex;
          return (
            <li key={opt.value || idx} role="option" aria-selected={isSelected}>
              <button
                type="button"
                disabled={opt.disabled}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => selectOption(opt)}
                className={`w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-[var(--radius-control)] text-left text-sm sm:text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                  opt.disabled
                    ? "opacity-50 cursor-not-allowed text-[var(--text-muted)]"
                    : isSelected
                      ? "bg-[var(--light-green)] text-[var(--brand-green-text)] font-semibold border border-[var(--light-green-border)]"
                      : isHighlighted
                        ? "bg-[var(--canvas)] text-[var(--ink)] font-medium"
                        : "text-[var(--text-heading)] hover:bg-[var(--canvas)]"
                }`}
              >
                {renderOption ? (
                  renderOption(opt, { isSelected, isHighlighted })
                ) : (
                  <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate">{opt.label}</div>
                      {opt.subtitle && (
                        <div className="text-[11px] text-[var(--text-muted)] truncate">
                          {opt.subtitle}
                        </div>
                      )}
                    </div>
                    {opt.badge && (
                      <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--paper)] border border-[var(--border)] text-[var(--text-secondary)]">
                        {opt.badge}
                      </span>
                    )}
                  </div>
                )}
                {isSelected && <Check size={15} className="shrink-0 text-[var(--brand-green-text)]" />}
              </button>
            </li>
          );
        })}

        {filteredOptions.length === 0 && !showCreateAction && (
          <li className="px-3 py-6 text-center text-xs text-[var(--text-muted)]">
            {emptyMessage}
          </li>
        )}

        {showCreateAction && (
          <li className="pt-1 border-t border-[var(--border)] mt-1">
            <button
              type="button"
              onClick={handleCreate}
              disabled={creating}
              className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-[var(--radius-control)] bg-[var(--light-green)] hover:bg-[var(--light-green-hover)] text-[var(--brand-green-text)] border border-[var(--light-green-border)] text-sm sm:text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
            >
              {creating ? <Loader2 size={15} className="animate-spin shrink-0" /> : <Plus size={15} className="shrink-0" />}
              <span className="truncate">
                {createLabel} &ldquo;{query.trim()}&rdquo;
              </span>
            </button>
          </li>
        )}
      </ul>
    </div>
  );

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {label && (
        <label
          htmlFor={controlId}
          className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
        >
          {label} {required && <span className="text-[var(--text-heading)]">*</span>}
        </label>
      )}

      {/* Hidden input preserves native form serialization and required validation */}
      {name && (
        <input
          ref={hiddenInputRef}
          type="text"
          name={name}
          value={value ?? ""}
          required={required}
          tabIndex={-1}
          aria-hidden="true"
          onChange={() => {}}
          onInvalid={(e) => {
            e.preventDefault();
            triggerRef.current?.focus();
          }}
          className="sr-only pointer-events-none"
        />
      )}

      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-invalid={Boolean(error)}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[var(--surface)] border rounded-[var(--radius-control)] text-left text-sm sm:text-xs font-medium flex items-center justify-between gap-2 transition outline-none focus:ring-2 focus:ring-[var(--ink)]/15 focus:border-[var(--ink)] ${
          error ? "border-[var(--danger)]" : "border-[var(--border)]"
        } ${
          disabled
            ? "opacity-60 cursor-not-allowed bg-[var(--canvas)]"
            : "cursor-pointer hover:border-[var(--border-strong)]"
        } ${buttonClassName}`}
      >
        <span className={`truncate ${selectedOption ? "text-[var(--text-heading)]" : "text-[var(--text-muted)]"}`}>
          {selectedOption
            ? renderValue
              ? renderValue(selectedOption)
              : selectedOption.label
            : placeholder}
        </span>
        <ChevronDown
          size={15}
          className={`shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {error && <p className="mt-1 text-xs font-medium text-[var(--danger)]">{error}</p>}
      {!error && helperText && (
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">{helperText}</p>
      )}

      {/* Desktop popover */}
      {open && !isMobileViewport && (
        <div
          className="absolute left-0 right-0 mt-1.5 z-[120] bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] shadow-[var(--shadow-overlay)] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {listPanel}
        </div>
      )}

      {/* Mobile bottom-sheet searchable picker */}
      {open &&
        isMobileViewport &&
        createPortal(
          <div
            className="fixed inset-0 z-[10050] flex items-end justify-center bg-[var(--ink)]/60 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={label || placeholder}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[85dvh] bg-[var(--surface)] rounded-t-2xl border-t border-[var(--border)] shadow-[var(--shadow-overlay)] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--canvas)] shrink-0">
                <span className="text-sm font-semibold text-[var(--text-heading)] truncate">
                  {label || placeholder}
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close picker"
                  className="w-9 h-9 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-heading)] flex items-center justify-center cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              {listPanel}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
