import { useEffect, useState } from "react";
import {
  Smartphone,
  QrCode,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Zap,
  Radio,
} from "lucide-react";
import { scannerApi } from "../../api";

export default function MobileScannerPairingModal({
  isOpen,
  onClose,
  pairedDevices = [],
  activeDevice = null,
  connectionStatus = "disconnected", // 'connected' | 'reconnecting' | 'disconnected'
  onDeviceRevoked = null,
  onDeviceDisconnected = null,
  recentScans = [],
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pairSession, setPairSession] = useState(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [showQrView, setShowQrView] = useState(false);

  // Fetch or generate QR code session
  const generatePairSession = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await scannerApi.createPairRequest();
      setPairSession(res);
      setShowQrView(true);
    } catch (err) {
      console.error("Pairing request failed:", err);
      setError(err?.response?.data?.message || err.message || "Failed to generate pairing session");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      if (pairedDevices.length === 0 || !activeDevice) {
        generatePairSession();
      } else {
        setShowQrView(false);
      }
    }
  }, [isOpen, pairedDevices.length, activeDevice]);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    if (!pairSession?.pairingUrl) return;
    navigator.clipboard.writeText(pairSession.pairingUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--ink)]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[var(--paper)] rounded-[var(--radius-panel)] max-w-lg w-full overflow-hidden border border-[var(--border)] shadow-[var(--shadow-overlay)] animate-in fade-in zoom-in-95 my-auto">
        {/* Header */}
        <div className="bg-[var(--ink)] text-[var(--on-ink)] px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[var(--radius-control)] bg-white/10 flex items-center justify-center text-[var(--on-ink)]">
              <Smartphone size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--on-ink)]">Mobile Barcode Scanner</h3>
              <p className="text-[11px] text-[var(--on-ink-muted)]">
                One-time persistent device pairing · Auto-reconnects
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[var(--radius-control)] bg-white/10 hover:bg-white/20 text-[var(--on-ink-muted)] hover:text-[var(--on-ink)] transition cursor-pointer"
            title="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 space-y-4">
          {/* Connection Status Banner */}
          <div className="flex items-center justify-between p-3 rounded-[var(--radius-panel)] bg-[var(--paper)] border border-[var(--border)]">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-3 w-3">
                {connectionStatus === "connected" && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--ink)] opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-3 w-3 ${
                    connectionStatus === "connected"
                      ? "bg-[var(--ink)]"
                      : connectionStatus === "reconnecting"
                      ? "bg-[var(--slate-600)]"
                      : "bg-[var(--slate-200)]"
                  }`}
                />
              </span>
              <div>
                <p className="text-xs font-bold text-[var(--text-heading)]">
                  {connectionStatus === "connected"
                    ? "Mobile Scanner Connected"
                    : connectionStatus === "reconnecting"
                    ? "Reconnecting Mobile Scanner..."
                    : "No Scanner Connected"}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {activeDevice
                    ? `Paired Device: ${activeDevice.deviceName}`
                    : "Scan QR code to authorize mobile device"}
                </p>
              </div>
            </div>

            {/* View Switcher Button */}
            {pairedDevices.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const next = !showQrView;
                  setShowQrView(next);
                  if (next && !pairSession) {
                    generatePairSession();
                  }
                }}
                className="px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-semibold border border-[var(--border-strong)] bg-[var(--paper)] hover:bg-[var(--slate-50)] text-[var(--text-heading)] transition cursor-pointer"
              >
                {showQrView ? "View Paired Device" : "+ Pair New Device"}
              </button>
            )}
          </div>

          {/* Active Device Info Card (When Paired & Not in QR Mode) */}
          {!showQrView && activeDevice && (
            <div className="p-4 rounded-[var(--radius-panel)] bg-[var(--paper)] border border-[var(--border)] space-y-3.5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[var(--radius-panel)] bg-[var(--slate-50)] text-[var(--slate-600)] border border-[var(--slate-200)] flex items-center justify-center font-bold">
                    <Smartphone size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[var(--text-heading)]">{activeDevice.deviceName}</h4>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Platform: {activeDevice.platform || "Mobile"} · Status:{" "}
                      <span className="font-semibold text-[var(--text-heading)]">
                        Authorized
                      </span>
                    </p>
                  </div>
                </div>

                <div className="text-right text-[11px] text-[var(--text-secondary)]">
                  <span>Last active:</span>
                  <span className="block font-medium text-[var(--text-heading)]">
                    {activeDevice.lastActiveAt
                      ? new Date(activeDevice.lastActiveAt).toLocaleTimeString()
                      : "Just now"}
                  </span>
                </div>
              </div>

              {/* Status Explanation */}
              <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-secondary)] leading-relaxed flex items-center gap-2">
                <ShieldCheck size={16} className="text-[var(--text-heading)] shrink-0" />
                <span>
                  This device is authorized for this store. On your phone, tap{" "}
                  <strong className="text-[var(--text-heading)]">Start Scanning</strong> to transmit barcodes in real-time.
                </span>
              </div>

              {/* Device Actions */}
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => onDeviceDisconnected && onDeviceDisconnected(activeDevice.deviceId)}
                  className="px-3 py-1.5 rounded-[var(--radius-control)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-heading)] hover:bg-[var(--slate-50)] transition cursor-pointer"
                >
                  Disconnect Session
                </button>

                <button
                  type="button"
                  onClick={() => onDeviceRevoked && onDeviceRevoked(activeDevice.deviceId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--surface)] hover:bg-[var(--surface)] text-[var(--text-heading)] text-xs font-bold transition cursor-pointer"
                  title="Revoke device credentials permanently"
                >
                  <Trash2 size={13} />
                  <span>Revoke Device</span>
                </button>
              </div>
            </div>
          )}

          {/* QR Code First-Time Pairing View */}
          {(showQrView || pairedDevices.length === 0) && (
            <div className="p-4 sm:p-5 rounded-[var(--radius-panel)] bg-white border border-[var(--border)] text-center space-y-4">
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-[var(--text-heading)]">
                  Scan QR with Mobile Phone Camera
                </h4>
                <p className="text-xs text-[var(--text-secondary)]">
                  One-time authorization. Your phone will auto-reconnect on future visits.
                </p>
              </div>

              {loading ? (
                <div className="py-12 text-center text-[var(--text-secondary)] space-y-2">
                  <RefreshCw size={26} className="animate-spin text-[var(--text-heading)] mx-auto" />
                  <p className="text-xs font-medium">Generating secure pairing token...</p>
                </div>
              ) : error ? (
                <div className="p-4 rounded-[var(--radius-control)] bg-[var(--paper)] border border-[var(--border)] border-l-[3px] border-l-[var(--ink)] text-xs text-[var(--text-heading)] space-y-2">
                  <AlertCircle size={20} className="mx-auto" />
                  <p>{error}</p>
                  <button
                    type="button"
                    onClick={generatePairSession}
                    className="px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] text-[var(--brand-green-text)] text-xs font-semibold cursor-pointer"
                  >
                    Retry QR
                  </button>
                </div>
              ) : pairSession?.qrDataUrl ? (
                <div className="space-y-3">
                  <div className="inline-block p-3 rounded-[var(--radius-panel)] bg-[var(--paper)] border border-[var(--border)]">
                    <img
                      src={pairSession.qrDataUrl}
                      alt="Mobile Scanner Pairing QR Code"
                      className="w-52 h-52 sm:w-60 sm:h-60 mx-auto object-contain"
                    />
                  </div>

                  {/* Manual Link Copy & Refresh */}
                  <div className="flex items-center gap-2 max-w-sm mx-auto">
                    <input
                      type="text"
                      readOnly
                      value={pairSession.pairingUrl || ""}
                      className="flex-1 px-3 py-1.5 text-[11px] font-mono bg-[var(--slate-50)] border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-secondary)] truncate outline-none select-all"
                    />
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] text-[var(--brand-green-text)] text-xs font-semibold transition cursor-pointer flex items-center gap-1 shrink-0"
                    >
                      {copiedUrl ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedUrl ? "Copied" : "Copy"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={generatePairSession}
                      title="Generate fresh QR code"
                      className="p-1.5 rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--paper)] hover:bg-[var(--slate-50)] text-[var(--text-heading)] transition cursor-pointer shrink-0"
                    >
                      <RefreshCw size={13} />
                    </button>
                  </div>

                  {/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(pairSession.pairingUrl || "") && (
                    <p className="text-[11px] text-[var(--text-heading)] font-medium bg-[var(--slate-50)] border border-[var(--slate-200)] rounded-[var(--radius-control)] px-3 py-2 max-w-sm mx-auto">
                      Note: This QR points to <code>localhost</code>, which a phone cannot reach. Open BILZET using your deployed HTTPS URL or LAN IP before pairing.
                    </p>
                  )}

                  <p className="text-[11px] text-[var(--text-muted)]">
                    Pairing token expires in 15 minutes. Once paired, you will never need to scan again.
                  </p>
                </div>
              ) : null}
            </div>
          )}

          {/* Real-time Incoming Scans Log */}
          {recentScans.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                Recent Scans from Mobile ({recentScans.length}):
              </p>
              <div className="space-y-1.5 max-h-36 overflow-y-auto scrollbar-none">
                {recentScans.slice(0, 5).map((scan, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-[var(--radius-control)] bg-white border border-[var(--border)] text-xs"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <CheckCircle2 size={14} className="text-[var(--slate-600)] shrink-0" />
                      <span className="font-semibold text-[var(--text-heading)] truncate">
                        {scan.productName || scan.barcode}
                      </span>
                      <span className="text-[10px] text-[var(--text-secondary)] font-mono">({scan.barcode})</span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] text-[var(--text-secondary)]">
                        {scan.time ? new Date(scan.time).toLocaleTimeString() : "Just now"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Close */}
          <div className="pt-2 border-t border-[var(--border)] flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] text-[var(--brand-green-text)] text-xs font-bold transition cursor-pointer"
            >
              Close Window
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
