import { forwardRef, useState, useRef, useEffect } from "react";
import {
  Loader2,
  Plus,
  Check,
  X,
  Trash2,
  Edit2,
  Clock,
  Info,
  Calendar,
  Save,
  Download,
  Printer,
  ChevronDown,
  Filter,
  FileSpreadsheet,
  FileText,
  Search,
  Building,
  User,
  Upload,
} from "lucide-react";

/**
 * GLOBAL ICON-CIRCLE BUTTON UI SYSTEM (ERP / SaaS Grade)
 *
 * Visual Hierarchy:
 * [ Colored Circular Icon Container ] + [ Black/Dark Charcoal Text Label ]
 *
 * Specifications:
 * - Border radius: 18–24px (Soft-rounded shape)
 * - Height: 42–50px (md), 34–38px (sm), 26–30px (xs), 50–54px (lg)
 * - Background: Light/clean white background (#FFFFFF)
 * - Border: Soft border (#F7F8F7 / slate-200)
 * - Shadow: Very subtle elevation (0 1px 2px rgba(15,23,42,0.04))
 * - Text color: Strictly Primary #111111 / Secondary #111111 (Dark charcoal / black)
 *   * Never white text on normal buttons
 *   * Never colored text matching the icon color
 * - Circular icon: 32–38px diameter with soft tinted fill & outline
 *   * Primary (Blue): Add, Save, Create, Generate, View, Submit
 *   * Success (Green): Present, Approve, Complete, Confirm, Paid, Verify
 *   * Danger (Red): Delete, Remove, Reject, Absent
 *   * Warning (Orange): Late, Pending, Half Day, Warning
 *   * Info (Cyan/Sky): Leave, Details, Information
 *   * Neutral/Secondary (Gray/Slate): Edit, Cancel, Settings, More, Back
 */

// Color palettes for the icon circle
export const CIRCLE_VARIANTS = {
  primary: {
    circle:
      "bg-[var(--paper)] text-[var(--brand-green)] border border-[var(--light-green-border)] group-hover:bg-[var(--light-green)] border border-[var(--light-green-border)] group-hover:text-[var(--on-ink)]",
    activeCircle: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--on-ink)] border-[var(--brand-green)]",
    border: "border-[var(--light-green-border)] hover:border-[var(--brand-green)]",
    bg: "bg-[var(--light-green)] text-[var(--brand-green-text)] hover:bg-[var(--light-green-hover)]",
  },
  success: {
    circle:
      "bg-[var(--light-green)] text-[var(--brand-green)] border border-[var(--border)] group-hover:bg-[var(--light-green)] border border-[var(--light-green-border)] group-hover:text-[var(--on-ink)]",
    activeCircle: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--on-ink)] border-[var(--brand-green)]",
    border: "border-[var(--border)] hover:border-[var(--brand-green)]",
    bg: "bg-[var(--paper)] text-[var(--text-heading)] hover:bg-[var(--light-green)]",
  },
  danger: {
    circle:
      "bg-[var(--danger-bg)] text-[var(--danger)] border border-[var(--danger-border)] group-hover:bg-[var(--danger)] group-hover:text-[var(--on-ink)]",
    activeCircle: "bg-[var(--danger)] text-[var(--on-ink)] border-[var(--danger)]",
    border: "border-[var(--danger-border)] hover:border-[var(--danger)]",
    bg: "bg-[var(--paper)] text-[var(--danger)] hover:bg-[var(--danger-bg)]",
  },
  warning: {
    circle:
      "bg-[var(--canvas)] text-[var(--ink)] border border-[var(--border-strong)] group-hover:bg-[var(--light-green)] border border-[var(--light-green-border)] group-hover:text-[var(--on-ink)]",
    activeCircle: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--on-ink)] border-[var(--ink)]",
    border: "border-[var(--border)] hover:border-[var(--ink)]",
    bg: "bg-[var(--paper)] text-[var(--text-heading)] hover:bg-[var(--canvas)]",
  },
  info: {
    circle:
      "bg-[var(--canvas)] text-[var(--text-heading)] border border-[var(--border)] group-hover:bg-[var(--light-green)] border border-[var(--light-green-border)] group-hover:text-[var(--on-ink)]",
    activeCircle: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--on-ink)] border-[var(--ink)]",
    border: "border-[var(--border)] hover:border-[var(--border-strong)]",
    bg: "bg-[var(--paper)] text-[var(--text-heading)] hover:bg-[var(--canvas)]",
  },
  neutral: {
    circle:
      "bg-[var(--canvas)] text-[var(--text-heading)] border border-[var(--border)] group-hover:bg-[var(--light-green)] border border-[var(--light-green-border)] group-hover:text-[var(--on-ink)]",
    activeCircle: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--on-ink)] border-[var(--ink)]",
    border: "border-[var(--border)] hover:border-[var(--border-strong)]",
    bg: "bg-[var(--surface)] text-[var(--text-heading)] hover:bg-[var(--canvas)]",
  },
  secondary: {
    circle:
      "bg-[var(--canvas)] text-[var(--text-secondary)] border border-[var(--border)] group-hover:bg-[var(--light-green)] border border-[var(--light-green-border)] group-hover:text-[var(--surface)]",
    activeCircle: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--surface)] bg-[var(--ink)]",
    border: "border-[var(--border)] hover:border-[var(--border-strong)]",
    bg: "bg-[var(--surface)] text-[var(--text-heading)] hover:bg-[var(--canvas)]",
  },
  outline: {
    circle:
      "bg-[var(--canvas)] text-[var(--text-heading)] border border-[var(--border)] group-hover:bg-[var(--light-green)] border border-[var(--light-green-border)] group-hover:text-[var(--surface)]",
    activeCircle: "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--surface)] bg-[var(--ink)]",
    border: "border-[var(--border)] hover:border-[var(--border-strong)]",
    bg: "bg-[var(--surface)] text-[var(--text-heading)] hover:bg-[var(--canvas)]",
  },
};

/**
 * Main Icon-Circle Button Component
 */
const Button = forwardRef(function Button(
  {
    children,
    variant = "primary",
    size = "md",
    icon: Icon,
    loading = false,
    disabled = false,
    className = "",
    type = "button",
    title,
    description,
    dropdown = false,
    active = false,
    ...props
  },
  ref
) {
  // Normalize alias variants
  const normVariant = CIRCLE_VARIANTS[variant] ? variant : "primary";
  const styles = CIRCLE_VARIANTS[normVariant];

  // Size hierarchy
  const sizeClasses = {
    xs: {
      btn: "h-[28px] min-h-[28px] px-2.5 rounded-[var(--radius-control)] text-xs gap-1.5",
      circle: "w-[18px] h-[18px] text-[10px]",
      iconSize: 11,
    },
    sm: {
      btn: "h-[34px] min-h-[34px] px-3 rounded-[var(--radius-control)] text-xs gap-2",
      circle: "w-[22px] h-[22px] text-xs",
      iconSize: 13,
    },
    md: {
      btn: "h-[38px] min-h-[38px] px-3.5 rounded-[var(--radius-control)] text-sm gap-2",
      circle: "w-[24px] h-[24px] text-sm",
      iconSize: 14,
    },
    lg: {
      btn: "h-[44px] min-h-[44px] px-4 rounded-[var(--radius-control)] text-sm gap-2.5",
      circle: "w-[28px] h-[28px] text-base",
      iconSize: 16,
    },
  };

  const currentSize = sizeClasses[size] || sizeClasses.md;

  // Icon auto-fallback if none passed based on variant intent
  const FallbackIcon =
    normVariant === "success"
      ? Check
      : normVariant === "danger"
      ? X
      : normVariant === "warning"
      ? Clock
      : normVariant === "info"
      ? Info
      : normVariant === "primary"
      ? Plus
      : null;

  const RenderIcon = Icon || FallbackIcon;

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      title={title}
      className={`group relative inline-flex items-center justify-center font-semibold select-none cursor-pointer transition-all duration-150 border ${
        styles.border
      } ${styles.bg} ${
        currentSize.btn
      } hover: active:translate-y-[0.5px] disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]/30 ${className}`}
      {...props}
    >
      {/* â”€â”€ Circular Colored Icon Container â”€â”€ */}
      <span
        className={`shrink-0 rounded-full flex items-center justify-center transition-all duration-150 ${
          currentSize.circle
        } ${active ? styles.activeCircle : styles.circle}`}
      >
        {loading ? (
          <Loader2 size={currentSize.iconSize} className="animate-spin" />
        ) : RenderIcon ? (
          <RenderIcon
            size={currentSize.iconSize}
            className="transition-transform duration-150 group-hover:scale-110"
          />
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
        )}
      </span>

      {/* â”€â”€ Dark Charcoal Button Text Label â”€â”€ */}
      {children && (
        <span className="flex flex-col text-left leading-tight truncate">
          <span className="text-[#171717] font-semibold tracking-[-0.01em] group-hover:text-[var(--text-heading)]">
            {children}
          </span>
          {description && (
            <span className="text-[10px] text-[#D1E7DC] font-normal leading-none mt-0.5">
              {description}
            </span>
          )}
        </span>
      )}

      {/* â”€â”€ Dropdown Caret â”€â”€ */}
      {dropdown && (
        <ChevronDown
          size={13}
          className="text-[#D1E7DC] group-hover:text-[#171717] shrink-0 ml-0.5"
        />
      )}
    </button>
  );
});

export default Button;

// Specialized Named Exports
export const IconCircleButton = Button;

export function PrimaryIconButton(props) {
  return <Button variant="primary" {...props} />;
}

export function SuccessIconButton(props) {
  return <Button variant="success" {...props} />;
}

export function DangerIconButton(props) {
  return <Button variant="danger" {...props} />;
}

export function WarningIconButton(props) {
  return <Button variant="warning" {...props} />;
}

export function InfoIconButton(props) {
  return <Button variant="info" {...props} />;
}

export function NeutralIconButton(props) {
  return <Button variant="neutral" {...props} />;
}

/**
 * Compact circular icon button for table rows & toolbars
 * (30–34px circle diameter, icon-only with tooltip)
 */
export function CompactIconButton({
  icon: Icon,
  variant = "neutral",
  size = "md",
  title,
  loading = false,
  className = "",
  active = false,
  ...props
}) {
  const normVariant = CIRCLE_VARIANTS[variant] ? variant : "neutral";
  const styles = CIRCLE_VARIANTS[normVariant];

  const sizeCls =
    size === "xs"
      ? "w-[24px] h-[24px] text-[10px]"
      : size === "sm"
      ? "w-[28px] h-[28px] text-[12px]"
      : size === "lg"
      ? "w-[38px] h-[38px] text-[16px]"
      : "w-[32px] h-[32px] text-[14px]";

  const iconSize =
    size === "xs" ? 11 : size === "sm" ? 13 : size === "lg" ? 17 : 14;

  return (
    <button
      type="button"
      title={title}
      className={`group shrink-0 rounded-full flex items-center justify-center cursor-pointer transition-all duration-150 border ${
        styles.circle
      } ${sizeCls} ${
        active ? styles.activeCircle : ""
      } hover: active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 size={iconSize} className="animate-spin" />
      ) : Icon ? (
        <Icon
          size={iconSize}
          className="transition-transform duration-150 group-hover:scale-110"
        />
      ) : null}
    </button>
  );
}

/**
 * Dashboard Action Card Component (Large Version)
 * [ Circular Icon ] Title
 * Secondary description underneath
 * Both title and description dark/neutral
 */
export function IconCircleAction({
  icon: Icon,
  variant = "primary",
  title,
  description,
  onClick,
  className = "",
  badge,
  ...props
}) {
  const normVariant = CIRCLE_VARIANTS[variant] ? variant : "primary";
  const styles = CIRCLE_VARIANTS[normVariant];

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.();
        }
      }}
      className={`group relative rounded-[var(--radius-panel)] p-4 bg-[var(--surface)] border border-[var(--border)] hover: hover:border-[#171717] transition-all duration-150 cursor-pointer select-none text-left flex items-start gap-3.5 ${className}`}
      {...props}
    >
      {/* â”€â”€ Large Circular Colored Icon Container â”€â”€ */}
      <div
        className={`w-11 h-11 rounded-[var(--radius-control)] shrink-0 flex items-center justify-center transition-all duration-150 ${styles.circle}`}
      >
        {Icon ? (
          <Icon
            size={20}
            className="transition-transform duration-150 group-hover:scale-110"
          />
        ) : (
          <Plus size={20} />
        )}
      </div>

      {/* â”€â”€ Title & Description (Dark / Neutral) â”€â”€ */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-[#171717] tracking-tight group-hover:text-[var(--text-heading)]">
            {title}
          </h4>
          {badge && (
            <span className="text-[10px] font-bold text-[#171717]">
              {badge}
            </span>
          )}
        </div>
        {description && (
          <p className="text-xs text-[#D1E7DC] font-normal mt-0.5 leading-snug">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Dropdown Button Component
 * [ Circular Icon ] Action Name â–¾
 * Contains dropdown menu items with circular icons
 */
export function IconCircleDropdown({
  icon: Icon,
  variant = "primary",
  size = "md",
  label,
  items = [],
  className = "",
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  return (
    <div ref={dropdownRef} className="relative inline-block text-left">
      <Button
        variant={variant}
        size={size}
        icon={Icon}
        dropdown={true}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        className={className}
      >
        {label}
      </Button>

      {open && items.length > 0 && (
        <div className="absolute right-0 mt-2 w-56 rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--border)] z-50 p-2 animate-in fade-in zoom-in-95 duration-100">
          {items.map((item, idx) => {
            const ItemIcon = item.icon || User;
            const itemVariant = item.variant || "neutral";
            const itemStyles =
              CIRCLE_VARIANTS[itemVariant] || CIRCLE_VARIANTS.neutral;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-left text-xs font-semibold text-[#171717] hover:bg-white transition cursor-pointer"
              >
                <span
                  className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center ${itemStyles.circle}`}
                >
                  <ItemIcon size={12} />
                </span>
                <span className="flex-1 truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
