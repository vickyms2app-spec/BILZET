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
 * - Border radius: 18â€“24px (Soft-rounded shape)
 * - Height: 42â€“50px (md), 34â€“38px (sm), 26â€“30px (xs), 50â€“54px (lg)
 * - Background: Light/clean white background (#ffffff)
 * - Border: Soft border (#e2e8f0 / slate-200)
 * - Shadow: Very subtle elevation (0 1px 2px rgba(15,23,42,0.04))
 * - Text color: Strictly Primary #111827 / Secondary #374151 (Dark charcoal / black)
 *   * Never white text on normal buttons
 *   * Never colored text matching the icon color
 * - Circular icon: 32â€“38px diameter with soft tinted fill & outline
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
      "bg-[var(--green-700)] text-[var(--white)] border border-[var(--green-700)] group-hover:bg-[var(--green-800)]",
    activeCircle: "bg-[var(--green-800)] text-[var(--white)] border-[var(--green-800)]",
    border: "border-[var(--green-700)] hover:border-[var(--green-800)]",
    bg: "bg-[var(--green-700)] text-[var(--white)] hover:bg-[var(--green-800)]",
  },
  success: {
    circle:
      "bg-[var(--green-100)] text-[var(--green-800)] border border-[var(--green-600)]/30 group-hover:bg-[var(--green-700)] group-hover:text-[var(--white)]",
    activeCircle: "bg-[var(--green-700)] text-[var(--white)] border-[var(--green-700)]",
    border: "border-[var(--border)] hover:border-[var(--green-600)]",
    bg: "bg-[var(--white)] text-[var(--black)] hover:bg-[var(--green-50)]",
  },
  danger: {
    circle:
      "bg-[var(--red-50)] text-[var(--red-600)] border border-[var(--red-200)] group-hover:bg-[var(--red-600)] group-hover:text-[var(--white)]",
    activeCircle: "bg-[var(--red-600)] text-[var(--white)] border-[var(--red-600)]",
    border: "border-[var(--border)] hover:border-[var(--red-600)]",
    bg: "bg-[var(--white)] text-[var(--black)] hover:bg-[var(--red-50)]",
  },
  warning: {
    circle:
      "bg-[var(--amber-50)] text-[var(--amber-700)] border border-[var(--amber-200)] group-hover:bg-[var(--amber-700)] group-hover:text-[var(--white)]",
    activeCircle: "bg-[var(--amber-700)] text-[var(--white)] border-[var(--amber-700)]",
    border: "border-[var(--border)] hover:border-[var(--amber-700)]",
    bg: "bg-[var(--white)] text-[var(--black)] hover:bg-[var(--amber-50)]",
  },
  info: {
    circle:
      "bg-[var(--surface-soft)] text-[var(--black)] border border-[var(--border)] group-hover:bg-[var(--black)] group-hover:text-[var(--white)]",
    activeCircle: "bg-[var(--black)] text-[var(--white)] border-[var(--black)]",
    border: "border-[var(--border)] hover:border-[var(--border-strong)]",
    bg: "bg-[var(--white)] text-[var(--black)] hover:bg-[var(--surface-soft)]",
  },
  neutral: {
    circle:
      "bg-[var(--surface-soft)] text-[var(--black)] border border-[var(--border)] group-hover:bg-[var(--black)] group-hover:text-[var(--white)]",
    activeCircle: "bg-[var(--black)] text-[var(--white)] border-[var(--black)]",
    border: "border-[var(--border)] hover:border-[var(--border-strong)]",
    bg: "bg-[var(--white)] text-[var(--black)] hover:bg-[var(--surface-soft)]",
  },
  secondary: {
    circle:
      "bg-[var(--surface-soft)] text-[var(--text-secondary)] border border-[var(--border)] group-hover:bg-[var(--black)] group-hover:text-[var(--white)]",
    activeCircle: "bg-[var(--black)] text-[var(--white)] border-[var(--black)]",
    border: "border-[var(--border)] hover:border-[var(--border-strong)]",
    bg: "bg-[var(--white)] text-[var(--black)] hover:bg-[var(--surface-soft)]",
  },
  outline: {
    circle:
      "bg-[var(--surface-soft)] text-[var(--black)] border border-[var(--border)] group-hover:bg-[var(--green-700)] group-hover:text-[var(--white)]",
    activeCircle: "bg-[var(--green-700)] text-[var(--white)] border-[var(--green-700)]",
    border: "border-[var(--border)] hover:border-[var(--border-strong)]",
    bg: "bg-[var(--white)] text-[var(--black)] hover:bg-[var(--surface-soft)]",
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
      } shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_2px_6px_rgba(15,23,42,0.08)] active:translate-y-[0.5px] disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111318]/30 ${className}`}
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
          <span className="text-[#111318] font-semibold tracking-[-0.01em] group-hover:text-black">
            {children}
          </span>
          {description && (
            <span className="text-[10px] text-[#7C7F8A] font-normal leading-none mt-0.5">
              {description}
            </span>
          )}
        </span>
      )}

      {/* â”€â”€ Dropdown Caret â”€â”€ */}
      {dropdown && (
        <ChevronDown
          size={13}
          className="text-[#7C7F8A] group-hover:text-[#111318] shrink-0 ml-0.5"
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
 * (30â€“34px circle diameter, icon-only with tooltip)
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
      } shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-[0_2px_5px_rgba(0,0,0,0.08)] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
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
      className={`group relative rounded-[24px] p-4 bg-[var(--white)] border border-[var(--border)] shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] hover:border-[#111318] transition-all duration-150 cursor-pointer select-none text-left flex items-start gap-3.5 ${className}`}
      {...props}
    >
      {/* â”€â”€ Large Circular Colored Icon Container â”€â”€ */}
      <div
        className={`w-11 h-11 rounded-full shrink-0 flex items-center justify-center transition-all duration-150 ${styles.circle}`}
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
          <h4 className="text-sm font-bold text-[#111318] tracking-tight group-hover:text-black">
            {title}
          </h4>
          {badge && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--border)] text-[#111318]">
              {badge}
            </span>
          )}
        </div>
        {description && (
          <p className="text-xs text-[#7C7F8A] font-normal mt-0.5 leading-snug">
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
        <div className="absolute right-0 mt-2 w-56 rounded-[24px] bg-[var(--white)] shadow-[0_8px_30px_rgba(0,0,0,0.08)] border border-[var(--border)] z-50 p-2 animate-in fade-in zoom-in-95 duration-100">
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
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-[#111318] hover:bg-white transition cursor-pointer"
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
