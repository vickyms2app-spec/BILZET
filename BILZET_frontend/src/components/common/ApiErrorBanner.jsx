import { AlertTriangle, RefreshCw } from "lucide-react";

export default function ApiErrorBanner({ error, onRetry, className = "" }) {
  if (!error) return null;

  return (
    <div
      role="alert"
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-[var(--radius-control)] border border-red-200 bg-red-50 text-red-800 text-sm ${className}`}
    >
      <div className="flex items-start sm:items-center gap-2.5">
        <AlertTriangle size={18} className="text-red-600 shrink-0 mt-0.5 sm:mt-0" />
        <div>
          <p className="font-semibold text-red-900">Unable to load data</p>
          <p className="text-xs text-red-700">{error}</p>
        </div>
      </div>
      {typeof onRetry === "function" && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-white border border-red-200 text-red-800 hover:bg-red-100 text-xs font-semibold shrink-0 cursor-pointer transition"
        >
          <RefreshCw size={13} />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
