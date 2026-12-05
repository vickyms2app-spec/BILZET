import { useId } from "react";
import { Calendar, X } from "lucide-react";

/**
 * DatePicker
 * Consistent touch-friendly date picker (min-h-[44px] on mobile) with optional clear button.
 */
export default function DatePicker({
  label,
  value = "",
  onChange,
  min,
  max,
  required = false,
  disabled = false,
  clearable = false,
  error = "",
  id,
  name,
  className = "",
}) {
  const autoId = useId();
  const inputId = id || `date-picker-${autoId}`;

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
        >
          {label} {required && <span className="text-[var(--text-heading)]">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        <Calendar
          size={15}
          className="absolute left-3 text-[var(--text-muted)] pointer-events-none"
        />
        <input
          id={inputId}
          name={name}
          type="date"
          value={value ?? ""}
          min={min}
          max={max}
          required={required}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.value, e)}
          aria-invalid={Boolean(error)}
          className={`w-full min-h-[44px] sm:min-h-[38px] pl-9 ${
            clearable && value ? "pr-9" : "pr-3"
          } py-2 text-sm sm:text-xs font-medium bg-[var(--surface)] border rounded-[var(--radius-control)] text-[var(--text-heading)] outline-none transition focus:ring-2 focus:ring-[var(--ink)]/15 focus:border-[var(--ink)] disabled:opacity-60 ${
            error ? "border-[var(--danger)]" : "border-[var(--border)]"
          }`}
        />
        {clearable && value && !disabled && (
          <button
            type="button"
            onClick={() => onChange?.("")}
            aria-label="Clear date"
            className="absolute right-2 p-1.5 text-[var(--text-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X size={14} />
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-xs font-medium text-[var(--danger)]">{error}</p>}
    </div>
  );
}
