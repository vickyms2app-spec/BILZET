import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/**
 * Universal Portal-based Modal Component
 * Renders directly at document.body with z-[9999] to guarantee:
 * 1. 100% viewport coverage (no parent container or transform trapping)
 * 2. Perfect centering on all screen sizes & laptop DPI scalings
 * 3. Pinned header with close button & subtitle
 * 4. Scrollable form body that never overflows the viewport
 * 5. Pinned action footer that is always visible
 * 6. Escape key and backdrop click dismissal
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon,
  iconColor = "text-[var(--text-heading)] bg-[var(--slate-50)] bg-[var(--ink)]/30",
  children,
  footer,
  maxWidth = "max-w-lg", // max-w-md | max-w-lg | max-w-xl | max-w-2xl | max-w-3xl
}) {
  // Lock body scroll and listen for Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-[var(--ink)]/60 backdrop-blur-[2px] animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : "Dialog"}
        className={`relative w-full ${maxWidth} bg-[var(--surface)] rounded-t-2xl sm:rounded-[var(--radius-panel)] shadow-[var(--shadow-overlay)] border border-[var(--border)] flex flex-col max-h-[92dvh] sm:max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-150 pb-[env(safe-area-inset-bottom)]`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)] bg-[var(--canvas)] flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {Icon && (
              <div className={`p-2 rounded-[var(--radius-control)] border flex items-center justify-center shrink-0 ${iconColor}`}>
                <Icon size={18} />
              </div>
            )}
            <div className="min-w-0">
              <h3 className="font-semibold text-[var(--text-heading)] text-sm sm:text-base leading-snug truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--canvas)] text-[var(--text-secondary)] hover:bg-[var(--slate-600)] flex items-center justify-center transition duration-150 shrink-0 ml-2 cursor-pointer"
            aria-label="Close dialog"
          >
            <X size={15} />
          </button>
        </div>

        {/* Scrollable Form / Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 text-sm text-[var(--text-heading)]">
          {children}
        </div>

        {/* Pinned Action Footer */}
        {footer && (
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--border)] bg-[var(--canvas)] flex-shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
