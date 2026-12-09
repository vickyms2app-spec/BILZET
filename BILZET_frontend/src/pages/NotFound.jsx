import { useNavigate } from "react-router-dom";
import { LayoutGrid, FilePlus, LifeBuoy, ArrowLeft, AlertCircle } from "lucide-react";
import LiquidButton from "../components/ui/LiquidButton";

export default function NotFound() {
  const nav = useNavigate();

  return (
    <div className="min-h-screen bg-[var(--canvas)] flex items-center justify-center p-6 antialiased">
      <div className="max-w-md w-full bg-white rounded-[var(--radius-panel)] p-8 border border-[var(--border)] shadow-xl text-center space-y-6">
        <div className="w-16 h-16 rounded-[var(--radius-panel)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center mx-auto">
          <AlertCircle size={32} />
        </div>

        <div>
          <span className="text-xs font-mono font-bold tracking-widest text-[var(--text-heading)] uppercase">
            Error 404
          </span>
          <h1 className="text-2xl font-bold text-[var(--text-heading)] tracking-tight mt-3">
            Page Not Found
          </h1>
          <p className="text-xs text-[var(--text-secondary)] font-normal mt-2 leading-relaxed">
            The requested screen or module does not exist, has been moved, or you might not have permission to view it.
          </p>
        </div>

        <div className="space-y-2 pt-2">
          <LiquidButton variant="primary"
            onClick={() => nav("/dashboard")}
            className="w-full"
          > <LayoutGrid size={15} /> <span>Return to Dashboard</span> </LiquidButton>
          <div className="grid grid-cols-2 gap-2">
            <LiquidButton variant="secondary"
              onClick={() => nav("/billing")}
              className="w-full"
            > <FilePlus size={14} /> <span>New Bill (POS)</span> </LiquidButton>
            <LiquidButton variant="secondary"
              onClick={() => nav("/support")}
              className="w-full"
            > <LifeBuoy size={14} /> <span>Help &amp; Support</span> </LiquidButton>
          </div>
        </div>
      </div>
    </div>
  );
}
