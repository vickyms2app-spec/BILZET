import React from "react";
import { useNavigate } from "react-router-dom";
import { FilePlus } from "lucide-react";

/**
 * Reusable New Bill button with signature BILZET soft sky-blue gradient,
 * professional invoice-plus icon, elevation animations, and keyboard focus styling.
 */
export default function NewBillButton({
  to = "/billing",
  onClick,
  label = "New Bill",
  size = "md",
  showShortcut = false,
  shortcutText = "F2",
  className = "",
  fullWidth = false,
  ...props
}) {
  const navigate = useNavigate();

  const handleClick = (e) => {
    if (onClick) {
      onClick(e);
      if (e.defaultPrevented) return;
    }
    if (to) {
      navigate(to);
    }
  };

  const sizeClasses = {
    sm: "p-2 sm:px-3 sm:py-1.5 text-xs gap-1.5 rounded-[var(--radius-control)] min-h-[36px] min-w-[36px]",
    md: "px-3.5 py-2 text-xs sm:text-sm font-semibold gap-2 rounded-[var(--radius-control)] min-h-[38px]",
    lg: "px-4 py-2 sm:px-5 sm:py-2.5 text-sm font-semibold gap-2 rounded-[var(--radius-control)] min-h-[44px]",
  };

  const iconSizes = {
    sm: 15,
    md: 16,
    lg: 18,
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      className={`group relative inline-flex items-center justify-center font-semibold tracking-tight text-white bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] transition-colors duration-150 cursor-pointer select-none border border-[var(--brand-green)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-green)] disabled:opacity-50 disabled:cursor-not-allowed ${
        sizeClasses[size] || sizeClasses.md
      } ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      <FilePlus
        size={iconSizes[size] || 16}
        strokeWidth={2.2}
        className="shrink-0 text-white"
      />

      <span className={fullWidth ? "truncate" : "hidden sm:inline truncate"}>{label}</span>

      {showShortcut && (
        <span className="hidden md:inline ml-1 px-1.5 py-0.5 rounded bg-black/20 text-[11px] font-mono font-semibold tracking-wider text-white">
          {shortcutText}
        </span>
      )}
    </button>
  );
}

