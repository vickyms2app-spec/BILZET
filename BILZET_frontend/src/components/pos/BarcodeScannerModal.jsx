import { useEffect, useRef, useState, useCallback } from "react";
import {
  Camera,
  X,
  AlertCircle,
  CheckCircle2,
  Scan,
  RefreshCw,
  Search,
  Zap,
  ZapOff,
  PackagePlus,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";
import { productsApi } from "../../api";

const SUPPORTED_FORMATS = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39,
  BarcodeFormat.ITF,
  BarcodeFormat.CODABAR,
  BarcodeFormat.QR_CODE,
];

const NATIVE_DETECTOR_FORMATS = [
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e",
  "code_128",
  "code_39",
  "itf",
  "codabar",
  "qr_code",
];

// Feedback sound chimes using Web Audio API
const playFeedbackSound = (type = "success") => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === "success") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.28);
    }
  } catch {
    // Audio context may be muted or blocked
  }
};

export default function BarcodeScannerModal({
  isOpen,
  onClose,
  onProductScanned,
  onRegisterNewProduct,
  availableProducts = [],
  mode = "billing", // "billing" | "inventory"
  autoCreateOnNotFound = false,
  paused = false,
  title,
  footerText,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const zxingControlsRef = useRef(null);
  const nativeIntervalRef = useRef(null);
  const fileInputRef = useRef(null);
  const isStartingRef = useRef(false);
  const isLookingUpRef = useRef(false);
  const isMountedRef = useRef(true);
  const lastScannedCodeRef = useRef("");
  const lastScanTimeRef = useRef(0);
  const scanStartTimeRef = useRef(0);
  const processBarcodeRef = useRef(null);

  const [cameras, setCameras] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [searching, setSearching] = useState(false);
  const [scanStatus, setScanStatus] = useState({ type: "", message: "", product: null, barcode: "" });
  const [recentScans, setRecentScans] = useState([]);
  const [diag, setDiag] = useState({
    cameraLabel: "",
    resolution: "",
    attempts: 0,
    lastError: "",
    lastBarcode: "",
    recognitionMs: null,
  });

  // Hardware controls: Torch (flashlight) & Zoom
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [zoomSupported, setZoomSupported] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const stopCamera = useCallback(() => {
    if (nativeIntervalRef.current) {
      clearInterval(nativeIntervalRef.current);
      nativeIntervalRef.current = null;
    }
    try {
      if (zxingControlsRef.current) {
        zxingControlsRef.current.stop();
        zxingControlsRef.current = null;
      }
    } catch {
      zxingControlsRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore track stop error
        }
      });
      streamRef.current = null;
    }

    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      } catch {
        // ignore cleanup error
      }
    }

    isStartingRef.current = false;
    setCameraActive(false);
    setTorchSupported(false);
    setTorchOn(false);
    setZoomSupported(false);
    setZoomLevel(1);
  }, []);

  const checkTrackCapabilities = (stream) => {
    try {
      const track = stream?.getVideoTracks()?.[0];
      if (!track || typeof track.getCapabilities !== "function") return;
      const capabilities = track.getCapabilities();
      setTorchSupported(Boolean("torch" in capabilities && capabilities.torch));
      setZoomSupported(Boolean("zoom" in capabilities && capabilities.zoom));
      // Enable continuous autofocus where supported so laptop webcams focus on close-up 1D barcodes
      if (Array.isArray(capabilities.focusMode) && capabilities.focusMode.includes("continuous")) {
        track.applyConstraints({ advanced: [{ focusMode: "continuous" }] }).catch(() => {});
      }
    } catch {
      // ignore capabilities error
    }
  };

  const toggleTorch = async () => {
    try {
      const track = streamRef.current?.getVideoTracks()?.[0];
      if (!track) return;
      const nextTorch = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: nextTorch }] });
      setTorchOn(nextTorch);
    } catch (err) {
      console.warn("Flashlight constraint error:", err);
    }
  };

  const applyZoom = async (newZoom) => {
    try {
      const track = streamRef.current?.getVideoTracks()?.[0];
      if (!track) return;
      await track.applyConstraints({ advanced: [{ zoom: newZoom }] });
      setZoomLevel(newZoom);
    } catch (err) {
      console.warn("Zoom constraint error:", err);
    }
  };

  const processBarcode = useCallback(
    async (codeRaw, bypassThrottle = false) => {
      if (paused || isLookingUpRef.current) return;
      const code = String(codeRaw || "").trim();
      if (!code) return;

      // Prevent duplicate triggers within 2.5s
      const now = Date.now();
      if (!bypassThrottle && lastScannedCodeRef.current === code && now - lastScanTimeRef.current < 2500) {
        return;
      }

      isLookingUpRef.current = true;
      lastScannedCodeRef.current = code;
      lastScanTimeRef.current = now;
      setSearching(true);
      setScanStatus({
        type: "loading",
        message: "Searching Inventory...",
        product: null,
        barcode: code,
      });

      try {
        // 1. Exact barcode match in currently loaded business catalog (preserve leading zeros, never match name/SKU)
        let matchedProduct = availableProducts.find(
          (p) => String(p.barcode || "").trim() === code && p.isActive !== false
        );

        // 2. Authoritative backend business-scoped lookup
        let notFoundConfirmed = false;
        let lookupErrorMsg = "";
        if (!matchedProduct) {
          try {
            const apiRes = await productsApi.barcode(code);
            if (apiRes && (apiRes.id || apiRes._id || apiRes.product)) {
              matchedProduct = apiRes.product || apiRes;
            }
          } catch (apiErr) {
            if (apiErr?.response?.status === 404) {
              notFoundConfirmed = true;
            } else {
              lookupErrorMsg =
                apiErr?.response?.data?.message ||
                apiErr?.message ||
                "Unable to verify barcode in Inventory. Please check your connection and retry.";
            }
          }
        }

        if (lookupErrorMsg) {
          playFeedbackSound("error");
          setScanStatus({
            type: "error",
            message: lookupErrorMsg,
            product: null,
            barcode: code,
          });
          return;
        }

        if (matchedProduct) {
          let addResult = { success: true };
          if (onProductScanned) {
            addResult = (await onProductScanned(matchedProduct)) || { success: true };
          }

          if (addResult.success === false) {
            playFeedbackSound("error");
            setScanStatus({
              type: "warning",
              message: addResult.reason || `Insufficient stock for "${matchedProduct.name}".`,
              product: matchedProduct,
              barcode: code,
            });
          } else {
            playFeedbackSound("success");
            const rate = matchedProduct.sellingPrice ?? matchedProduct.price ?? 0;
            setScanStatus({
              type: "success",
              message:
                addResult.message ||
                `${mode === "inventory" ? "Found" : "Product added to bill"}: "${matchedProduct.name}" · ₹${rate}${
                  addResult.qty ? ` (Qty: ${addResult.qty})` : ""
                }`,
              product: matchedProduct,
              barcode: code,
            });

            setRecentScans((prev) => [
              {
                code,
                name: matchedProduct.name,
                price: rate,
                time: new Date().toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                }),
              },
              ...prev.slice(0, 4),
            ]);
          }
        } else if (notFoundConfirmed) {
          playFeedbackSound("error");
          setScanStatus({
            type: "not_found",
            message: `Barcode detected ("${code}"). Product not found. Create a new product.`,
            product: null,
            barcode: code,
          });
          if (autoCreateOnNotFound && onRegisterNewProduct) {
            onRegisterNewProduct(code);
          }
        }
      } catch (err) {
        console.error("Barcode lookup failed:", err);
        setScanStatus({
          type: "error",
          message: "Product lookup failed. Please retry or enter manually.",
          product: null,
          barcode: code,
        });
      } finally {
        isLookingUpRef.current = false;
        if (isMountedRef.current) setSearching(false);
      }
    },
    [availableProducts, autoCreateOnNotFound, mode, onProductScanned, onRegisterNewProduct, paused]
  );

  useEffect(() => {
    processBarcodeRef.current = processBarcode;
  }, [processBarcode]);

  const startCamera = useCallback(
    async (overrideDeviceId = "") => {
      if (isStartingRef.current) return;
      isStartingRef.current = true;

      stopCamera();
      isStartingRef.current = true;
      setCameraLoading(true);
      setCameraError("");

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          "Camera access is not supported by this browser (requires HTTPS or localhost). Enter barcodes manually or upload an image below."
        );
        setCameraLoading(false);
        isStartingRef.current = false;
        return;
      }

      try {
        const deviceToUse = overrideDeviceId || selectedDeviceId;
        const videoConstraints = deviceToUse
          ? {
              deviceId: { exact: deviceToUse },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            }
          : {
              facingMode: { ideal: "environment" },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            };

        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: videoConstraints,
            audio: false,
          });
        } catch (constraintErr) {
          // Fallback to generic video: true on Windows webcams that reject facingMode/exact constraints
          if (
            constraintErr.name === "OverconstrainedError" ||
            constraintErr.name === "NotFoundError"
          ) {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          } else {
            throw constraintErr;
          }
        }

        if (!isMountedRef.current || !isOpen) {
          stream.getTracks().forEach((t) => t.stop());
          isStartingRef.current = false;
          return;
        }

        streamRef.current = stream;

        // Enumerate cameras now that permission is granted
        try {
          const allDevices = await navigator.mediaDevices.enumerateDevices();
          const videoDevices = allDevices.filter((d) => d.kind === "videoinput");
          setCameras(videoDevices);
          const activeTrack = stream.getVideoTracks()?.[0];
          const activeDeviceId = activeTrack?.getSettings?.()?.deviceId;
          if (activeDeviceId) {
            setSelectedDeviceId(activeDeviceId);
          } else if (!selectedDeviceId && videoDevices[0]?.deviceId) {
            setSelectedDeviceId(videoDevices[0].deviceId);
          }
          if (import.meta.env.DEV) {
            const settings = activeTrack?.getSettings?.() || {};
            setDiag((prev) => ({
              ...prev,
              cameraLabel: activeTrack?.label || "Default Camera",
              resolution: settings.width && settings.height ? `${settings.width}x${settings.height}` : "",
              attempts: 0,
              lastError: "",
            }));
          }
        } catch {
          // ignore device enumeration errors
        }

        // Attach stream to ALWAYS-mounted <video> element
        const videoEl = videoRef.current;
        if (videoEl) {
          videoEl.srcObject = stream;
          videoEl.muted = true;
          videoEl.playsInline = true;
          videoEl.setAttribute("playsinline", "true");
          videoEl.setAttribute("muted", "true");
          await videoEl.play();
        }

        checkTrackCapabilities(stream);
        setCameraActive(true);
        setCameraLoading(false);
        scanStartTimeRef.current = Date.now();

        // Start continuous ZXing multi-format decoding with TRY_HARDER enabled for 1D retail barcodes
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, SUPPORTED_FORMATS);
        hints.set(DecodeHintType.TRY_HARDER, true);
        const codeReader = new BrowserMultiFormatReader(hints, {
          delayBetweenScanAttempts: 120,
          delayBetweenScanSuccess: 800,
        });

        if (videoRef.current) {
          const controls = await codeReader.decodeFromVideoElement(
            videoRef.current,
            (result, err) => {
              if (import.meta.env.DEV) {
                setDiag((prev) => ({
                  ...prev,
                  attempts: prev.attempts + 1,
                  ...(err && err.name !== "NotFoundException" && err.name !== "NotFoundException2"
                    ? { lastError: `${err.name}: ${err.message}` }
                    : {}),
                }));
              }
              if (result) {
                const decodedText = result.getText?.();
                if (decodedText) {
                  if (import.meta.env.DEV) {
                    setDiag((prev) => ({
                      ...prev,
                      lastBarcode: decodedText,
                      recognitionMs: Date.now() - scanStartTimeRef.current,
                    }));
                  }
                  processBarcodeRef.current?.(decodedText);
                }
              }
            }
          );
          if (!isMountedRef.current || !isOpen) {
            controls?.stop();
          } else {
            zxingControlsRef.current = controls;
          }
        }

        // Optional fast-path: native Chrome BarcodeDetector on the exact same <video> element
        if (typeof window !== "undefined" && "BarcodeDetector" in window) {
          try {
            const supported = typeof window.BarcodeDetector.getSupportedFormats === "function"
              ? await window.BarcodeDetector.getSupportedFormats()
              : NATIVE_DETECTOR_FORMATS;
            const enabledFormats = NATIVE_DETECTOR_FORMATS.filter((f) => supported.includes(f));
            if (enabledFormats.length > 0) {
              const nativeDetector = new window.BarcodeDetector({ formats: enabledFormats });
              nativeIntervalRef.current = setInterval(async () => {
                const v = videoRef.current;
                if (!v || v.readyState < 2) return;
                try {
                  const detected = await nativeDetector.detect(v);
                  const raw = detected?.[0]?.rawValue;
                  if (raw) {
                    if (import.meta.env.DEV) {
                      setDiag((prev) => ({
                        ...prev,
                        lastBarcode: raw,
                        recognitionMs: Date.now() - scanStartTimeRef.current,
                      }));
                    }
                    processBarcodeRef.current?.(raw);
                  }
                } catch {
                  // ignore transient frame error
                }
              }, 220);
            }
          } catch {
            // native BarcodeDetector optional
          }
        }
      } catch (err) {
        console.warn("Camera init error:", err);
        if (!isMountedRef.current) return;
        setCameraLoading(false);
        setCameraActive(false);

        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          setCameraError(
            "Camera permission is blocked. Allow camera access in Chrome site settings and click Retry."
          );
        } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
          setCameraError(
            "No camera hardware detected on this device. Enter the barcode manually or upload a barcode image below."
          );
        } else if (err.name === "NotReadableError" || err.name === "TrackStartError") {
          setCameraError(
            "Camera is in use by another app or tab. Close other camera apps and click Retry."
          );
        } else {
          setCameraError(
            `Unable to start camera: ${err.message || "Unknown error"}. Use manual entry or image upload below.`
          );
        }
      } finally {
        isStartingRef.current = false;
      }
    },
    [isOpen, processBarcode, selectedDeviceId, stopCamera]
  );

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
      setScanStatus({ type: "", message: "", product: null, barcode: "" });
      setManualCode("");
    }
    return () => {
      stopCamera();
    };
    // Only trigger open/close lifecycle on isOpen changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleImageScan = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    try {
      setSearching(true);
        // Start continuous ZXing multi-format decoding on the uploaded image
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, SUPPORTED_FORMATS);
        hints.set(DecodeHintType.TRY_HARDER, true);
      const reader = new BrowserMultiFormatReader(hints);
      const result = await reader.decodeFromImageUrl(objectUrl);
      const text = result?.getText?.();
      if (text) {
        await processBarcode(text);
      } else {
        setScanStatus({
          type: "error",
          message: "No readable barcode found in the uploaded image.",
          product: null,
          barcode: "",
        });
      }
    } catch {
      setScanStatus({
        type: "error",
        message: "Could not decode a barcode from this image. Try a clearer photo or enter manually.",
        product: null,
        barcode: "",
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
      setSearching(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] overflow-y-auto bg-[var(--ink)]/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title || "Live Barcode Scanner"}
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--surface)] rounded-t-2xl sm:rounded-[var(--radius-panel)] max-w-lg w-full overflow-hidden border border-[var(--border)] shadow-[var(--shadow-overlay)] my-auto pb-[env(safe-area-inset-bottom)]"
      >
        {/* Header */}
        <div className="bg-[var(--ink)] text-[var(--on-ink)] px-5 py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-[var(--radius-control)] bg-white/10 flex items-center justify-center text-[var(--on-ink)] shrink-0">
              <Scan size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[var(--on-ink)] truncate">
                {title || "Live Barcode & QR Scanner"}
              </h3>
              <p className="text-[11px] text-[var(--on-ink-muted)] truncate">
                EAN-13 · EAN-8 · UPC · Code 128 · Code 39 · ITF · Codabar · QR
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-[var(--radius-control)] bg-white/10 hover:bg-white/20 text-[var(--on-ink-muted)] hover:text-[var(--on-ink)] flex items-center justify-center transition cursor-pointer shrink-0"
            aria-label="Close scanner"
            title="Close scanner"
          >
            <X size={16} />
          </button>
        </div>

        {/* Camera Device Selector (shown when >= 1 cameras enumerated) */}
        {cameras.length > 0 && (
          <div className="px-4 py-2 bg-[var(--canvas)] border-b border-[var(--border)] flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--text-secondary)] shrink-0 flex items-center gap-1.5">
              <Camera size={13} />
              <span>Camera:</span>
            </span>
            <select
              value={selectedDeviceId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedDeviceId(nextId);
                startCamera(nextId);
              }}
              aria-label="Select camera device"
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-heading)] text-xs font-medium outline-none focus:border-[var(--ink)]"
            >
              {cameras.map((cam, idx) => (
                <option key={cam.deviceId || idx} value={cam.deviceId}>
                  {cam.label || `Camera ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Live Camera Viewport (<video> ALWAYS mounted so videoRef.current is never null) */}
        <div className="relative bg-black aspect-[4/3] max-h-72 w-full flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${cameraError ? "hidden" : "block"}`}
          />

          {/* Transparent Viewfinder Frame (when camera is active) */}
          {!cameraLoading && !cameraError && cameraActive && (
            <>
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-64 h-40 sm:w-72 sm:h-44 border-2 border-[var(--brand-green)]/70 bg-transparent rounded-[var(--radius-panel)] relative overflow-hidden shadow-[0_0_0_9999px_rgba(17,17,17,0.35)]">
                  <div className="absolute left-2 right-2 h-0.5 bg-[var(--brand-green)] animate-scan-laser pointer-events-none" />
                  <span className="absolute -top-0.5 -left-0.5 w-4 h-4 border-t-4 border-l-4 border-[var(--brand-green)] rounded-tl-sm" />
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 border-t-4 border-r-4 border-[var(--brand-green)] rounded-tr-sm" />
                  <span className="absolute -bottom-0.5 -left-0.5 w-4 h-4 border-b-4 border-l-4 border-[var(--brand-green)] rounded-bl-sm" />
                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 border-b-4 border-r-4 border-[var(--brand-green)] rounded-br-sm" />
                </div>
              </div>

              {/* Top Controls Overlay: Flashlight & Zoom */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-auto">
                {torchSupported ? (
                  <button
                    type="button"
                    onClick={toggleTorch}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition backdrop-blur-md cursor-pointer ${
                      torchOn
                        ? "bg-[var(--ink)] text-white border border-[var(--ink)]"
                        : "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                    }`}
                  >
                    {torchOn ? <Zap size={14} className="fill-current" /> : <ZapOff size={14} />}
                    <span>{torchOn ? "Torch ON" : "Torch"}</span>
                  </button>
                ) : (
                  <div />
                )}

                {zoomSupported && (
                  <div className="flex items-center gap-1 bg-[var(--ink)]/70 backdrop-blur-md p-1 rounded-full border border-white/20">
                    {[1, 2].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => applyZoom(lvl)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                          zoomLevel === lvl ? "bg-[var(--brand-green)] text-white" : "text-white/80 hover:text-white"
                        }`}
                      >
                        {lvl}x
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Status Pill */}
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] text-white bg-[var(--ink)]/75 backdrop-blur-md px-3 py-1.5 rounded-[var(--radius-control)] border border-white/15">
                <span className="flex items-center gap-1.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[var(--brand-green)] animate-pulse shrink-0" />
                  <span className="font-medium truncate">
                    {scanStatus.type === "success"
                      ? "Barcode detected successfully."
                      : "Camera ready. Position the barcode inside the frame."}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => startCamera(selectedDeviceId)}
                  className="shrink-0 text-[10px] font-semibold text-white/90 hover:text-white underline cursor-pointer"
                >
                  Retry
                </button>
              </div>
            </>
          )}

          {/* Loading Overlay */}
          {cameraLoading && (
            <div className="absolute inset-0 bg-[var(--ink)]/90 flex flex-col items-center justify-center text-[var(--on-ink-muted)] space-y-2">
              <RefreshCw size={26} className="animate-spin text-[var(--on-ink)]" />
              <p className="text-xs font-medium text-[var(--on-ink)]">Initializing camera...</p>
            </div>
          )}

          {/* Error Overlay */}
          {cameraError && (
            <div className="absolute inset-0 bg-[var(--ink)]/95 p-6 flex flex-col items-center justify-center text-center space-y-3">
              <AlertCircle size={32} className="text-[var(--on-ink)]" />
              <p className="text-xs text-[var(--on-ink)] leading-relaxed font-medium max-w-sm">
                {cameraError}
              </p>
              <button
                type="button"
                onClick={() => startCamera()}
                className="px-4 py-2 rounded-[var(--radius-control)] bg-[var(--paper)] hover:bg-[var(--slate-50)] text-[var(--ink)] text-xs font-semibold inline-flex items-center gap-1.5 border border-[var(--border-strong)] cursor-pointer transition"
              >
                <Camera size={14} />
                <span>Allow Camera &amp; Retry</span>
              </button>
            </div>
          )}
        </div>

        {/* Dev-only Scanner Diagnostics */}
        {import.meta.env.DEV && cameraActive && (
          <div className="px-4 py-1.5 bg-[var(--canvas)] border-b border-[var(--border)] text-[10px] font-mono text-[var(--text-secondary)] flex flex-wrap gap-x-3 gap-y-0.5">
            <span>Cam: {diag.cameraLabel || "Default"}</span>
            {diag.resolution && <span>Res: {diag.resolution}</span>}
            <span>Formats: {SUPPORTED_FORMATS.length}</span>
            <span>Attempts: {diag.attempts}</span>
            {diag.lastBarcode && (
              <span>
                Last: {diag.lastBarcode} ({diag.recognitionMs ?? 0}ms)
              </span>
            )}
            {diag.lastError && <span className="text-[var(--danger)]">Err: {diag.lastError}</span>}
          </div>
        )}

        {/* Live Feedback Banner & Unknown Product Actions */}
        {scanStatus.message && (
          <div
            className={`px-4 py-3 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 border-b ${
              scanStatus.type === "success"
                ? "bg-[var(--light-green)] text-[var(--brand-green-text)] border-[var(--light-green-border)]"
                : scanStatus.type === "warning"
                ? "bg-[var(--surface)] text-[var(--text-heading)] border-[var(--border)]"
                : "bg-[var(--surface)] text-[var(--text-heading)] border-[var(--border)]"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {scanStatus.type === "loading" ? (
                <RefreshCw size={16} className="animate-spin text-[var(--text-heading)] shrink-0" />
              ) : scanStatus.type === "success" ? (
                <CheckCircle2 size={16} className="text-[var(--brand-green-hover)] shrink-0" />
              ) : scanStatus.type === "warning" ? (
                <ShieldAlert size={16} className="text-[var(--text-heading)] shrink-0" />
              ) : (
                <AlertCircle size={16} className="text-[var(--text-heading)] shrink-0" />
              )}
              <div className="min-w-0">
                <span className="font-bold block truncate">{scanStatus.message}</span>
                {scanStatus.product && (
                  <span className="text-[11px] opacity-85 block">
                    SKU: {scanStatus.product.sku || "N/A"} · Stock:{" "}
                    {scanStatus.product.stock ?? scanStatus.product.currentStock ?? 0} · GST:{" "}
                    {scanStatus.product.gstRate ?? 18}%
                  </span>
                )}
              </div>
            </div>

            {scanStatus.type === "error" && scanStatus.barcode && (
              <button
                type="button"
                onClick={() => processBarcode(scanStatus.barcode, true)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--canvas)] border border-[var(--border)] hover:bg-[var(--paper)] text-[var(--text-heading)] text-xs font-bold transition cursor-pointer"
              >
                <RefreshCw size={12} />
                <span>Retry</span>
              </button>
            )}

            {scanStatus.type === "not_found" && onRegisterNewProduct && (
              <button
                type="button"
                onClick={() => onRegisterNewProduct(scanStatus.barcode)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] text-[var(--brand-green-text)] text-xs font-bold transition cursor-pointer"
              >
                <PackagePlus size={13} />
                <span>+ Add Product</span>
              </button>
            )}
          </div>
        )}

        {/* Manual Barcode / USB Scanner & Image Fallback */}
        <div className="p-4 sm:p-5 space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-[var(--text-heading)] mb-1.5">
              Manual Barcode / SKU / USB Scanner Input
            </label>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                processBarcode(manualCode);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-2.5 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  placeholder="Type barcode (e.g. 8901030383742) or scan with USB..."
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  className="w-full min-h-[38px] pl-8 pr-3 py-2 text-xs bg-white border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] font-mono font-medium text-[var(--text-heading)] transition"
                />
              </div>
              <button
                type="submit"
                disabled={searching || !manualCode.trim()}
                className="min-h-[38px] px-4 py-2 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] disabled:opacity-50 text-[var(--brand-green-text)] text-xs font-bold rounded-[var(--radius-control)] transition cursor-pointer"
              >
                {searching ? "Searching…" : mode === "inventory" ? "Lookup" : "Add"}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageScan}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Scan barcode from image"
                className="min-h-[38px] px-3 py-2 bg-[var(--canvas)] hover:bg-[var(--paper)] border border-[var(--border)] text-[var(--text-heading)] text-xs font-semibold rounded-[var(--radius-control)] inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
              >
                <Upload size={13} />
                <span className="hidden sm:inline">Image</span>
              </button>
            </form>
          </div>

          {/* Quick-test Catalog Chips */}
          {availableProducts.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">
                Quick Lookup from Catalog:
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto scrollbar-none">
                {availableProducts.slice(0, 6).map((p) => {
                  const code = p.barcode || p.sku || p.code || p.id;
                  return (
                    <button
                      key={p.id || p._id}
                      type="button"
                      onClick={() => processBarcode(code)}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-[var(--canvas)] border border-[var(--border)] text-[11px] font-medium text-[var(--text-heading)] transition cursor-pointer"
                      title={p.name}
                    >
                      {p.name} ({code})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recent Scans */}
          {recentScans.length > 0 && (
            <div className="pt-2 border-t border-[var(--border)]">
              <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">
                Scanned in This Session ({recentScans.length}):
              </p>
              <div className="space-y-1">
                {recentScans.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs py-1 px-2.5 rounded-lg bg-white border border-[var(--border)]"
                  >
                    <span className="font-semibold text-[var(--text-heading)] truncate max-w-[220px]">
                      {item.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[var(--text-secondary)]">{item.time}</span>
                      <span className="font-mono font-bold text-[var(--text-heading)]">
                        ₹{item.price}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
            <span className="text-[11px] text-[var(--text-secondary)]">
              {footerText ||
                (mode === "inventory"
                  ? "Scan a barcode to inspect, adjust, or register a product."
                  : "Items are added to active bill automatically.")}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-[var(--radius-control)] bg-white hover:bg-[var(--canvas)] border border-[var(--border)] text-[var(--text-heading)] font-bold transition cursor-pointer"
            >
              Done Scanning
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
