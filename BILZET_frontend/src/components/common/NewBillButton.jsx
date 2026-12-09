import React from "react";
import { useNavigate } from "react-router-dom";
import { FilePlus } from "lucide-react";
import LiquidButton from "../ui/LiquidButton";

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
    <LiquidButton
      type="button"
      variant="primary"
      size="default"
      onClick={handleClick}
      aria-label={label}
      className={`${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      <FilePlus
        size={16}
        strokeWidth={2.2}
        className="shrink-0"
      />

      <span className={fullWidth ? "truncate" : "hidden sm:inline truncate"}>{label}</span>

      {showShortcut && (
        <span className="hidden md:inline ml-1 px-1.5 py-0.5 rounded bg-black/10 text-[11px] font-mono font-semibold tracking-wider">
          {shortcutText}
        </span>
      )}
    </LiquidButton>
  );
}

