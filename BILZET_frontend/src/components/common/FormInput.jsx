import { forwardRef, useId } from "react";

/**
 * FormInput
 * Unified accessible input with >=44px mobile touch height, label, error & helper support.
 */
const FormInput = forwardRef(function FormInput(
  {
    label,
    required = false,
    error = "",
    helperText = "",
    icon: Icon,
    rightElement,
    id,
    className = "",
    inputClassName = "",
    ...props
  },
  ref
) {
  const autoId = useId();
  const inputId = id || `form-input-${autoId}`;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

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
        {Icon && (
          <Icon
            size={15}
            className="absolute left-3 text-[var(--text-muted)] pointer-events-none"
          />
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className={`w-full min-h-[44px] sm:min-h-[38px] ${Icon ? "pl-9" : "px-3"} ${
            rightElement ? "pr-10" : "pr-3"
          } py-2 text-sm sm:text-xs font-medium bg-[var(--surface)] border rounded-[var(--radius-control)] text-[var(--text-heading)] placeholder:text-[var(--text-muted)] outline-none transition focus:ring-2 focus:ring-[var(--ink)]/15 focus:border-[var(--ink)] disabled:opacity-60 disabled:bg-[var(--canvas)] ${
            error ? "border-[var(--danger)]" : "border-[var(--border)]"
          } ${inputClassName}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2 flex items-center">{rightElement}</div>
        )}
      </div>
      {error && (
        <p id={errorId} className="mt-1 text-xs font-medium text-[var(--danger)]">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={helperId} className="mt-1 text-[11px] text-[var(--text-muted)]">
          {helperText}
        </p>
      )}
    </div>
  );
});

export default FormInput;
