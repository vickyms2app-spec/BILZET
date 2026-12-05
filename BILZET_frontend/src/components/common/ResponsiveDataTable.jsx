/**
 * ResponsiveDataTable
 * - Desktop/Tablet (>=768px): Clean full-width semantic table with horizontal overflow safety
 * - Mobile (<768px): Stacked touch-friendly cards (when mobileCardRender or columns are provided)
 */
export default function ResponsiveDataTable({
  columns = [],
  data = [],
  keyField = "id",
  loading = false,
  emptyMessage = "No records found.",
  onRowClick,
  mobileCardRender,
  className = "",
}) {
  if (loading) {
    return (
      <div className="p-8 text-center text-xs font-medium text-[var(--text-secondary)] bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)]">
        Loading records...
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="p-8 text-center text-xs font-medium text-[var(--text-muted)] bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className={`w-full ${className}`}>
      {/* Desktop & Tablet Table */}
      <div className="hidden md:block w-full overflow-x-auto bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)]">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--canvas)] text-[var(--text-secondary)]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 font-semibold whitespace-nowrap ${col.headerClassName || ""}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {data.map((row, rowIdx) => {
              const rowKey = row[keyField] || row._id || rowIdx;
              return (
                <tr
                  key={rowKey}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`transition ${
                    onRowClick ? "cursor-pointer hover:bg-[var(--canvas)]" : ""
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-[var(--text-heading)] align-middle ${col.cellClassName || ""}`}
                    >
                      {col.render ? col.render(row, rowIdx) : row[col.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-2.5">
        {data.map((row, rowIdx) => {
          const rowKey = row[keyField] || row._id || rowIdx;
          if (mobileCardRender) {
            return (
              <div
                key={rowKey}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={onRowClick ? "cursor-pointer" : ""}
              >
                {mobileCardRender(row, rowIdx)}
              </div>
            );
          }
          return (
            <div
              key={rowKey}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`p-3.5 bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-panel)] space-y-2 ${
                onRowClick ? "cursor-pointer active:bg-[var(--canvas)]" : ""
              }`}
            >
              {columns.map((col) => (
                <div key={col.key} className="flex items-start justify-between gap-3 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)] shrink-0">
                    {col.label}
                  </span>
                  <div className="text-right text-[var(--text-heading)] min-w-0 break-words">
                    {col.render ? col.render(row, rowIdx) : row[col.key]}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
