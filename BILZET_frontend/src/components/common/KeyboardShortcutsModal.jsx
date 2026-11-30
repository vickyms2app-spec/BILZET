import { X, Keyboard, Command, ArrowRight, CornerDownLeft, Sparkles } from "lucide-react";
import Modal from "./Modal";

export default function KeyboardShortcutsModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const shortcutSections = [
    {
      title: "Global Application Shortcuts",
      shortcuts: [
        { keys: ["Ctrl", "K"], mac: ["âŒ˜", "K"], description: "Global Search bar" },
        { keys: ["Ctrl", "S"], mac: ["âŒ˜", "S"], description: "Save Bill / Save Draft" },
        { keys: ["?"], mac: ["?"], description: "Open Keyboard Shortcuts Guide" },
        { keys: ["Esc"], mac: ["Esc"], description: "Close active modal / cancel dropdown" },
      ],
    },
    {
      title: "Smart Form & Table Navigation",
      shortcuts: [
        { keys: ["Enter"], mac: ["Enter"], description: "Move focus to next logical field / cell" },
        { keys: ["Shift", "Enter"], mac: ["â‡§", "Enter"], description: "Move focus to previous field / cell" },
        { keys: ["Tab"], mac: ["Tab"], description: "Standard next focusable control" },
        { keys: ["Shift", "Tab"], mac: ["â‡§", "Tab"], description: "Standard previous focusable control" },
        { keys: ["â†‘", "â†“", "â†", "→"], mac: ["â†‘", "â†“", "â†", "→"], description: "Navigate between editable table cells" },
      ],
    },
    {
      title: "Point of Sale (POS) Fast Keys",
      shortcuts: [
        { keys: ["F1"], mac: ["F1"], description: "Jump to Product / Barcode Search" },
        { keys: ["F2"], mac: ["F2"], description: "Add New Custom Item line" },
        { keys: ["F4"], mac: ["F4"], description: "Quick Payment (Cash / UPI / Card)" },
        { keys: ["F8"], mac: ["F8"], description: "Park / Hold current bill" },
        { keys: ["F9"], mac: ["F9"], description: "Complete & Print Tax Invoice" },
      ],
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Keyboard Shortcuts & Smart Navigation"
      subtitle="Complete guide to high-speed keyboard operations in BILZET"
      icon={Keyboard}
      maxWidth="max-w-xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] text-xs font-bold rounded-[var(--radius-control)] transition cursor-pointer"
        >
          Got it (Esc)
        </button>
      }
    >
      <div className="space-y-5 text-xs text-[#171717]">
        <div className="p-3.5 bg-[var(--slate-50)] border border-[var(--ink)]/40 rounded-[var(--radius-control)] flex items-start gap-2.5 text-[#111111]">
          <Sparkles size={16} className="text-[#111111] mt-0.5 shrink-0" />
          <p className="text-[11px] leading-relaxed">
            <strong>Smart Navigation Active:</strong> Pressing <strong>Enter</strong> automatically validates your input and moves to the next field without submitting the form prematurely. In spreadsheet tables, pressing <strong>Enter</strong> on the last cell adds a new row!
          </p>
        </div>

        {shortcutSections.map((sec, idx) => (
          <div key={idx} className="space-y-2">
            <h4 className="font-bold text-[#171717] uppercase text-[10px] tracking-wider border-b border-[var(--border)] pb-1">
              {sec.title}
            </h4>
            <div className="divide-y divide-[var(--border)]">
              {sec.shortcuts.map((sc, sIdx) => (
                <div key={sIdx} className="py-2 flex items-center justify-between gap-3">
                  <span className="font-medium text-[#171717] text-xs">
                    {sc.description}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {sc.keys.map((k, kIdx) => (
                      <kbd
                        key={kIdx}
                        className="px-2.5 py-0.5 text-[11px] font-mono font-semibold bg-white border border-[var(--border)] rounded-full text-[#171717]"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
