import { useRef, useState, useId } from "react";
import { Upload, FileText, X } from "lucide-react";

/**
 * FileUploader
 * Accessible drag-and-drop & touch-friendly file uploader (>=44px interactive target).
 */
export default function FileUploader({
  label,
  accept,
  multiple = false,
  maxSizeMb = 10,
  onFilesSelected,
  helperText,
  disabled = false,
  className = "",
}) {
  const autoId = useId();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [selectedNames, setSelectedNames] = useState([]);
  const [error, setError] = useState("");

  const handleFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const oversized = files.find((f) => f.size > maxSizeMb * 1024 * 1024);
    if (oversized) {
      setError(`"${oversized.name}" exceeds ${maxSizeMb} MB limit.`);
      return;
    }
    setError("");
    setSelectedNames(files.map((f) => f.name));
    onFilesSelected?.(multiple ? files : files[0], files);
  };

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label htmlFor={autoId} className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
          {label}
        </label>
      )}
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) handleFiles(e.dataTransfer?.files);
        }}
        className={`w-full min-h-[72px] px-4 py-3 rounded-[var(--radius-control)] border border-dashed flex items-center justify-between gap-3 transition cursor-pointer ${
          dragging
            ? "border-[var(--brand-green)] bg-[var(--light-green)]"
            : "border-[var(--border-strong)] bg-[var(--canvas)] hover:bg-[var(--surface)]"
        } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center shrink-0 text-[var(--text-heading)]">
            {selectedNames.length > 0 ? <FileText size={16} /> : <Upload size={16} />}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--text-heading)] truncate">
              {selectedNames.length > 0 ? selectedNames.join(", ") : "Tap or drop file to upload"}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              {helperText || `Max ${maxSizeMb} MB`}
            </p>
          </div>
        </div>
        {selectedNames.length > 0 && (
          <button
            type="button"
            aria-label="Clear selected files"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedNames([]);
              if (inputRef.current) inputRef.current.value = "";
              onFilesSelected?.(multiple ? [] : null, []);
            }}
            className="w-9 h-9 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--ink)] shrink-0"
          >
            <X size={14} />
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        id={autoId}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => handleFiles(e.target.files)}
        className="sr-only"
      />
      {error && <p className="mt-1 text-xs font-medium text-[var(--danger)]">{error}</p>}
    </div>
  );
}
