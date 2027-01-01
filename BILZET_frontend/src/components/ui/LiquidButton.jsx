"use client";

import { forwardRef } from "react";
import { cva } from "class-variance-authority";
import { cn } from "../../lib/utils";

const UNIFORM_BUTTON_SIZE = "h-[38px] min-h-[38px] px-4 text-xs sm:text-sm gap-2";

export const liquidButtonVariants = cva(
  [
    "inline-flex items-center justify-center",
    "rounded-full font-semibold tracking-tight whitespace-nowrap select-none",
    "cursor-pointer transition-colors duration-150",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-green)]",
    "disabled:pointer-events-none disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        default:
          "bg-[#111111] text-white border border-[#111111] hover:bg-[#1f2937]",
        dark:
          "bg-white text-[#111111] border border-white hover:bg-[#F3F4F6]",
        primary:
          "bg-[var(--brand-green)] text-white border border-[var(--brand-green)] hover:bg-[var(--brand-green-hover)]",
        success:
          "bg-[var(--brand-green)] text-white border border-[var(--brand-green)] hover:bg-[var(--brand-green-hover)]",
        secondary:
          "bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--border-strong)] hover:bg-[var(--canvas)]",
        outline:
          "bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--border-strong)] hover:bg-[var(--canvas)]",
        neutral:
          "bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--border-strong)] hover:bg-[var(--canvas)]",
        warning:
          "bg-[var(--paper)] text-[var(--text-heading)] border border-[var(--border-strong)] hover:bg-[var(--canvas)]",
        info:
          "bg-[var(--paper)] text-[var(--text-heading)] border border-[var(--border-strong)] hover:bg-[var(--canvas)]",
        destructive:
          "bg-[#ef4444] text-white border border-[#ef4444] hover:bg-[#dc2626]",
        danger:
          "bg-[#ef4444] text-white border border-[#ef4444] hover:bg-[#dc2626]",
        accent:
          "bg-[#615fff] text-white border border-[#615fff] hover:opacity-90",
      },
      size: {
        xs: UNIFORM_BUTTON_SIZE,
        sm: UNIFORM_BUTTON_SIZE,
        md: UNIFORM_BUTTON_SIZE,
        default: UNIFORM_BUTTON_SIZE,
        lg: UNIFORM_BUTTON_SIZE,
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
);

export const DEFAULT_NOISE_FREQUENCY = {
  baseX: 0.035,
  baseY: 0.08,
};

const isValidFrequency = (value) => Number.isFinite(value) && value >= 0;

export function parseNoiseFrequency(value) {
  if (value == null) {
    return { baseX: DEFAULT_NOISE_FREQUENCY.baseX, baseY: DEFAULT_NOISE_FREQUENCY.baseY };
  }

  const tokens = String(value).trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return { baseX: DEFAULT_NOISE_FREQUENCY.baseX, baseY: DEFAULT_NOISE_FREQUENCY.baseY };
  }

  const parsed = tokens.map(Number);
  const x = parsed[0];
  const y = parsed[1];

  if (tokens.length === 1) {
    if (!isValidFrequency(x)) {
      return { baseX: DEFAULT_NOISE_FREQUENCY.baseX, baseY: DEFAULT_NOISE_FREQUENCY.baseY };
    }
    return { baseX: x, baseY: x };
  }

  return {
    baseX: isValidFrequency(x) ? x : DEFAULT_NOISE_FREQUENCY.baseX,
    baseY: isValidFrequency(y) ? y : DEFAULT_NOISE_FREQUENCY.baseY,
  };
}

export const LiquidButton = forwardRef(
  (
    {
      className,
      variant = "primary",
      size = "default",
      type = "button",
      disabled = false,
      children,
      // Accept legacy liquid props safely without applying motion
      noiseFrequency: _noiseFrequency,
      ...rest
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        className={cn(liquidButtonVariants({ variant, size }), className)}
        {...rest}
      >
        {children}
      </button>
    );
  }
);

LiquidButton.displayName = "LiquidButton";
export default LiquidButton;
