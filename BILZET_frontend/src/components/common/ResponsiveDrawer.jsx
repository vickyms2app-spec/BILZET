import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/**
 * ResponsiveDrawer
 * - Desktop: Slide-over panel from left or right
 * - Mobile (<640px): Bottom sheet (when side === 'bottom') or full-width slide-over
 */
export default function ResponsiveDrawer({
  isOpen,
  onClose,
  title,
  subtitle,
  side = "right", // "right" | "left" | "bottom"
  widthClass = "sm:max-w-md",
  children,
  footer,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isBottom = side === "bottom";
  const containerAlign = isBottom
    ? "items-end justify-center"
    : side === "left"
      ? "items-stretch justify-start"
      : "items-stretch justify-end";

  const panelSize = isBottom
    ? "w-full max-h-[90dvh] rounded-t-2xl border-t"
    : `w-full ${widthClass} h-full max-h-[100dvh] ${side === "left" ? "border-r" : "border-l"}`;

  return createPortal(
    <div
      className={`fixed inset-0 z-[9998] flex ${containerAlign} bg-[var(--ink)]/60 backdrop-blur-[2px] animate-in fade-in duration-150`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : "Drawer"}
        onClick={(e) => e.stopPropagation()}
        className={`bg-[var(--surface)] border-[var(--border)] shadow-[var(--shadow-overlay)] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)] ${panelSize}`}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[var(--border)] bg-[var(--canvas)] shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-semibold text-[var(--text-heading)] truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-10 h-10 sm:w-8 sm:h-8 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--ink)] flex items-center justify-center shrink-0 ml-2 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 text-sm text-[var(--text-heading)]">
          {children}
        </div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 px-4 sm:px-5 py-3.5 border-t border-[var(--border)] bg-[var(--canvas)] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
