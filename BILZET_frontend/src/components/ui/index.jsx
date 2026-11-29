import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Info,
  Inbox,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

/* ── Button ─────────────────────────────────────────────── */
export const Button = ({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
  children,
  ...p
}) => {
  const sizes = {
    sm: "h-8 px-3 text-xs",
    md: "h-9.5 px-4 text-sm",
    lg: "h-11 px-5 text-sm",
  };

  const variants = {
    primary:
      "bg-[var(--green-700)] text-[var(--white)] border border-[var(--green-700)] hover:bg-[var(--green-800)] hover:border-[var(--green-800)]",
    secondary:
      "bg-[var(--white)] text-[var(--black)] border border-[var(--border)] hover:bg-[var(--surface-soft)] hover:border-[var(--border-strong)]",
    outline:
      "bg-[var(--white)] text-[var(--black)] border border-[var(--border)] hover:bg-[var(--surface-soft)] hover:border-[var(--border-strong)]",
    ghost:
      "bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--surface-soft)] hover:text-[var(--black)]",
    destructive:
      "bg-[var(--red-600)] text-[var(--white)] border border-[var(--red-600)] hover:bg-[var(--red-700)] hover:border-[var(--red-700)]",
    danger:
      "bg-[var(--red-600)] text-[var(--white)] border border-[var(--red-600)] hover:bg-[var(--red-700)] hover:border-[var(--red-700)]",
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-medium transition-colors duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
        sizes[size] || sizes.md
      } ${variants[variant] || variants.secondary} ${className}`}
      {...p}
    >
      {loading && <Loader2 size={15} className="animate-spin shrink-0" />}
      {children}
    </button>
  );
};

/* ── Input ──────────────────────────────────────────────── */
export const Input = ({ label, error, hint, icon: Icon, className = "", ...p }) => (
  <label className="block space-y-1.5">
    {label && (
      <span className="block text-xs font-medium text-[var(--black)]">
        {label}
      </span>
    )}
    <div className="relative">
      {Icon && (
        <Icon
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
        />
      )}
      <input
        className={`input-premium ${Icon ? "pl-9" : ""} ${
          error ? "border-[var(--red-600)] focus:border-[var(--red-600)]" : ""
        } ${className}`}
        {...p}
      />
    </div>
    {error ? (
      <span className="block text-xs font-medium text-[var(--red-600)]">{error}</span>
    ) : hint ? (
      <span className="block text-xs text-[var(--text-muted)]">{hint}</span>
    ) : null}
  </label>
);

/* ── Select ─────────────────────────────────────────────── */
export const Select = ({ label, error, hint, className = "", children, ...p }) => (
  <label className="block space-y-1.5">
    {label && (
      <span className="block text-xs font-medium text-[var(--black)]">
        {label}
      </span>
    )}
    <select
      className={`input-premium ${
        error ? "border-[var(--red-600)] focus:border-[var(--red-600)]" : ""
      } ${className}`}
      {...p}
    >
      {children}
    </select>
    {error ? (
      <span className="block text-xs font-medium text-[var(--red-600)]">{error}</span>
    ) : hint ? (
      <span className="block text-xs text-[var(--text-muted)]">{hint}</span>
    ) : null}
  </label>
);

/* ── Badge ──────────────────────────────────────────────── */
export const Badge = ({ variant = "neutral", className = "", children }) => {
  const styles = {
    success: "bg-[var(--green-100)] text-[var(--green-800)] border-[var(--green-600)]/30",
    warning: "bg-[var(--amber-50)] text-[var(--amber-700)] border-[var(--amber-200)]",
    danger: "bg-[var(--red-50)] text-[var(--red-600)] border-[var(--red-200)]",
    neutral: "bg-[var(--surface-soft)] text-[var(--text-secondary)] border-[var(--border)]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--radius-control)] border text-xs font-medium whitespace-nowrap ${
        styles[variant] || styles.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
};

/* ── Card ───────────────────────────────────────────────── */
export const Card = ({ children, className = "", hover = false }) => (
  <div
    className={`bg-[var(--white)] border border-[var(--border)] rounded-[var(--radius-panel)] ${
      hover ? "hover:border-[var(--border-strong)] transition-colors" : ""
    } ${className}`}
  >
    {children}
  </div>
);

/* ── Alert ──────────────────────────────────────────────── */
export const Alert = ({ variant = "info", title, children, className = "" }) => {
  const config = {
    info: { cls: "alert-info", Icon: Info },
    success: { cls: "alert-success", Icon: CheckCircle2 },
    warning: { cls: "alert-warning", Icon: AlertTriangle },
    danger: { cls: "alert-danger", Icon: AlertCircle },
  };
  const { cls, Icon } = config[variant] || config.info;
  return (
    <div className={`alert-box ${cls} ${className}`} role="status">
      <Icon size={16} className="shrink-0 mt-0.5" />
      <div className="min-w-0">
        {title && <p className="font-semibold text-sm mb-0.5">{title}</p>}
        <div className="text-xs leading-relaxed">{children}</div>
      </div>
    </div>
  );
};

/* ── Skeleton ───────────────────────────────────────────── */
export const Skeleton = ({ className = "h-4 w-full" }) => (
  <div className={`skeleton ${className}`} aria-hidden="true" />
);

/* ── Loading ─────────────────────────────────────────────── */
export const Loading = ({ label = "Loading…" }) => (
  <div className="flex min-h-56 flex-col items-center justify-center gap-3">
    <Loader2 size={28} className="animate-spin text-[var(--green-700)]" />
    <p className="text-sm font-medium text-[var(--text-secondary)]">{label}</p>
  </div>
);

/* ── Empty ───────────────────────────────────────────────── */
export const Empty = ({
  title = "No records found",
  text = "There is nothing to display yet.",
  action,
}) => (
  <div className="empty-state">
    <div className="empty-state-icon">
      <Inbox size={22} />
    </div>
    <h3 className="empty-state-title">{title}</h3>
    <p className="empty-state-desc">{text}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

/* ── ErrorState ─────────────────────────────────────────── */
export const ErrorState = ({ message = "Unable to load data.", retry }) => (
  <div className="empty-state">
    <div className="w-12 h-12 rounded-[var(--radius-panel)] grid place-items-center mb-3 bg-[var(--red-50)] border border-[var(--red-200)] text-[var(--red-600)]">
      <AlertCircle size={22} />
    </div>
    <p className="text-sm font-semibold text-[var(--black)] mb-1">Something went wrong</p>
    <p className="text-sm text-[var(--text-secondary)] max-w-xs">{message}</p>
    {retry && (
      <Button variant="secondary" className="mt-4" onClick={retry}>
        Try Again
      </Button>
    )}
  </div>
);

/* ── Breadcrumbs ────────────────────────────────────────── */
export const Breadcrumbs = ({ items = [] }) => {
  if (!items.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={item.label || idx} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight size={13} className="text-[var(--text-muted)]" />}
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-[var(--black)] transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? "font-medium text-[var(--black)]" : ""}>
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
};

/* ── Pagination ─────────────────────────────────────────── */
export const Pagination = ({ page = 1, totalPages = 1, onPageChange }) => {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 pt-3 text-xs text-[var(--text-secondary)]">
      <span className="tabular-nums">
        Page {page} of {totalPages}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange?.(page - 1)}
        >
          <ChevronLeft size={14} />
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange?.(page + 1)}
        >
          Next
          <ChevronRight size={14} />
        </Button>
      </div>
    </div>
  );
};

/* ── Modal ───────────────────────────────────────────────── */
export const Modal = ({ open, onClose, title, children }) => (
  <AnimatePresence>
    {open && (
      <motion.div
        key="modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 grid place-items-center p-4 bg-[var(--black)]/60 backdrop-blur-[2px]"
        onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        role="dialog"
        aria-modal="true"
      >
        <motion.div
          key="modal-content"
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 6, scale: 0.98 }}
          transition={{ duration: 0.15 }}
          className="max-h-[92vh] w-full max-w-2xl overflow-auto rounded-[var(--radius-panel)] bg-[var(--white)] border border-[var(--border)] shadow-[var(--shadow-overlay)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-soft)] px-6 py-4">
            <h2 className="font-semibold text-[var(--black)] text-base">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-[var(--radius-control)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--white)] hover:text-[var(--black)] transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
          <div className="p-6">{children}</div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);
