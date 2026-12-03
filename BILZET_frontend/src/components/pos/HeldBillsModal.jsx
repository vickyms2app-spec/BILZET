import React from "react";
import {
  Clock,
  X,
  Play,
  Trash2,
  User,
  Phone,
  ShoppingBag,
  Receipt,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";

export default function HeldBillsModal({
  isOpen,
  onClose,
  heldBills = [],
  onResumeBill,
  onDeleteHeldBill,
  onClearAllHeld,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--ink)]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-[var(--radius-panel)] max-w-2xl w-full overflow-hidden shadow-2xl border border-[var(--border)] animate-in fade-in zoom-in-95 my-auto flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[var(--ink)] text-white px-5 sm:px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--slate-50)] border border-[var(--ink)] flex items-center justify-center text-[var(--text-heading)]">
              <Clock size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-[var(--on-ink-muted)]">
                  Held Bills Manager
                </h3>
                <span className="text-[11px] font-bold text-[var(--text-heading)]">
                  {heldBills.length} {heldBills.length === 1 ? "Bill" : "Bills"} on Hold
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Parked counter transactions ready to resume, edit, or settle
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[var(--radius-control)] bg-[var(--ink-hover)] hover:bg-[var(--brand-green-hover)] text-[var(--text-muted)] hover:text-white transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {heldBills.length === 0 ? (
            <div className="py-14 text-center space-y-3">
              <div className="w-14 h-14 rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--ink)] text-[var(--text-heading)] flex items-center justify-center mx-auto">
                <Clock size={28} />
              </div>
              <div className="max-w-sm mx-auto">
                <p className="font-bold text-[var(--text-heading)] text-sm">No Bills Currently on Hold</p>
                <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                  When a customer steps away or needs more items, click{" "}
                  <strong className="text-[var(--text-secondary)]">"Hold Bill"</strong> in POS to park their
                  cart without losing any entered details.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {heldBills.map((bill) => {
                const heldTime = new Date(bill.heldAt).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                });
                const heldDate = new Date(bill.heldAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                });

                return (
                  <div
                    key={bill.id}
                    className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-white hover:bg-[var(--ink)] transition-all duration-200 space-y-3"
                  >
                    {/* Top Row: Bill No & Timestamp */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-[var(--text-heading)]">
                          #{bill.billNumber}
                        </span>
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          Held on {heldDate} at {heldTime}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--text-heading)] font-mono">
                          Total: ₹{Number(bill.grandTotal || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    {/* Middle Row: Customer & Items summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 font-semibold text-[var(--text-heading)]">
                          <User size={13} className="text-[var(--text-secondary)]" />
                          <span>{bill.customerName || "Walk-in Retail Customer"}</span>
                        </div>
                        {bill.mobileNumber && (
                          <div className="flex items-center gap-1.5 text-[var(--text-secondary)] text-[11px]">
                            <Phone size={12} className="text-[var(--text-secondary)]" />
                            <span>{bill.mobileNumber}</span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1 sm:text-right">
                        <div className="flex items-center sm:justify-end gap-1.5 text-[var(--text-heading)] font-medium">
                          <ShoppingBag size={13} className="text-[var(--text-secondary)]" />
                          <span>
                            {bill.items?.length || 0} line {bill.items?.length === 1 ? "item" : "items"}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] truncate">
                          {bill.items?.map((i) => `${i.name} (x${i.qty})`).join(", ")}
                        </p>
                      </div>
                    </div>

                    {/* Bottom Action Buttons */}
                    <div className="pt-2 flex items-center justify-between border-t border-[var(--border)]">
                      <button
                        type="button"
                        onClick={() => onDeleteHeldBill(bill.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-heading)] hover:bg-[var(--slate-600)] hover:bg-[var(--surface)] px-2.5 py-1 rounded-lg transition cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Discard Bill</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onResumeBill(bill)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] text-[var(--brand-green-text)] rounded-[var(--radius-control)] text-xs font-bold transition active:scale-95 cursor-pointer"
                      >
                        <Play size={13} fill="currentColor" className="text-[var(--text-heading)]" />
                        <span>Resume &amp; Settle</span>
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[var(--canvas)] px-5 sm:px-6 py-3 border-t border-[var(--border)] flex items-center justify-between text-xs shrink-0">
          <span className="text-[var(--text-secondary)] text-[11px]">
            Held bills are stored securely in browser cache until resumed or discarded.
          </span>
          <div className="flex items-center gap-2">
            {heldBills.length > 1 && (
              <button
                type="button"
                onClick={onClearAllHeld}
                className="text-[var(--text-secondary)] hover:bg-[var(--slate-600)] font-semibold text-xs px-2 py-1"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-[var(--radius-control)] border border-[var(--border)] font-semibold text-[var(--text-secondary)] hover:bg-white transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
