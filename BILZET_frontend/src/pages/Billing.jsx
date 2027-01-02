import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Plus,
  ChevronDown,
  Trash2,
  Printer,
  Download,
  Check,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  Search,
  X,
  FilePlus,
  Clock,
  Receipt,
  Scan,
  FileText,
  CreditCard,
  Banknote,
  Eye,
  EyeOff,
  ShoppingBag,
  RotateCcw,
  FileSpreadsheet,
  Share2,
  ArrowRight,
  Send,
  Smartphone,
  MessageCircle,
} from "lucide-react";
import LiquidButton from "../components/ui/LiquidButton";
import { settingsApi, productsApi, customersApi, salesApi, subscriptionApi, quotationsApi, scannerApi, whatsappApi } from "../api";
import { apiError } from "../api/http";
import TaxInvoice from "../components/invoice/TaxInvoice";
import LiveBrandingEditor from "../components/billing/LiveBrandingEditor";
import WhatsAppInvoiceModal from "../components/invoice/WhatsAppInvoiceModal";
import UpiPaymentModal from "../components/payment/UpiPaymentModal";
import BarcodeScannerModal from "../components/pos/BarcodeScannerModal";
import QuickAddProductModal from "../components/inventory/QuickAddProductModal";
import HeldBillsModal from "../components/pos/HeldBillsModal";
import MobileScannerPairingModal from "../components/pos/MobileScannerPairingModal";
import WhatsAppQuotationShareModal from "../components/invoice/WhatsAppQuotationShareModal";
import { useRealtimeSync } from "../hooks/useRealtimeSync";
import { handleSmartFormKeyDown, handleTableKeyDown } from "../utils/keyboardNavigation";
import { isDecimalUnit, calculateLineItemTax } from "../utils/taxCalculation";

const INDIAN_STATES = [
  "33 - Tamil Nadu",
  "29 - Karnataka",
  "27 - Maharashtra",
  "07 - Delhi",
  "32 - Kerala",
  "36 - Telangana",
  "37 - Andhra Pradesh",
  "24 - Gujarat",
  "19 - West Bengal",
  "09 - Uttar Pradesh",
  "08 - Rajasthan",
  "06 - Haryana",
  "03 - Punjab",
  "21 - Odisha",
  "10 - Bihar",
  "23 - Madhya Pradesh",
  "99 - Other / Centre Territory",
];

export default function Billing() {
  const nav = useNavigate();
  const location = useLocation();

  // Document Type Selector: 'invoice' | 'quotation'
  const [documentType, setDocumentType] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get("type") === "quotation" || location.state?.type === "quotation"
      ? "quotation"
      : "invoice";
  });

  // Invoice identifiers
  const [billNumber, setBillNumber] = useState(
    `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [billDate, setBillDate] = useState(new Date().toISOString().split("T")[0]);

  // Quotation specific identifiers & properties (assigned strictly by backend sequence)
  const [quotationNumber, setQuotationNumber] = useState("");
  const [quotationSequenceError, setQuotationSequenceError] = useState(null);
  const [quotationValidityDate, setQuotationValidityDate] = useState(() => {
    const d = new Date(Date.now() + 15 * 86400000);
    return d.toISOString().split("T")[0];
  });
  const [quotationStatus, setQuotationStatus] = useState("DRAFT");
  const [quotationNotes, setQuotationNotes] = useState(
    "Quotation valid for 15 days from date of issue."
  );
  const [quotationTerms, setQuotationTerms] = useState(
    "1. Prices are valid until quotation expiry date.\n2. Payment terms as agreed upon invoice creation.\n3. Taxes as applicable at time of invoicing."
  );

  // Conversion & Editing references
  const [sourceQuotationId, setSourceQuotationId] = useState(null);
  const [referenceQuotationNumber, setReferenceQuotationNumber] = useState(null);
  const [editingQuotationId, setEditingQuotationId] = useState(null);
  const [savedQuotationRecord, setSavedQuotationRecord] = useState(null);
  const [showQuotationActionsModal, setShowQuotationActionsModal] = useState(false);
  const [showQuickAddModal, setShowQuickAddModal] = useState(false);
  const [quickAddBarcode, setQuickAddBarcode] = useState("");

  // Customer Information
  const [customerName, setCustomerName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [customerGstin, setCustomerGstin] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [saleType, setSaleType] = useState("B2C — Retail Customer");
  const [placeOfSupply, setPlaceOfSupply] = useState("33 - Tamil Nadu");
  const [showGstOptions, setShowGstOptions] = useState(false);
  const [showCustDropdown, setShowCustDropdown] = useState(false);
  const [showPhoneDropdown, setShowPhoneDropdown] = useState(false);
  const [showNewCustomerModal, setShowNewCustomerModal] = useState(false);
  const [savingNewCustomer, setSavingNewCustomer] = useState(false);
  const [newCustomerForm, setNewCustomerForm] = useState({
    name: "",
    phone: "",
    gstin: "",
    address: "",
  });

  // Catalog and line items
  const [availableProducts, setAvailableProducts] = useState([]);
  const [availableCustomers, setAvailableCustomers] = useState([]);
  const [items, setItems] = useState([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // Toolbar search
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [showProductSearchResults, setShowProductSearchResults] = useState(false);
  const searchInputRef = useRef(null);
  const customerSectionRef = useRef(null);
  const itemsTableRef = useRef(null);
  const addItemModalRef = useRef(null);

  // Pricing configuration
  const [taxInclusive, setTaxInclusive] = useState(false);
  const [billCredits, setBillCredits] = useState(null);

  useEffect(() => {
    subscriptionApi.getBillCredits().then(setBillCredits).catch(() => { });
  }, []);

  // Payment states
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [paymentStatus, setPaymentStatus] = useState("Paid");
  const [amountReceived, setAmountReceived] = useState(0);

  // Modals & Feedback
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showUpiModal, setShowUpiModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [showMobileScannerModal, setShowMobileScannerModal] = useState(false);
  const [pairedScannerDevices, setPairedScannerDevices] = useState([]);
  const [activeMobileScanner, setActiveMobileScanner] = useState(null);
  const [mobileScannerStatus, setMobileScannerStatus] = useState("disconnected"); // 'connected' | 'reconnecting' | 'disconnected'
  const [recentMobileScans, setRecentMobileScans] = useState([]);
  const [shareQuotationTarget, setShareQuotationTarget] = useState(null);
  const [showHeldBillsModal, setShowHeldBillsModal] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [showPostBillModal, setShowPostBillModal] = useState(false);
  const [completedInvoice, setCompletedInvoice] = useState(null);
  const [shopSettings, setShopSettings] = useState(null);
  const [draftBranding, setDraftBranding] = useState(null);
  const [activeBrandingEditor, setActiveBrandingEditor] = useState(null); // 'logo' | 'signature' | null
  const [savingBranding, setSavingBranding] = useState(false);
  const [brandingError, setBrandingError] = useState("");
  const pendingObjectUrlsRef = useRef({ logo: null, signature: null });
  const pendingFilesRef = useRef({ logo: null, signature: null });
  const [savingBill, setSavingBill] = useState(false);
  const savingBillRef = useRef(false);
  const [notification, setNotification] = useState({ type: "", text: "" });

  // Held Bills state persisted in localStorage
  const [heldBills, setHeldBills] = useState(() => {
    try {
      const saved = localStorage.getItem("bilzet_held_bills");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Sync held bills to localStorage
  useEffect(() => {
    try {
      localStorage.setItem("bilzet_held_bills", JSON.stringify(heldBills));
    } catch (e) {
      console.warn("Failed to persist held bills to localStorage:", e);
    }
  }, [heldBills]);

  // Add Item modal form state
  const [itemForm, setItemForm] = useState({
    productId: "",
    name: "",
    hsn: "1904",
    quantity: 1,
    rate: 100,
    discount: 0,
    taxRate: 18,
  });

  const notify = (type, text) => {
    setNotification({ type, text });
    setTimeout(() => setNotification({ type: "", text: "" }), 4000);
  };

  const refreshCatalogAndCustomers = useCallback(() => {
    // Load active products from database
    productsApi
      .list({ limit: 150 })
      .then((res) => {
        const prods = res?.products || res?.data?.products || [];
        setAvailableProducts(prods);
      })
      .catch(() => setAvailableProducts([]));

    // Load customers for quick auto-fill
    customersApi
      .list({ limit: 100 })
      .then((res) => {
        const custs = res?.data?.customers || res?.customers || [];
        setAvailableCustomers(custs);
      })
      .catch(() => setAvailableCustomers([]));
  }, []);

  // Fetch paired mobile scanner devices
  const fetchPairedDevices = useCallback(async () => {
    try {
      const res = await scannerApi.getDevices();
      const devs = res?.devices || [];
      setPairedScannerDevices(devs);
      const activeDev = devs.find((d) => d.status === "ACTIVE");
      if (activeDev) {
        setActiveMobileScanner(activeDev);
        setMobileScannerStatus("connected");
      }
    } catch (_) { }
  }, []);

  useEffect(() => {
    fetchPairedDevices();
  }, [fetchPairedDevices]);

  // Real-time synchronization for products, customers, and Mobile Barcode Scanner
  useRealtimeSync(
    [
      "PRODUCT_CREATED",
      "PRODUCT_UPDATED",
      "STOCK_ADJUSTED",
      "CUSTOMER_CREATED",
      "CUSTOMER_UPDATED",
      "PURCHASE_CREATED",
      "BARCODE_SCANNED",
      "SCANNER_DEVICE_CONNECTED",
      "SCANNER_DEVICE_DISCONNECTED",
      "SCANNER_DEVICE_PAIRED",
      "SCANNER_DEVICE_REVOKED",
    ],
    (eventType, data) => {
      if (eventType === "BARCODE_SCANNED") {
        const rawCode = data?.barcode || (typeof data === "string" ? data : "");
        if (rawCode) {
          const normalized = rawCode.trim().toLowerCase();
          const matched = availableProducts.find((p) => {
            const pBarcode = (p.barcode || "").toLowerCase();
            const pSku = (p.sku || "").toLowerCase();
            const pCode = (p.code || "").toLowerCase();
            const pId = String(p.id || p._id || "").toLowerCase();
            return (
              pBarcode === normalized ||
              pSku === normalized ||
              pCode === normalized ||
              pId === normalized
            );
          });

          if (matched) {
            handleProductScanned(matched);
            notify("success", `[Mobile Scanner] Scanned "${matched.name}" (₹${matched.sellingPrice || matched.price || 0})`);
            setRecentMobileScans((prev) => [
              {
                barcode: rawCode,
                productName: matched.name,
                time: new Date().toISOString(),
              },
              ...prev.slice(0, 9),
            ]);
          } else {
            notify("info", `[Mobile Scanner] Barcode "${rawCode}" detected from mobile phone`);
            setRecentMobileScans((prev) => [
              {
                barcode: rawCode,
                productName: "Unregistered Barcode",
                time: new Date().toISOString(),
              },
              ...prev.slice(0, 9),
            ]);
          }
          setMobileScannerStatus("connected");
        }
      } else if (eventType === "SCANNER_DEVICE_CONNECTED") {
        setMobileScannerStatus("connected");
        if (data?.deviceName) {
          setActiveMobileScanner(data);
          notify("info", `Mobile Scanner "${data.deviceName}" connected!`);
        }
        fetchPairedDevices();
      } else if (eventType === "SCANNER_DEVICE_DISCONNECTED") {
        setMobileScannerStatus("disconnected");
      } else if (eventType === "SCANNER_DEVICE_PAIRED") {
        setMobileScannerStatus("connected");
        setActiveMobileScanner(data);
        notify("success", `Mobile device "${data?.deviceName || "Mobile"}" paired successfully!`);
        fetchPairedDevices();
      } else if (eventType === "SCANNER_DEVICE_REVOKED") {
        fetchPairedDevices();
        if (activeMobileScanner?.deviceId === data?.deviceId) {
          setActiveMobileScanner(null);
          setMobileScannerStatus("disconnected");
        }
      } else {
        refreshCatalogAndCustomers();
      }
    }
  );

  const handleRevokeScannerDevice = async (deviceId) => {
    try {
      await scannerApi.revokeDevice(deviceId);
      notify("success", "Mobile device authorization revoked permanently");
      fetchPairedDevices();
      if (activeMobileScanner?.deviceId === deviceId) {
        setActiveMobileScanner(null);
        setMobileScannerStatus("disconnected");
      }
    } catch (err) {
      notify("error", "Failed to revoke mobile device");
    }
  };

  const handleDisconnectScannerDevice = async (deviceId) => {
    try {
      const activeStoreId = localStorage.getItem("bilzet_active_store_id") || "default";
      await scannerApi.disconnect({ businessId: activeStoreId, deviceId });
      setMobileScannerStatus("disconnected");
      notify("info", "Mobile scanner disconnected for this session");
    } catch (_) { }
  };

  const normalizeShopSettings = useCallback((raw) => {
    if (!raw) return null;
    const { settings: nested, ...rest } = raw;
    const merged = nested ? { ...rest, ...nested } : rest;
    if (
      merged.invoiceTitle &&
      (merged.invoiceTitle.includes("TAX INVOICESUPER") ||
        merged.invoiceTitle.includes("SUPER TAX INVOICE"))
    ) {
      merged.invoiceTitle = "TAX INVOICE";
    }
    return merged;
  }, []);

  const revokePendingObjectUrl = useCallback((type) => {
    if (pendingObjectUrlsRef.current[type]) {
      try {
        URL.revokeObjectURL(pendingObjectUrlsRef.current[type]);
      } catch (_) {}
      pendingObjectUrlsRef.current[type] = null;
    }
  }, []);

  const clearPendingBrandingMedia = useCallback(() => {
    revokePendingObjectUrl("logo");
    revokePendingObjectUrl("signature");
    pendingFilesRef.current = { logo: null, signature: null };
  }, [revokePendingObjectUrl]);

  useEffect(() => {
    return () => {
      clearPendingBrandingMedia();
    };
  }, [clearPendingBrandingMedia]);

  const loadStoreShopSettings = useCallback(() => {
    const local = localStorage.getItem("bilzet_invoice_settings");
    if (local) {
      try {
        const parsed = normalizeShopSettings(JSON.parse(local));
        if (parsed) setShopSettings(parsed);
      } catch (_) {}
    }

    settingsApi
      .get()
      .then((res) => {
        const normalized = normalizeShopSettings(res);
        if (normalized) {
          setShopSettings(normalized);
          try {
            localStorage.setItem("bilzet_invoice_settings", JSON.stringify(normalized));
          } catch (_) {}
        }
      })
      .catch(() => {});
  }, [normalizeShopSettings]);

  useEffect(() => {
    loadStoreShopSettings();
    refreshCatalogAndCustomers();

    const handleStoreChanged = () => {
      clearPendingBrandingMedia();
      setDraftBranding(null);
      setActiveBrandingEditor(null);
      setBrandingError("");
      loadStoreShopSettings();
    };
    window.addEventListener("bilzet:store-changed", handleStoreChanged);
    return () => window.removeEventListener("bilzet:store-changed", handleStoreChanged);
  }, [loadStoreShopSettings, refreshCatalogAndCustomers, clearPendingBrandingMedia]);

  // Sync taxInclusive with shopSettings if configured
  useEffect(() => {
    if (shopSettings?.taxInclusive !== undefined) {
      setTaxInclusive(Boolean(shopSettings.taxInclusive));
    }
  }, [shopSettings]);

  const effectiveShopSettings = useMemo(
    () => (draftBranding ? { ...(shopSettings || {}), ...draftBranding } : shopSettings),
    [shopSettings, draftBranding]
  );

  const handleStartEditBranding = useCallback((section) => {
    setShowLivePreview(true);
    setBrandingError("");
    setActiveBrandingEditor(section);
  }, []);

  const handleUpdateDraftBranding = useCallback((patch) => {
    setBrandingError("");
    setDraftBranding((prev) => ({ ...(prev || {}), ...patch }));
  }, []);

  const handleSelectBrandingFile = useCallback((type, file) => {
    if (!file) return;
    setBrandingError("");
    if (file.size > 2 * 1024 * 1024) {
      const msg = `${type === "logo" ? "Business logo" : "Signature"} exceeds 2MB limit.`;
      setBrandingError(msg);
      notify("error", msg);
      return;
    }
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    const validExt = /\.(png|jpe?g|webp)$/i.test(file.name || "");
    if (!validTypes.includes(file.type) && !validExt) {
      const msg = "Invalid image format. Please upload a PNG, JPG/JPEG, or WebP image.";
      setBrandingError(msg);
      notify("error", msg);
      return;
    }

    revokePendingObjectUrl(type);
    const objectUrl = URL.createObjectURL(file);
    pendingObjectUrlsRef.current[type] = objectUrl;
    pendingFilesRef.current[type] = file;

    if (type === "logo") {
      setDraftBranding((prev) => ({ ...(prev || {}), logoUrl: objectUrl, showLogoOnInvoices: true }));
    } else {
      setDraftBranding((prev) => ({ ...(prev || {}), signatureUrl: objectUrl, showSignatureOnInvoices: true }));
    }
  }, [revokePendingObjectUrl]);

  const handleRemoveDraftBranding = useCallback((type) => {
    setBrandingError("");
    revokePendingObjectUrl(type);
    pendingFilesRef.current[type] = null;
    if (type === "logo") {
      setDraftBranding((prev) => ({ ...(prev || {}), logoUrl: "", showLogoOnInvoices: false }));
    } else {
      setDraftBranding((prev) => ({ ...(prev || {}), signatureUrl: "", showSignatureOnInvoices: false }));
    }
  }, [revokePendingObjectUrl]);

  const handleResetDraftBranding = useCallback(() => {
    setBrandingError("");
    setDraftBranding((prev) => ({
      ...(prev || {}),
      logoWidth: 120,
      logoHeight: 52,
      logoAlign: "left",
      logoLayout: "side",
      signatureWidth: 140,
      signatureHeight: 48,
      signatureAlign: "right",
      authorizedPerson: "",
      signatoryLabel: "Authorized Signatory",
    }));
  }, []);

  const handleCancelDraftBranding = useCallback(() => {
    clearPendingBrandingMedia();
    setBrandingError("");
    setDraftBranding(null);
    setActiveBrandingEditor(null);
  }, [clearPendingBrandingMedia]);

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Failed to read selected image file."));
      reader.readAsDataURL(file);
    });

  const handleSaveDraftBranding = useCallback(async () => {
    if (savingBranding) return;
    if (!draftBranding) {
      setActiveBrandingEditor(null);
      return;
    }
    setSavingBranding(true);
    setBrandingError("");
    try {
      let nextLogoUrl = draftBranding.logoUrl !== undefined ? draftBranding.logoUrl : (shopSettings?.logoUrl || "");
      let nextSignatureUrl = draftBranding.signatureUrl !== undefined ? draftBranding.signatureUrl : (shopSettings?.signatureUrl || "");

      if (pendingFilesRef.current.logo) {
        const fileData = await readFileAsDataUrl(pendingFilesRef.current.logo);
        const res = await settingsApi.uploadBranding({ type: "logo", fileData });
        if (!res?.url) throw new Error("Upload succeeded without returning a logo URL.");
        nextLogoUrl = res.url;
      } else if (draftBranding.logoUrl === "" && shopSettings?.logoUrl) {
        await settingsApi.removeBranding("logo");
      }

      if (pendingFilesRef.current.signature) {
        const fileData = await readFileAsDataUrl(pendingFilesRef.current.signature);
        const res = await settingsApi.uploadBranding({ type: "signature", fileData });
        if (!res?.url) throw new Error("Upload succeeded without returning a signature URL.");
        nextSignatureUrl = res.url;
      } else if (draftBranding.signatureUrl === "" && shopSettings?.signatureUrl) {
        await settingsApi.removeBranding("signature");
      }

      const updatedSettings = normalizeShopSettings({
        ...(shopSettings || {}),
        ...draftBranding,
        logoUrl: nextLogoUrl,
        signatureUrl: nextSignatureUrl,
      });

      await settingsApi.updateBrandingPreferences({
        showLogoOnInvoices: updatedSettings.showLogoOnInvoices,
        showSignatureOnInvoices: updatedSettings.showSignatureOnInvoices,
        logoWidth: updatedSettings.logoWidth,
        logoHeight: updatedSettings.logoHeight,
        logoAlign: updatedSettings.logoAlign,
        logoLayout: updatedSettings.logoLayout,
        signatureWidth: updatedSettings.signatureWidth,
        signatureHeight: updatedSettings.signatureHeight,
        signatureAlign: updatedSettings.signatureAlign,
        authorizedPerson: updatedSettings.authorizedPerson,
        signatoryLabel: updatedSettings.signatoryLabel,
      });
      localStorage.setItem("bilzet_invoice_settings", JSON.stringify(updatedSettings));
      clearPendingBrandingMedia();
      setShopSettings(updatedSettings);
      setDraftBranding(null);
      setActiveBrandingEditor(null);
      notify("success", "Invoice branding customization saved for this store.");
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || "Failed to save branding customization.";
      setBrandingError(msg);
      notify("error", msg);
    } finally {
      setSavingBranding(false);
    }
  }, [savingBranding, draftBranding, shopSettings, normalizeShopSettings, clearPendingBrandingMedia]);

  // Fetch sequential quotation number from backend (never generate random client fallback)
  const fetchNextQuotationNumber = useCallback(async () => {
    setQuotationSequenceError(null);
    try {
      const activeStoreId = localStorage.getItem("bilzet_active_store_id") || undefined;
      const res = await quotationsApi.getNextNumber({ businessId: activeStoreId });
      if (res?.quotationNumber) {
        setQuotationNumber(res.quotationNumber);
        return res.quotationNumber;
      }
      const msg = "Server did not return a valid quotation number.";
      setQuotationNumber("");
      setQuotationSequenceError(msg);
      return null;
    } catch (err) {
      const msg = apiError(err) || "Failed to fetch sequential quotation number from server.";
      setQuotationNumber("");
      setQuotationSequenceError(msg);
      return null;
    }
  }, []);

  useEffect(() => {
    fetchNextQuotationNumber();
  }, [fetchNextQuotationNumber]);

  // Helper: Populate quotation details into billing flow for conversion to tax invoice
  const applyQuotationForConversion = useCallback((quote) => {
    if (!quote) return;
    setDocumentType("invoice");
    setBillNumber(`INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    setBillDate(new Date().toISOString().split("T")[0]);
    setSourceQuotationId(quote.id || quote._id);
    setReferenceQuotationNumber(quote.quotationNumber);

    if (quote.customerName) setCustomerName(quote.customerName);
    if (quote.customerPhone) setMobileNumber(quote.customerPhone);
    if (quote.customerGstin) {
      setCustomerGstin(quote.customerGstin);
      setShowGstOptions(true);
      setSaleType("B2B — Registered Business");
    }
    if (quote.customerAddress) {
      setCustomerAddress(quote.customerAddress);
      setShowGstOptions(true);
    }
    if (quote.placeOfSupply) {
      const matchState = INDIAN_STATES.find((s) =>
        s.toLowerCase().includes(String(quote.placeOfSupply).toLowerCase())
      );
      if (matchState) setPlaceOfSupply(matchState);
    }

    if (Array.isArray(quote.items) && quote.items.length > 0) {
      setItems(
        quote.items.map((i, idx) => ({
          id: i.productId || i.id || `converted-item-${idx + 1}`,
          productId: i.productId || undefined,
          name: i.name || "Quoted Product",
          sku: i.sku || "",
          hsn: i.hsnCode || i.hsn || "1904",
          unit: i.unit || "piece",
          qty: Number(i.quantity !== undefined ? i.quantity : (i.qty || 1)),
          rate: Number(i.rate !== undefined ? i.rate : (i.price || i.unitPrice || 0)),
          discount: Number(i.discount || 0),
          gstRate: Number(i.gstRate !== undefined ? i.gstRate : 18),
          isTaxInclusive: Boolean(i.isTaxInclusive || i.pricingMethod === "INCLUSIVE"),
        }))
      );
    }

    notify(
      "success",
      `Quotation #${quote.quotationNumber} loaded for conversion into Invoice. Review details before issuing.`
    );
  }, []);

  // Helper: Populate quotation details into billing flow for editing
  const applyQuotationForEditing = useCallback((quote) => {
    if (!quote) return;
    setDocumentType("quotation");
    setEditingQuotationId(quote.id || quote._id);
    setQuotationNumber(quote.quotationNumber);
    if (quote.quotationDate) setBillDate(quote.quotationDate.split("T")[0]);
    if (quote.expiryDate) setQuotationValidityDate(quote.expiryDate.split("T")[0]);
    if (quote.status) setQuotationStatus(quote.status);
    if (quote.notes) setQuotationNotes(quote.notes);
    if (quote.terms) setQuotationTerms(quote.terms);

    if (quote.customerName) setCustomerName(quote.customerName);
    if (quote.customerPhone) setMobileNumber(quote.customerPhone);
    if (quote.customerGstin) {
      setCustomerGstin(quote.customerGstin);
      setShowGstOptions(true);
    }
    if (quote.customerAddress) {
      setCustomerAddress(quote.customerAddress);
      setShowGstOptions(true);
    }

    if (Array.isArray(quote.items) && quote.items.length > 0) {
      setItems(
        quote.items.map((i, idx) => ({
          id: i.productId || i.id || `edit-quote-item-${idx + 1}`,
          productId: i.productId || undefined,
          name: i.name || "Quoted Product",
          sku: i.sku || "",
          hsn: i.hsnCode || i.hsn || "1904",
          unit: i.unit || "piece",
          qty: Number(i.quantity !== undefined ? i.quantity : (i.qty || 1)),
          rate: Number(i.rate !== undefined ? i.rate : (i.price || i.unitPrice || 0)),
          discount: Number(i.discount || 0),
          gstRate: Number(i.gstRate !== undefined ? i.gstRate : 18),
          isTaxInclusive: Boolean(i.isTaxInclusive || i.pricingMethod === "INCLUSIVE"),
        }))
      );
    }

    notify("success", `Quotation #${quote.quotationNumber} loaded for editing.`);
  }, []);

  // Handle Quotation Conversion or Editing from Navigation State / Query Params
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const convertQuotationId = params.get("convertQuotation");
    const editQuotationId = params.get("editQuotation") || params.get("quotationId");
    const quoteToConvert = location.state?.quotationToConvert;
    const quoteToEdit = location.state?.editQuotation;
    const prefillCustomer = location.state?.customer;
    const prefillCustomerId = params.get("customerId");

    if (prefillCustomer) {
      handleCustomerSelect(prefillCustomer);
    } else if (prefillCustomerId && availableCustomers.length > 0) {
      const matched = availableCustomers.find(
        (c) => String(c.id || c._id) === String(prefillCustomerId)
      );
      if (matched) handleCustomerSelect(matched);
    }

    if (quoteToConvert) {
      applyQuotationForConversion(quoteToConvert);
    } else if (convertQuotationId) {
      quotationsApi
        .get(convertQuotationId)
        .then((res) => {
          const q = res?.quotation || res?.data?.quotation || res;
          if (q) applyQuotationForConversion(q);
        })
        .catch(() => { });
    } else if (quoteToEdit) {
      applyQuotationForEditing(quoteToEdit);
    } else if (editQuotationId) {
      quotationsApi
        .get(editQuotationId)
        .then((res) => {
          const q = res?.quotation || res?.data?.quotation || res;
          if (q) applyQuotationForEditing(q);
        })
        .catch(() => { });
    } else if (params.get("type") === "quotation") {
      setDocumentType("quotation");
    }
  }, [location.search, location.state, applyQuotationForConversion, applyQuotationForEditing]);

  // Document Type Switching handler
  const handleSwitchDocumentType = async (type) => {
    if (type === documentType) return;
    if (type === "quotation") {
      if (!quotationNumber) {
        await fetchNextQuotationNumber();
      }
      setDocumentType("quotation");
      notify("success", "Switched to Quotation mode.");
    } else {
      setDocumentType("invoice");
      notify("success", "Switched to Invoice mode.");
    }
  };

  // Product-wise GST and Taxable value calculations using shared taxCalculation service
  const calculatedItems = useMemo(() => {
    return items.map((i) => {
      const rate = Number(i.rate || 0);
      const qty = Number(i.qty || 1);
      // Support both item.discountPercent and item.discount
      const discount =
        i.discountPercent !== undefined
          ? Number(((rate * qty * Number(i.discountPercent)) / 100).toFixed(2))
          : Number(i.discount || 0);
      const gstRate = Number(i.gst !== undefined ? i.gst : (i.gstRate || 0));
      const isItemInclusive =
        i.isTaxInclusive !== undefined ? Boolean(i.isTaxInclusive) : taxInclusive;

      const taxResult = calculateLineItemTax({
        rate,
        qty,
        discount,
        gstRate,
        isTaxInclusive: isItemInclusive,
        placeOfSupply,
      });

      return {
        ...i,
        discount,
        taxable: taxResult.taxable,
        tax: taxResult.tax,
        total: taxResult.total,
        cgst: taxResult.cgst,
        sgst: taxResult.sgst,
        igst: taxResult.igst,
        isTaxInclusive: isItemInclusive,
      };
    });
  }, [items, taxInclusive, placeOfSupply]);

  const subtotal = useMemo(
    () => Number(calculatedItems.reduce((acc, i) => acc + i.taxable, 0).toFixed(2)),
    [calculatedItems]
  );
  const taxAmount = useMemo(
    () => Number(calculatedItems.reduce((acc, i) => acc + i.tax, 0).toFixed(2)),
    [calculatedItems]
  );
  const totalDiscount = useMemo(
    () => Number(calculatedItems.reduce((acc, i) => acc + Number(i.discount || 0), 0).toFixed(2)),
    [calculatedItems]
  );

  const rawGrandTotal = Number((subtotal + taxAmount).toFixed(2));
  // Financial rounding preserved without exposing the UI toggle
  const roundOff = Number((Math.round(rawGrandTotal) - rawGrandTotal).toFixed(2));
  const grandTotal = Math.round(rawGrandTotal);

  // Inter-state GST calculation (Place of Supply check)
  const isInterState = useMemo(() => {
    const supplyCode = placeOfSupply.split(" - ")[0]?.trim();
    const shopStateCode =
      shopSettings?.stateCode || (shopSettings?.state?.includes("Tamil Nadu") ? "33" : "33");
    return supplyCode !== shopStateCode && supplyCode !== "33";
  }, [placeOfSupply, shopSettings]);

  const cgst = isInterState ? 0 : Number((taxAmount / 2).toFixed(2));
  const sgst = isInterState ? 0 : Number((taxAmount / 2).toFixed(2));
  const igst = isInterState ? taxAmount : 0;

  // Tender balances
  const changeDue = Math.max(0, Number(amountReceived || 0) - grandTotal);
  const balanceDue = Math.max(0, grandTotal - Number(amountReceived || 0));

  // Sync amount received with grandTotal when Paid
  useEffect(() => {
    if (paymentStatus === "Paid") {
      setAmountReceived(grandTotal);
    }
  }, [grandTotal, paymentStatus]);

  // Reset bill state helper
  const resetBillState = () => {
    setBillNumber(`INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    setBillDate(new Date().toISOString().split("T")[0]);
    setCustomerName("");
    setMobileNumber("");
    setCustomerGstin("");
    setCustomerAddress("");
    setItems([]);
    setPaymentMode("Cash");
    setPaymentStatus("Paid");
    setAmountReceived(0);
    setProductSearchQuery("");
  };

  // Start New Bill Handler with protection against unsaved work
  const handleStartNewBill = (showNotify = true) => {
    if (items.length > 0) {
      const confirmDiscard = window.confirm(
        "Current bill has active items. Discard current bill and start a fresh new bill?"
      );
      if (!confirmDiscard) return;
    }
    resetBillState();
    if (showNotify) {
      notify("success", "Fresh new tax bill started! Ready for items.");
    }
  };

  // Customer Autofill
  const handleCreateNewCustomer = async (e) => {
    e.preventDefault();
    const cleanName = newCustomerForm.name.trim();
    if (!cleanName) {
      notify("error", "Customer name is required.");
      return;
    }
    setSavingNewCustomer(true);
    try {
      const payload = {
        name: cleanName,
        phone: newCustomerForm.phone.trim() || undefined,
        gstin: newCustomerForm.gstin.trim().toUpperCase() || undefined,
        address: newCustomerForm.address.trim() || undefined,
        state: placeOfSupply.includes(" - ") ? placeOfSupply.split(" - ")[1] : placeOfSupply,
      };
      const res = await customersApi.create(payload);
      const created = res?.customer || res?.data?.customer || res?.data || payload;
      setAvailableCustomers((prev) => [created, ...prev]);
      handleCustomerSelect(created);
      setShowNewCustomerModal(false);
      setNewCustomerForm({ name: "", phone: "", gstin: "", address: "" });
      notify("success", `Customer "${created.name}" created and selected.`);
    } catch (err) {
      notify("error", err?.response?.data?.message || err?.message || "Failed to create customer.");
    } finally {
      setSavingNewCustomer(false);
    }
  };

  const handleCustomerSelect = (cust) => {
    setCustomerName(cust.name || "");
    if (cust.phone) setMobileNumber(cust.phone);
    if (cust.gstin) {
      setCustomerGstin(cust.gstin);
      setShowGstOptions(true);
      setSaleType("B2B — Registered Business");
    }
    if (cust.address) {
      setCustomerAddress(cust.address);
      setShowGstOptions(true);
    }
    if (cust.state) {
      const matchState = INDIAN_STATES.find((s) =>
        s.toLowerCase().includes(cust.state.toLowerCase())
      );
      if (matchState) setPlaceOfSupply(matchState);
    }
  };

  // Add Item to Bill (Manual or Catalog Modal)
  const handleOpenAddItem = () => {
    if (availableProducts.length > 0) {
      const first = availableProducts[0];
      setItemForm({
        productId: first.id || first._id,
        name: first.name,
        sku: first.sku || "",
        hsn: first.hsn || first.hsnCode || "1904",
        unit: first.unit || "piece",
        quantity: 1,
        rate: Number(first.sellingPrice || 0),
        discount: 0,
        taxRate: Number(first.gstRate || 18),
        isTaxInclusive: Boolean(first.isTaxInclusive || first.pricingMethod === "INCLUSIVE"),
        stock: first.stock,
      });
    } else {
      setItemForm({
        productId: "",
        name: "",
        sku: "",
        hsn: "1904",
        unit: "piece",
        quantity: 1,
        rate: 100,
        discount: 0,
        taxRate: 18,
        isTaxInclusive: false,
        stock: 999,
      });
    }
    setShowAddItemModal(true);
  };

  const handleProductSelectChange = (id) => {
    const prod = availableProducts.find((p) => (p.id || p._id) === id);
    if (prod) {
      setItemForm({
        ...itemForm,
        productId: id,
        name: prod.name,
        sku: prod.sku || "",
        hsn: prod.hsn || prod.hsnCode || "1904",
        unit: prod.unit || "piece",
        rate: Number(prod.sellingPrice || 0),
        taxRate: Number(prod.gstRate || 18),
        isTaxInclusive: Boolean(prod.isTaxInclusive || prod.pricingMethod === "INCLUSIVE"),
        stock: prod.stock,
      });
    }
  };

  const handleSubmitAddItem = (e) => {
    e.preventDefault();
    if (!itemForm.name.trim()) {
      notify("error", "Please provide a valid product or item name.");
      return;
    }
    const parsedQty = parseFloat(itemForm.quantity);
    if (isNaN(parsedQty) || parsedQty <= 0) {
      notify("error", "Quantity must be greater than 0.");
      return;
    }

    const newItem = {
      id: itemForm.productId || `custom-${Date.now()}`,
      productId: itemForm.productId || undefined,
      name: itemForm.name.trim(),
      sku: itemForm.sku || undefined,
      hsn: itemForm.hsn || "1904",
      unit: itemForm.unit || "piece",
      qty: parsedQty,
      rate: Math.max(0, parseFloat(itemForm.rate) || 0),
      discount: Math.max(0, parseFloat(itemForm.discount) || 0),
      gst: Math.max(0, parseFloat(itemForm.taxRate) || 0),
      gstRate: Math.max(0, parseFloat(itemForm.taxRate) || 0),
      isTaxInclusive: itemForm.isTaxInclusive !== undefined ? Boolean(itemForm.isTaxInclusive) : taxInclusive,
      stock: itemForm.stock,
    };

    setItems((prev) => [...prev, newItem]);
    setShowAddItemModal(false);
    notify("success", `Added "${newItem.name}" to bill!`);
  };

  // Barcode Scanner & Quick Catalog Add Integration
  const handleProductScanned = (product) => {
    if (!product) return { success: false, reason: "Invalid product scanned" };
    const prodId = product.id || product._id;
    const isStockManaged = product.stock !== undefined && product.stock !== null;
    const currentItems = itemsRef.current || [];

    const existingIndex = currentItems.findIndex(
      (i) =>
        (prodId && i.productId === prodId) ||
        (product.barcode && String(i.barcode || "").trim() === String(product.barcode).trim()) ||
        (product.sku && String(i.sku || "").trim().toUpperCase() === String(product.sku).trim().toUpperCase())
    );

    if (existingIndex >= 0) {
      const nextQty = currentItems[existingIndex].qty + 1;
      if (isStockManaged && nextQty > Number(product.stock)) {
        notify("warning", `Insufficient stock for "${product.name}". Only ${product.stock} available in inventory.`);
        return { success: false, reason: `Insufficient stock! Only ${product.stock} available.` };
      }
      const nextItems = [...currentItems];
      nextItems[existingIndex] = {
        ...nextItems[existingIndex],
        qty: nextQty,
      };
      itemsRef.current = nextItems;
      setItems(nextItems);
      notify("success", `Increased "${product.name}" quantity to ${nextQty}!`);
      return { success: true, qty: nextQty, product };
    }

    if (isStockManaged && Number(product.stock) <= 0) {
      notify("warning", `Cannot add "${product.name}". Product is currently out of stock.`);
      return { success: false, reason: `Cannot add "${product.name}". Out of stock.` };
    }

    const newItem = {
      id: prodId || `scan-${Date.now()}`,
      productId: prodId,
      name: product.name,
      barcode: product.barcode,
      sku: product.sku || product.code,
      hsn: product.hsn || product.hsnCode || "1904",
      unit: product.unit || "piece",
      qty: 1,
      rate: Number(product.sellingPrice ?? product.price ?? 0),
      discount: 0,
      gst: Number(product.gstRate ?? 18),
      isTaxInclusive: Boolean(product.isTaxInclusive ?? product.pricingMethod === "INCLUSIVE"),
      stock: product.stock,
    };

    const nextItems = [...currentItems, newItem];
    itemsRef.current = nextItems;
    setItems(nextItems);
    notify("success", `Added "${product.name}" (₹${newItem.rate}) to bill!`);
    return { success: true, qty: 1, product };
  };

  // Register Unknown Barcode as New Product Workflow (keeps scanner open, saves to DB, and adds to active invoice)
  const handleRegisterNewProduct = (scannedBarcode) => {
    setQuickAddBarcode(String(scannedBarcode || "").trim());
    setShowQuickAddModal(true);
    notify("info", `Product not found for barcode "${scannedBarcode}". Enter details to save and add to bill.`);
  };

  // Filter products for the inline toolbar search
  const filteredProducts = useMemo(() => {
    if (!productSearchQuery.trim()) return [];
    const query = productSearchQuery.toLowerCase();
    return availableProducts
      .filter((p) => {
        const nameMatch = p.name?.toLowerCase().includes(query);
        const skuMatch = p.sku?.toLowerCase().includes(query);
        const barcodeMatch = p.barcode?.toLowerCase().includes(query);
        const hsnMatch = p.hsn?.toLowerCase().includes(query);
        return nameMatch || skuMatch || barcodeMatch || hsnMatch;
      })
      .slice(0, 8);
  }, [productSearchQuery, availableProducts]);

  // Hold Bill Handler
  const handleHoldBill = () => {
    if (items.length === 0) {
      notify("error", "Cannot hold an empty bill. Please add at least one item first.");
      return;
    }

    const newHeldBill = {
      id: `HOLD-${Date.now()}`,
      heldAt: new Date().toISOString(),
      billNumber,
      billDate,
      customerName: customerName.trim(),
      mobileNumber: mobileNumber.trim(),
      customerGstin: customerGstin.trim(),
      customerAddress: customerAddress.trim(),
      saleType,
      placeOfSupply,
      items: JSON.parse(JSON.stringify(items)),
      subtotal,
      taxAmount,
      totalDiscount,
      grandTotal,
      paymentMode,
      paymentStatus,
      amountReceived,
    };

    setHeldBills((prev) => [newHeldBill, ...prev]);
    resetBillState();

    notify(
      "success",
      `Bill #${newHeldBill.billNumber} for "${newHeldBill.customerName || "Walk-in"}" put on hold! Ready for next customer.`
    );
  };

  // Resume Held Bill
  const handleResumeHeldBill = (heldBill) => {
    if (!heldBill) return;

    if (items.length > 0) {
      const confirmOverwrite = window.confirm(
        "Current bill has active items. Discard current bill and resume this parked bill?"
      );
      if (!confirmOverwrite) return;
    }

    setBillNumber(
      heldBill.billNumber ||
      `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
    );
    setBillDate(heldBill.billDate || new Date().toISOString().split("T")[0]);
    setCustomerName(heldBill.customerName || "");
    setMobileNumber(heldBill.mobileNumber || "");
    setCustomerGstin(heldBill.customerGstin || "");
    setCustomerAddress(heldBill.customerAddress || "");
    setSaleType(heldBill.saleType || "B2C — Retail Customer");
    setPlaceOfSupply(heldBill.placeOfSupply || "33 - Tamil Nadu");
    setItems(heldBill.items || []);
    setPaymentMode(heldBill.paymentMode || "Cash");
    setPaymentStatus(heldBill.paymentStatus || "Paid");
    setAmountReceived(heldBill.amountReceived || 0);

    setHeldBills((prev) => prev.filter((b) => b.id !== heldBill.id));
    setShowHeldBillsModal(false);

    notify(
      "success",
      `Resumed bill #${heldBill.billNumber} for "${heldBill.customerName || "Walk-in"}".`
    );
  };

  const handleDeleteHeldBill = (heldBillId) => {
    setHeldBills((prev) => prev.filter((b) => b.id !== heldBillId));
    notify("success", "Held bill removed from storage.");
  };

  const handleClearAllHeld = () => {
    if (window.confirm("Are you sure you want to discard all held bills?")) {
      setHeldBills([]);
      notify("success", "All held bills cleared.");
    }
  };

  const handleRemoveItem = (idx) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  // Quick Payment Buttons
  const handleQuickPayment = (mode, status) => {
    setPaymentMode(mode);
    setPaymentStatus(status);
    if (status === "Paid") {
      setAmountReceived(grandTotal);
    } else {
      setAmountReceived(0);
    }
  };

  // Helper to build complete invoice/quotation snapshot for live preview and printing
  const generateCurrentInvoiceSnapshot = () => ({
    documentType,
    type: documentType,
    isQuotation: documentType === "quotation",
    invoiceNumber: documentType === "quotation" ? quotationNumber : billNumber,
    billNumber: documentType === "quotation" ? quotationNumber : billNumber,
    quotationNumber: documentType === "quotation" ? quotationNumber : (referenceQuotationNumber || null),
    createdAt: billDate,
    date: billDate,
    quotationDate: billDate,
    expiryDate: quotationValidityDate,
    validUntil: quotationValidityDate,
    status: documentType === "quotation" ? quotationStatus : "COMPLETED",
    notes: documentType === "quotation" ? quotationNotes : (shopSettings?.notes || undefined),
    terms: documentType === "quotation" ? quotationTerms : (shopSettings?.terms || undefined),
    saleType,
    placeOfSupply,
    paymentStatus: documentType === "quotation" ? quotationStatus : paymentStatus,
    paymentMethod: paymentMode,
    customer: {
      name: customerName || (documentType === "quotation" ? "Prospective Customer" : "Walk-in Retail Customer"),
      phone: mobileNumber || "+91 98000 00000",
      address: customerAddress || (documentType === "quotation" ? "" : "Counter Sale / Walk-in Customer"),
      gstin: customerGstin || "",
      state: placeOfSupply.split(" - ")[1] || "Tamil Nadu",
      stateCode: placeOfSupply.split(" - ")[0] || "33",
    },
    items: calculatedItems.map((i, idx) => ({
      name: i.name,
      code: i.code || i.sku || `PRD-${idx + 1}`,
      hsn: i.hsn || "1904",
      hsnCode: i.hsn || "1904",
      qty: i.qty,
      quantity: i.qty,
      unit: i.unit || "piece",
      rate: i.rate,
      discount: i.discount || 0,
      gst: i.gst !== undefined ? i.gst : (i.gstRate || 0),
      gstRate: i.gst !== undefined ? i.gst : (i.gstRate || 0),
      taxable: i.taxable,
      taxableAmount: i.taxable,
      taxAmt: i.tax,
      taxAmount: i.tax,
      total: i.total,
      isTaxInclusive: i.isTaxInclusive,
      pricingMethod: i.isTaxInclusive ? "INCLUSIVE" : "EXCLUSIVE",
    })),
    subtotal,
    discountTotal: totalDiscount,
    taxTotal: taxAmount,
    roundOff: documentType === "quotation" ? 0 : roundOff,
    grandTotal: documentType === "quotation" ? Number(grandTotal.toFixed(2)) : grandTotal,
    cgst,
    sgst,
    igst,
    paidAmount: documentType === "quotation" ? 0 : (paymentStatus === "Paid" ? grandTotal : amountReceived),
    received: documentType === "quotation" ? 0 : (paymentStatus === "Paid" ? grandTotal : amountReceived),
    balanceDue: documentType === "quotation" ? 0 : balanceDue,
    changeDue: documentType === "quotation" ? 0 : changeDue,
    taxInclusive,
    pricingMethod: taxInclusive ? "INCLUSIVE" : "EXCLUSIVE",
  });

  // Save Bill & Complete Sale (Invoice Workflow)
  const autoSendInvoiceToWhatsApp = async ({ invoiceId, invoiceNumber, customerPhone }) => {
    const cleanPhone = String(customerPhone || "").trim();
    if (!invoiceId || cleanPhone.length < 6) {
      return;
    }

    try {
      const statusRes = await whatsappApi.getStatus();
      if (!statusRes?.connected || statusRes?.status !== "CONNECTED") {
        notify(
          "error",
          `Invoice ${invoiceNumber} saved, but WhatsApp is not connected. Connect WhatsApp to auto-send.`
        );
        return;
      }

      await whatsappApi.sendInvoice({
        invoiceId,
        customerPhone: cleanPhone,
      });
      notify("success", `Invoice ${invoiceNumber} saved & sent to WhatsApp (${cleanPhone})!`);
    } catch (err) {
      const waErr = err?.response?.data?.message || err?.message || "Failed to send WhatsApp message.";
      notify("error", `Invoice ${invoiceNumber} saved, but WhatsApp send failed: ${waErr}`);
    }
  };

  const handleSaveBill = async (openPrintModal = false, { skipReset = false, showPostActions = false } = {}) => {
    if (billCredits && !billCredits.isUnlimited && billCredits.totalRemaining <= 0) {
      notify(
        "error",
        "You have reached the Free plan limit of 100 bills. Upgrade to Pro for unlimited bills or purchase a 500-bill pack."
      );
      return;
    }

    if (items.length === 0) {
      notify("error", "Please add at least one item to the bill before saving.");
      return;
    }

    if (savingBillRef.current || savingBill) return;

    savingBillRef.current = true;
    setSavingBill(true);
    try {
      const activeStoreId = localStorage.getItem("bilzet_active_store_id") || undefined;
      const billPayload = {
        invoiceNumber: billNumber,
        invoiceDate: billDate,
        businessId: activeStoreId,
        customerName: customerName.trim() || "Walk-in Retail Customer",
        customerPhone: mobileNumber.trim() || undefined,
        customerAddress: customerAddress || undefined,
        customerGstin: customerGstin || undefined,
        saleType,
        taxInclusive,
        pricingMethod: taxInclusive ? "INCLUSIVE" : "EXCLUSIVE",
        enableRoundOff: true,
        roundOff,
        quotationId: sourceQuotationId || undefined,
        referenceQuotationNumber: referenceQuotationNumber || undefined,
        items: calculatedItems.map((i) => ({
          productId: i.productId || undefined,
          name: i.name,
          sku: i.sku || i.code || undefined,
          hsn: i.hsn || "1904",
          hsnCode: i.hsn || "1904",
          quantity: i.qty,
          rate: i.rate,
          discount: i.discount || 0,
          gstRate: i.gst !== undefined ? i.gst : (i.gstRate || 18),
          isTaxInclusive: i.isTaxInclusive,
          pricingMethod: i.isTaxInclusive ? "INCLUSIVE" : "EXCLUSIVE",
        })),
        subtotal,
        taxTotal: taxAmount,
        grandTotal,
        paidAmount: Number(amountReceived || 0),
        paymentMethod: paymentMode.toUpperCase(),
        paymentStatus: paymentStatus.toUpperCase(),
      };

      const createdRes = await salesApi.create(billPayload);
      const createdSale = createdRes?.sale || createdRes?.data?.sale || createdRes;
      const finalInvoiceNumber = createdSale?.invoiceNumber || billNumber;

      if (createdSale?.customer) {
        setAvailableCustomers((prev) => {
          const cid = createdSale.customer.id || createdSale.customer._id;
          if (!cid || prev.some((c) => (c.id || c._id) === cid)) return prev;
          return [createdSale.customer, ...prev];
        });
      }
      window.dispatchEvent(new CustomEvent("bilzet:customer-changed"));
      window.dispatchEvent(new CustomEvent("bilzet:sale-created", { detail: createdSale }));

      const invoiceData = {
        ...generateCurrentInvoiceSnapshot(),
        id: createdSale?.id || createdSale?._id,
        _id: createdSale?.id || createdSale?._id,
        invoiceNumber: finalInvoiceNumber,
        persisted: true,
      };

      const msg = sourceQuotationId
        ? `Quotation #${referenceQuotationNumber} converted to Official Invoice #${finalInvoiceNumber}!`
        : `Invoice ${finalInvoiceNumber} permanently saved in database!`;

      notify("success", msg);
      subscriptionApi.getBillCredits().then(setBillCredits).catch(() => { });

      setSourceQuotationId(null);
      setReferenceQuotationNumber(null);

      if (openPrintModal) {
        setCompletedInvoice(invoiceData);
        setShowInvoiceModal(true);
        autoSendInvoiceToWhatsApp({
          invoiceId: invoiceData.id,
          invoiceNumber: finalInvoiceNumber,
          customerPhone: mobileNumber,
        });
      } else if (showPostActions) {
        setCompletedInvoice(invoiceData);
        setShowPostBillModal(true);
        autoSendInvoiceToWhatsApp({
          invoiceId: invoiceData.id,
          invoiceNumber: finalInvoiceNumber,
          customerPhone: mobileNumber,
        });
      } else if (skipReset) {
        setCompletedInvoice(invoiceData);
      } else {
        handleStartNewBill(false);
      }
      return invoiceData;
    } catch (err) {
      notify("error", err?.response?.data?.message || err?.message || "Failed to save invoice");
      return null;
    } finally {
      savingBillRef.current = false;
      setSavingBill(false);
    }
  };

  // Save Quotation (Quotation Workflow — Never deducts stock or creates final invoice)
  const handleSaveQuotation = async (action = "modal") => {
    if (!customerName.trim()) {
      notify("error", "Please enter customer name for the quotation.");
      if (customerSectionRef.current) {
        customerSectionRef.current.scrollIntoView({ behavior: "smooth" });
      }
      return;
    }

    if (items.length === 0) {
      notify("error", "Please add at least one item to the quotation before saving.");
      return;
    }

    if (savingBillRef.current || savingBill) return;
    savingBillRef.current = true;
    setSavingBill(true);

    try {
      let activeQuotationNumber = quotationNumber;
      if (!editingQuotationId && !activeQuotationNumber) {
        activeQuotationNumber = await fetchNextQuotationNumber();
        if (!activeQuotationNumber) {
          const msg = quotationSequenceError || "Unable to generate quotation number from server. Please retry.";
          notify("error", msg);
          setSaving(false);
          return;
        }
      }
      const activeStoreId = localStorage.getItem("bilzet_active_store_id") || undefined;
      const quotationPayload = {
        quotationNumber: activeQuotationNumber,
        quotationDate: billDate,
        expiryDate: quotationValidityDate,
        businessId: activeStoreId,
        status: quotationStatus,
        customerName: customerName.trim(),
        customerPhone: mobileNumber.trim() || undefined,
        customerAddress: customerAddress || undefined,
        customerGstin: customerGstin || undefined,
        notes: quotationNotes,
        terms: quotationTerms,
        taxInclusive,
        items: calculatedItems.map((i) => ({
          productId: i.productId || undefined,
          name: i.name,
          sku: i.sku || i.code || undefined,
          hsn: i.hsn || "1904",
          hsnCode: i.hsn || "1904",
          unit: i.unit || "piece",
          quantity: i.qty,
          rate: i.rate,
          discount: i.discount || 0,
          gstRate: i.gst !== undefined ? i.gst : (i.gstRate || 18),
          isTaxInclusive: i.isTaxInclusive,
          pricingMethod: i.isTaxInclusive ? "INCLUSIVE" : "EXCLUSIVE",
        })),
        subtotal,
        discountTotal: totalDiscount,
        taxTotal: taxAmount,
        grandTotal,
      };

      let savedQuote;
      if (editingQuotationId) {
        const res = await quotationsApi.update(editingQuotationId, quotationPayload);
        savedQuote = res?.quotation || res?.data?.quotation || res;
        notify("success", `Quotation #${quotationNumber} updated successfully!`);
      } else {
        const res = await quotationsApi.create(quotationPayload);
        savedQuote = res?.quotation || res?.data?.quotation || res;
        notify("success", `Quotation #${quotationNumber} saved successfully!`);
      }

      setSavedQuotationRecord(savedQuote);
      const snapshot = {
        ...generateCurrentInvoiceSnapshot(),
        id: savedQuote?.id || savedQuote?._id,
        _id: savedQuote?.id || savedQuote?._id,
      };
      setCompletedInvoice(snapshot);

      if (action === "print") {
        setShowInvoiceModal(true);
      } else {
        setShowQuotationActionsModal(true);
      }
    } catch (err) {
      notify("error", err?.response?.data?.message || err?.message || "Failed to save quotation");
    } finally {
      savingBillRef.current = false;
      setSavingBill(false);
    }
  };

  // Convert loaded quotation into an official invoice with review
  const handleConvertLoadedQuotationToInvoice = (quote) => {
    const q = quote || savedQuotationRecord;
    if (!q) return;

    setDocumentType("invoice");
    setBillNumber(`INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    setBillDate(new Date().toISOString().split("T")[0]);
    setSourceQuotationId(q.id || q._id);
    setReferenceQuotationNumber(q.quotationNumber);
    setEditingQuotationId(null);

    notify(
      "success",
      `Quotation #${q.quotationNumber} converted to Invoice mode! Review details below and click 'Save & Print Invoice' to finalize.`
    );
  };

  // Share Quotation via WhatsApp (Generates & Attaches Official Billing Theme PDF)
  const handleShareQuotation = (quote) => {
    const q = quote || savedQuotationRecord;
    if (q) {
      setShareQuotationTarget({
        ...q,
        isQuotation: true,
      });
    } else {
      setShareQuotationTarget({
        quotationNumber: quotationNumber || `QUO-${new Date().getFullYear()}-0001`,
        quotationDate: quotationDate || billDate || new Date().toISOString(),
        validUntil: quotationValidityDate,
        status: quotationStatus || "DRAFT",
        customerName: customerName || "Valued Customer",
        customerPhone: mobileNumber,
        customerGstin: customerGstin,
        customerAddress: customerAddress,
        items: calculatedItems.length > 0 ? calculatedItems : items,
        subtotal,
        taxAmount,
        grandTotal,
        roundOff,
        terms: quotationTerms,
        isQuotation: true,
      });
    }
  };

  // Global Billing Shortcuts: Ctrl+S to save draft/bill, F2 for new bill, F4 for hold bill
  useEffect(() => {
    const handleBillingShortcuts = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        if (documentType === "quotation") {
          handleSaveQuotation("modal");
        } else {
          handleSaveBill(false);
        }
      } else if (e.key === "F2") {
        e.preventDefault();
        handleStartNewBill(true);
      } else if (e.key === "F4") {
        e.preventDefault();
        if (documentType === "invoice") {
          handleHoldBill();
        }
      }
    };
    window.addEventListener("keydown", handleBillingShortcuts);
    return () => window.removeEventListener("keydown", handleBillingShortcuts);
  }, [items, savingBill, documentType, quotationNumber, billNumber, billDate, customerName, mobileNumber, customerAddress, customerGstin, saleType, taxInclusive, roundOff, calculatedItems, subtotal, taxAmount, grandTotal, amountReceived, paymentMode, paymentStatus]);

  return (
    <>
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          POS SCREEN — MONOCHROME + NEON MINT FINTECH UI
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="pos-screen bg-[var(--canvas)] text-[var(--text-heading)] p-1 sm:p-2 space-y-3 font-sans antialiased">
        {/* ── 1. POS Page Header ── */}
        <header className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] flex items-center justify-center shrink-0">
              {documentType === "quotation" ? (
                <FileSpreadsheet size={18} strokeWidth={2} />
              ) : (
                <Receipt size={18} strokeWidth={2} />
              )}
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-[var(--text-heading)] tracking-tight leading-tight">
                {documentType === "quotation" ? "Create Quotation" : "New Bill"}
              </h1>
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] mt-0.5">
                <span className="font-medium text-[var(--text-heading)]">
                  {documentType === "quotation"
                    ? `Quotation #${quotationNumber}`
                    : `Invoice #${billNumber}`}
                </span>
                <span>&bull;</span>
                <span>Date: {billDate}</span>
                {documentType === "quotation" && (
                  <>
                    <span>&bull;</span>
                    <span>Valid Until: {quotationValidityDate}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Header Controls: Invoice/Quotation Toggle, Held Bills, Scan Barcode */}
          <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
            <div className="inline-flex p-1 bg-[var(--canvas)] rounded-[var(--radius-control)] border border-[var(--border)]">
              <button
                type="button"
                id="doc-type-invoice-btn"
                onClick={() => handleSwitchDocumentType("invoice")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-semibold transition cursor-pointer ${
                  documentType === "invoice"
                    ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
                }`}
              >
                <Receipt size={13} />
                <span>Invoice</span>
              </button>
              <button
                type="button"
                id="doc-type-quotation-btn"
                onClick={() => handleSwitchDocumentType("quotation")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-semibold transition cursor-pointer ${
                  documentType === "quotation"
                    ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
                }`}
              >
                <FileSpreadsheet size={13} />
                <span>Quotation</span>
              </button>
            </div>

            {documentType === "invoice" && (
              <LiquidButton
                variant="secondary"
                type="button"
                onClick={() => setShowHeldBillsModal(true)}
                title="View & Resume Held Bills"
              >
                <Clock size={14} className="text-[var(--text-secondary)]" />
                <span>Held Bills</span>
                {heldBills.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[var(--light-green)] text-[var(--brand-green-text)] border border-[var(--light-green-border)] text-[10px] font-bold">
                    {heldBills.length}
                  </span>
                )}
              </LiquidButton>
            )}

            <LiquidButton
              variant="secondary"
              type="button"
              onClick={() => setShowBarcodeScanner(true)}
              title="Scan product barcode with device camera"
            >
              <Scan size={14} className="text-[var(--text-heading)]" />
              <span>Scan Barcode</span>
            </LiquidButton>
          </div>
        </header>

        {/* Quotation Conversion Banner */}
        {sourceQuotationId && documentType === "invoice" && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--canvas)] text-[var(--text-heading)] text-xs animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[var(--ink)] animate-pulse" />
              <span>
                <strong>Converting Quotation #{referenceQuotationNumber} into Tax Invoice.</strong> Customer details and items are pre-filled below. Review and edit any items or prices, then click <em>Save &amp; Print Invoice</em> to issue the invoice.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSourceQuotationId(null);
                setReferenceQuotationNumber(null);
                notify("info", "Disconnected quotation conversion reference.");
              }}
              className="text-[var(--text-heading)] hover:underline font-bold text-[11px] cursor-pointer"
            >
              Cancel Conversion Link
            </button>
          </div>
        )}

        {/* Free Plan Bill Credits Quota Banner */}
        {billCredits && !billCredits.isUnlimited && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-1.5 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface)] text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[var(--text-heading)]">Free Bill Allowance:</span>
              <span className={`font-medium ${billCredits.totalRemaining <= 10 ? 'text-[var(--text-heading)] font-bold' : 'text-[var(--text-secondary)]'}`}>
                {billCredits.totalRemaining} bills remaining ({billCredits.includedRemaining}/100 included{billCredits.purchasedRemaining > 0 ? ` + ${billCredits.purchasedRemaining} extra pack` : ''})
              </span>
              {billCredits.totalRemaining <= 0 && (
                <span className="text-[10px] font-bold text-[var(--text-heading)] ml-1">
                  Allowance Exhausted
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => nav("/plans?buyPack=true")}
                className="font-semibold text-[var(--text-heading)] hover:underline cursor-pointer"
              >
                + Buy 500-Bill Pack (₹299)
              </button>
              <LiquidButton variant="primary"
                type="button"
                onClick={() => nav("/plans?tier=PRO")}
                
              > Upgrade to Pro (Unlimited) &rarr; </LiquidButton>
            </div>
          </div>
        )}

        {/* Notifications Banner / Floating Toast */}
        {notification.text && (
          <div
            role="status"
            className={`fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-[var(--radius-panel)] text-xs font-medium flex items-center justify-between gap-3 shadow-lg ${notification.type === "success"
              ? "bg-[#EAF7F0] border border-[#16A34A]/30 text-[#111111]"
              : "bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]"
              }`}
          >
            <div className="flex items-center gap-2">
              {notification.type === "success" ? (
                <CheckCircle2 size={16} className="text-[#16A34A] shrink-0" />
              ) : (
                <AlertTriangle size={16} className="text-[#DC2626] shrink-0" />
              )}
              <span>{notification.text}</span>
            </div>
            {notification.type === "success" && (
              <button
                type="button"
                onClick={() => nav("/invoices")}
                className="text-[11px] font-semibold text-[#111111] hover:underline cursor-pointer shrink-0"
              >
                View in History &rarr;
              </button>
            )}
          </div>
        )}

        {/* ── 2-Column Responsive POS Layout: Left = Customer & Products, Right = Summary & Payment ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          {/* LEFT COLUMN: Customer Details + Add Products */}
          <div className="lg:col-span-7 space-y-3 min-w-0">
            {/* ── 2. Customer Details Section ── */}
            <section
              ref={customerSectionRef}
              onKeyDown={(e) =>
                handleSmartFormKeyDown(e, customerSectionRef.current, {
                  onComplete: () => searchInputRef.current?.focus(),
                })
              }
              className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2 border-b border-[var(--border)]">
                <h2 className="text-sm font-bold text-[var(--text-heading)] tracking-tight">
                  Customer Details
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewCustomerForm({
                        name: customerName || "",
                        phone: mobileNumber || "",
                        gstin: customerGstin || "",
                        address: customerAddress || "",
                      });
                      setShowNewCustomerModal(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--paper)] hover:bg-[var(--canvas)] text-xs font-semibold text-[var(--text-heading)] cursor-pointer transition"
                  >
                    <Plus size={12} />
                    <span>New Customer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGstOptions(!showGstOptions)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] hover:bg-[var(--paper)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-heading)] cursor-pointer transition"
                  >
                    <span>Additional Details</span>
                    <ChevronDown
                      size={13}
                      className={`transition-transform duration-150 ${showGstOptions ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Customer Name with Search / Autocomplete */}
                <div className="relative">
                  <label className="block text-xs font-semibold text-[var(--text-heading)] mb-1">
                    Customer Name
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Walk-in Customer or search by name..."
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        setShowCustDropdown(true);
                      }}
                      onFocus={() => {
                        if (availableCustomers.length > 0) setShowCustDropdown(true);
                      }}
                      className="w-full h-9 px-3 text-xs border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--brand-green)] transition bg-[var(--paper)] text-[var(--text-heading)] placeholder:text-[var(--text-muted)]"
                    />

                    {showCustDropdown && customerName.trim() && (
                      <>
                        <div
                          className="fixed inset-0 z-20"
                          onClick={() => setShowCustDropdown(false)}
                        />
                        <div className="absolute left-0 right-0 mt-1 bg-[var(--paper)] rounded-[var(--radius-control)] border border-[var(--border)] shadow-[var(--shadow-overlay)] z-30 max-h-52 overflow-y-auto divide-y divide-[var(--border)]">
                          {availableCustomers
                            .filter(
                              (c) =>
                                c.name?.toLowerCase().includes(customerName.toLowerCase()) ||
                                c.phone?.includes(customerName.trim())
                            )
                            .slice(0, 8)
                            .map((c) => (
                              <button
                                key={c.id || c._id}
                                type="button"
                                onClick={() => {
                                  handleCustomerSelect(c);
                                  setShowCustDropdown(false);
                                }}
                                className="w-full px-3 py-2 text-left flex items-center justify-between hover:bg-[var(--canvas)] transition cursor-pointer"
                              >
                                <div>
                                  <p className="text-xs font-semibold text-[var(--text-heading)]">{c.name}</p>
                                  <p className="text-[11px] text-[var(--text-secondary)]">
                                    {c.phone || "No mobile"} {c.gstin ? `· GSTIN: ${c.gstin}` : ""}
                                  </p>
                                </div>
                                <span className="text-[11px] text-[var(--brand-green-text)] font-semibold">Select</span>
                              </button>
                            ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Mobile Number with Search / Autocomplete */}
                <div className="relative">
                  <label className="block text-xs font-semibold text-[var(--text-heading)] mb-1">
                    Mobile Number
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      placeholder="Search by mobile number or enter new..."
                      value={mobileNumber}
                      onChange={(e) => {
                        setMobileNumber(e.target.value);
                        setShowPhoneDropdown(true);
                      }}
                      onFocus={() => {
                        if (availableCustomers.length > 0 && mobileNumber.trim()) {
                          setShowPhoneDropdown(true);
                        }
                      }}
                      className="w-full h-9 px-3 text-xs border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--brand-green)] transition bg-[var(--paper)] text-[var(--text-heading)] placeholder:text-[var(--text-muted)]"
                    />

                    {showPhoneDropdown && mobileNumber.trim() && (
                      <>
                        <div
                          className="fixed inset-0 z-20"
                          onClick={() => setShowPhoneDropdown(false)}
                        />
                        <div className="absolute left-0 right-0 mt-1 bg-[var(--paper)] rounded-[var(--radius-control)] border border-[var(--border)] shadow-[var(--shadow-overlay)] z-30 max-h-52 overflow-y-auto divide-y divide-[var(--border)]">
                          {availableCustomers
                            .filter((c) => {
                              const q = mobileNumber.trim().toLowerCase();
                              const phone = String(c.phone || "").toLowerCase();
                              const name = String(c.name || "").toLowerCase();
                              return phone.includes(q) || name.includes(q);
                            })
                            .slice(0, 8)
                            .map((c) => (
                              <button
                                key={c.id || c._id}
                                type="button"
                                onClick={() => {
                                  handleCustomerSelect(c);
                                  setShowPhoneDropdown(false);
                                }}
                                className="w-full px-3 py-2 text-left flex items-center justify-between hover:bg-[var(--canvas)] transition cursor-pointer"
                              >
                                <div>
                                  <p className="text-xs font-semibold text-[var(--text-heading)]">{c.phone || "No mobile"}</p>
                                  <p className="text-[11px] text-[var(--text-secondary)]">
                                    {c.name} {c.gstin ? `· GSTIN: ${c.gstin}` : ""}
                                  </p>
                                </div>
                                <span className="text-[11px] text-[var(--brand-green-text)] font-semibold">Select</span>
                              </button>
                            ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Expandable Additional Details (GSTIN, Billing Address, Sale Type, Place of Supply) */}
              {showGstOptions && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-4 pt-4 border-t border-[var(--border)]">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                      Customer GSTIN
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 33AAAAA0000A1Z5"
                      value={customerGstin}
                      onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                      className="w-full h-9 px-3 text-xs border border-[var(--border)] rounded-[var(--radius-control)] font-mono uppercase bg-[var(--paper)] outline-none focus:border-[var(--brand-green)] text-[var(--text-heading)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                      Billing Address
                    </label>
                    <input
                      type="text"
                      placeholder="Street, City, State, Pincode"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      className="w-full h-9 px-3 text-xs border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--paper)] outline-none focus:border-[var(--brand-green)] text-[var(--text-heading)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                      Sale Type
                    </label>
                    <select
                      value={saleType}
                      onChange={(e) => setSaleType(e.target.value)}
                      className="w-full h-9 px-3 text-xs border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--paper)] outline-none focus:border-[var(--brand-green)] text-[var(--text-heading)]"
                    >
                      <option value="B2C — Retail Customer">B2C Retail Customer</option>
                      <option value="B2B — Registered Business">B2B Registered</option>
                      <option value="SEZ — Zero Rated">SEZ Export (Zero Rated)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                      Place of Supply
                    </label>
                    <select
                      value={placeOfSupply}
                      onChange={(e) => setPlaceOfSupply(e.target.value)}
                      className="w-full h-9 px-3 text-xs border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--paper)] outline-none focus:border-[var(--brand-green)] text-[var(--text-heading)]"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </section>

            {/* ── 3. Add Products Section (No images, clean 6-column table) ── */}
            <section className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2 border-b border-[var(--border)]">
                <h2 className="text-sm font-bold text-[var(--text-heading)] tracking-tight">
                  Add Products
                </h2>
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {taxInclusive ? "GST Inclusive (MRP)" : "GST Exclusive"}
                </span>
              </div>

              {/* Search + Add Item Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-2.5">
                <div className="relative flex-1 min-w-0">
                  <div className="relative flex items-center">
                    <Search
                      size={15}
                      className="absolute left-3 text-[var(--text-secondary)] pointer-events-none"
                    />
                    <input
                      ref={searchInputRef}
                      type="text"
                      placeholder="Search products by name or barcode..."
                      value={productSearchQuery}
                      onChange={(e) => {
                        setProductSearchQuery(e.target.value);
                        setShowProductSearchResults(true);
                      }}
                      onFocus={() => {
                        if (productSearchQuery.trim()) setShowProductSearchResults(true);
                      }}
                      className="w-full h-9 pl-9 pr-16 text-xs border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--brand-green)] transition bg-[var(--paper)] text-[var(--text-heading)] placeholder:text-[var(--text-muted)]"
                    />
                    <div className="absolute right-2 flex items-center gap-1">
                      {productSearchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setProductSearchQuery("");
                            setShowProductSearchResults(false);
                          }}
                          className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-heading)] rounded transition cursor-pointer"
                          title="Clear search"
                        >
                          <X size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowBarcodeScanner(true)}
                        className="p-1 text-[var(--text-heading)] hover:bg-[var(--canvas)] rounded transition cursor-pointer"
                        title="Scan barcode"
                      >
                        <Scan size={15} />
                      </button>
                    </div>
                  </div>

                  {showProductSearchResults && productSearchQuery.trim() && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setShowProductSearchResults(false)}
                      />
                      <div className="absolute left-0 right-0 mt-1 bg-[var(--paper)] rounded-[var(--radius-control)] border border-[var(--border)] shadow-[var(--shadow-overlay)] z-30 max-h-64 overflow-y-auto divide-y divide-[var(--border)]">
                        {filteredProducts.length === 0 ? (
                          <div className="p-3 text-center text-xs text-[var(--text-secondary)]">
                            No matching products found.
                          </div>
                        ) : (
                          filteredProducts.map((p) => (
                            <button
                              key={p.id || p._id}
                              type="button"
                              onClick={() => {
                                handleProductScanned(p);
                                setProductSearchQuery("");
                                setShowProductSearchResults(false);
                              }}
                              className="w-full px-3.5 py-2.5 text-left flex items-center justify-between hover:bg-[var(--canvas)] transition cursor-pointer"
                            >
                              <div>
                                <p className="text-xs font-semibold text-[var(--text-heading)]">{p.name}</p>
                                <p className="text-[11px] text-[var(--text-secondary)]">
                                  SKU: {p.sku || p.barcode || "N/A"} &bull; Stock: {p.stock ?? 0} &bull; GST: {p.gstRate ?? 18}%
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="text-xs font-semibold text-[var(--text-heading)] font-mono">
                                  ₹{p.sellingPrice || p.price || 0}
                                </span>
                                <span className="block text-[10px] text-[var(--brand-green-text)] font-semibold">
                                  + Add
                                </span>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>

                <LiquidButton
                  variant="primary"
                  type="button"
                  id="primary-add-item-btn"
                  onClick={handleOpenAddItem}
                  className="shrink-0 h-9"
                  title="Add custom line item or select from inventory"
                >
                  <Plus size={15} strokeWidth={2.5} />
                  <span>Add Item</span>
                </LiquidButton>
              </div>

              {/* Product Table or Clean Text Empty State */}
              {items.length === 0 ? (
                <div className="py-6 px-4 text-center border border-dashed border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--canvas)]">
                  <p className="text-sm font-semibold text-[var(--text-heading)]">
                    No products added to this bill
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    Search above by product name or barcode, or click Add Item to begin.
                  </p>
                </div>
              ) : (
                <div
                  ref={itemsTableRef}
                  onKeyDown={(e) =>
                    handleTableKeyDown(e, itemsTableRef.current, {
                      onAddRow: () => searchInputRef.current?.focus(),
                      onComplete: () => searchInputRef.current?.focus(),
                    })
                  }
                  className="overflow-x-auto rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--paper)]"
                >
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-[var(--canvas)] border-b border-[var(--border)] text-[var(--text-secondary)] font-semibold text-[11px]">
                      <tr>
                        <th className="py-2.5 px-3 min-w-[160px]">Product Name</th>
                        <th className="py-2.5 px-2 text-right w-24">Price (₹)</th>
                        <th className="py-2.5 px-2 text-center w-28">Quantity</th>
                        <th className="py-2.5 px-2 text-center w-20">Discount (%)</th>
                        <th className="py-2.5 px-3 text-right w-24">Total (₹)</th>
                        <th className="py-2.5 px-2 text-center w-14">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] bg-[var(--paper)]">
                      {items.map((item, idx) => {
                        const calculated = calculatedItems[idx];
                        const isLowStock =
                          item.stock !== undefined && item.stock > 0 && item.qty > item.stock;
                        const discountPctValue =
                          item.discountPercent !== undefined
                            ? item.discountPercent
                            : item.rate && item.qty
                              ? Number(((Number(item.discount || 0) / (item.rate * item.qty)) * 100).toFixed(1))
                              : 0;

                        return (
                          <tr
                            key={item.id || idx}
                            className="hover:bg-[var(--canvas)]/60 transition-colors"
                          >
                            {/* Product Name (Text only, no images) */}
                            <td className="py-2.5 px-3">
                              <p className="font-semibold text-[var(--text-heading)] text-xs truncate" title={item.name}>
                                {item.name}
                              </p>
                              <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
                                <span>{item.sku || item.code || `Item ${idx + 1}`}</span>
                                <span>&bull; GST {item.gst !== undefined ? item.gst : (item.gstRate ?? 18)}%</span>
                                {isLowStock && (
                                  <span className="text-[var(--danger)] font-semibold">
                                    Stock: {item.stock}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Price */}
                            <td className="py-2.5 px-2 text-right">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                data-table-row={idx}
                                data-table-col={1}
                                value={item.rate}
                                onChange={(e) => {
                                  const updated = [...items];
                                  updated[idx].rate = Math.max(0, Number(e.target.value));
                                  setItems(updated);
                                }}
                                className="w-20 h-8 px-2 border border-[var(--border)] rounded-[var(--radius-control)] text-right font-mono font-medium text-[var(--text-heading)] outline-none focus:border-[var(--brand-green)] bg-[var(--paper)] text-xs"
                              />
                            </td>

                            {/* Quantity */}
                            <td className="py-2.5 px-2 text-center">
                              <div className="inline-flex items-center border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--paper)] overflow-hidden h-8">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = [...items];
                                    const current = parseFloat(updated[idx].qty) || 1;
                                    const step = isDecimalUnit(item.unit) ? 0.5 : 1;
                                    const minVal = isDecimalUnit(item.unit) ? 0.001 : 1;
                                    updated[idx].qty = Math.max(minVal, Number((current - step).toFixed(3)));
                                    setItems(updated);
                                  }}
                                  className="w-7 h-8 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--canvas)] cursor-pointer select-none"
                                  title="Decrease quantity"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  step="any"
                                  min="0.0001"
                                  data-table-row={idx}
                                  data-table-col={0}
                                  value={item.qty}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    const updated = [...items];
                                    if (val === "") {
                                      updated[idx].qty = "";
                                    } else {
                                      const num = Number(val);
                                      if (item.stock && num > item.stock) {
                                        notify("warning", `Sale quantity (${num}) exceeds available stock (${item.stock})`);
                                      }
                                      updated[idx].qty = val;
                                    }
                                    setItems(updated);
                                  }}
                                  onBlur={() => {
                                    const updated = [...items];
                                    const num = parseFloat(item.qty);
                                    updated[idx].qty = isNaN(num) || num <= 0 ? (isDecimalUnit(item.unit) ? 0.5 : 1) : num;
                                    setItems(updated);
                                  }}
                                  className="w-11 h-8 text-center font-semibold text-[var(--text-heading)] outline-none border-x border-[var(--border)] bg-transparent text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = [...items];
                                    const current = parseFloat(updated[idx].qty) || 1;
                                    const step = isDecimalUnit(item.unit) ? 0.5 : 1;
                                    const newQty = Number((current + step).toFixed(3));
                                    if (item.stock && newQty > item.stock) {
                                      notify("warning", `Sale quantity (${newQty}) exceeds available inventory (${item.stock})`);
                                    }
                                    updated[idx].qty = newQty;
                                    setItems(updated);
                                  }}
                                  className="w-7 h-8 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--canvas)] cursor-pointer select-none"
                                  title="Increase quantity"
                                >
                                  +
                                </button>
                              </div>
                            </td>

                            {/* Discount (%) */}
                            <td className="py-2.5 px-2 text-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.1"
                                placeholder="0"
                                data-table-row={idx}
                                data-table-col={2}
                                value={discountPctValue}
                                onChange={(e) => {
                                  const pct = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                                  const updated = [...items];
                                  updated[idx].discountPercent = pct;
                                  const gross = Number(updated[idx].rate || 0) * Number(updated[idx].qty || 1);
                                  updated[idx].discount = Number(((gross * pct) / 100).toFixed(2));
                                  setItems(updated);
                                }}
                                className="w-16 h-8 px-1.5 border border-[var(--border)] rounded-[var(--radius-control)] text-center font-mono text-[var(--text-heading)] outline-none focus:border-[var(--brand-green)] bg-[var(--paper)] text-xs"
                              />
                            </td>

                            {/* Total */}
                            <td className="py-2.5 px-3 text-right font-bold text-[var(--text-heading)] font-mono text-xs tabular-nums">
                              ₹{calculated ? calculated.total.toFixed(2) : "0.00"}
                            </td>

                            {/* Action */}
                            <td className="py-2.5 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(idx)}
                                className="w-7 h-7 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--danger-bg)] rounded-[var(--radius-control)] transition cursor-pointer mx-auto"
                                title="Remove item"
                                aria-label="Remove item"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* RIGHT COLUMN: Bill Summary, Payment Method, Primary CTA & Advanced Options */}
          <div className="lg:col-span-5 lg:sticky lg:top-3 space-y-3 min-w-0">
            {/* ── 4. Bill Summary Card ── */}
            <section className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-3.5 space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
                <h2 className="text-sm font-bold text-[var(--text-heading)] tracking-tight">
                  {documentType === "quotation" ? "Quotation Summary" : "Bill Summary"}
                </h2>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {items.length} {items.length === 1 ? "item" : "items"}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>Subtotal</span>
                  <span className="font-mono text-[var(--text-heading)] tabular-nums">₹{subtotal.toFixed(2)}</span>
                </div>

                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>Discount</span>
                  <span className="font-mono text-[var(--text-heading)] tabular-nums">
                    {totalDiscount > 0 ? `-₹${totalDiscount.toFixed(2)}` : "₹0.00"}
                  </span>
                </div>

                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>Taxable Amount</span>
                  <span className="font-mono text-[var(--text-heading)] tabular-nums">₹{subtotal.toFixed(2)}</span>
                </div>

                {isInterState ? (
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>IGST</span>
                    <span className="font-mono text-[var(--text-heading)] tabular-nums">₹{igst.toFixed(2)}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>CGST</span>
                      <span className="font-mono text-[var(--text-heading)] tabular-nums">₹{cgst.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>SGST</span>
                      <span className="font-mono text-[var(--text-heading)] tabular-nums">₹{sgst.toFixed(2)}</span>
                    </div>
                  </>
                )}

                {documentType === "invoice" && roundOff !== 0 && (
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Round Off</span>
                    <span className="font-mono text-[var(--text-heading)] tabular-nums">
                      {roundOff > 0 ? `+₹${roundOff.toFixed(2)}` : `-₹${Math.abs(roundOff).toFixed(2)}`}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-[var(--border)] flex items-baseline justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                    {documentType === "quotation" ? "Quotation Total" : "Grand Total"}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {taxInclusive ? "GST Inclusive" : "GST Exclusive"}
                  </span>
                </div>
                <span className="text-xl font-bold text-[var(--text-heading)] font-mono tabular-nums">
                  ₹{grandTotal.toFixed(2)}
                </span>
              </div>
            </section>

            {/* ── 5. Payment Method & Generate Bill ── */}
            <section className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-3.5 space-y-2.5">
              {documentType === "quotation" ? (
                <>
                  <h2 className="text-sm font-bold text-[var(--text-heading)] tracking-tight">
                    Save Quotation
                  </h2>
                  <LiquidButton
                    variant="primary"
                    type="button"
                    id="save-quotation-btn"
                    onClick={() => handleSaveQuotation("modal")}
                    disabled={savingBill || items.length === 0}
                    className="w-full h-11 text-sm font-semibold"
                  >
                    <Check size={16} />
                    <span>{savingBill ? "Saving Quotation..." : "Save Quotation"}</span>
                  </LiquidButton>

                  {(editingQuotationId || savedQuotationRecord) && (
                    <LiquidButton
                      variant="secondary"
                      type="button"
                      id="convert-quote-to-invoice-btn"
                      onClick={() => handleConvertLoadedQuotationToInvoice(savedQuotationRecord)}
                      className="w-full"
                    >
                      <ArrowRight size={14} />
                      <span>Convert to Tax Invoice</span>
                    </LiquidButton>
                  )}
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[var(--text-heading)] tracking-tight">
                      Payment Method
                    </h2>
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                      {paymentStatus === "Unpaid" ? "Credit / Unpaid" : `${paymentMode} · ${paymentStatus}`}
                    </span>
                  </div>

                  {/* 4 Simple Payment Options: Cash, UPI, Card, Credit */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { label: "Cash", mode: "Cash", status: "Paid" },
                      { label: "UPI", mode: "UPI", status: "Paid" },
                      { label: "Card", mode: "Card", status: "Paid" },
                      { label: "Credit", mode: "Cash", status: "Unpaid" },
                    ].map((opt) => {
                      const isSelected =
                        opt.label === "Credit"
                          ? paymentStatus === "Unpaid"
                          : paymentMode === opt.mode && paymentStatus !== "Unpaid";
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => handleQuickPayment(opt.mode, opt.status)}
                          className={`h-8 px-3 rounded-[var(--radius-control)] text-xs font-semibold border transition cursor-pointer ${
                            isSelected
                              ? "bg-[var(--light-green)] border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                              : "bg-[var(--paper)] border-[var(--border)] text-[var(--text-heading)] hover:bg-[var(--canvas)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Amount Received & UPI QR shortcut */}
                  <div className="flex items-center gap-2.5">
                    <div className="flex-1">
                      <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                        Amount Received (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={amountReceived}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value));
                          setAmountReceived(val);
                          if (val <= 0) setPaymentStatus("Unpaid");
                          else if (val < grandTotal) setPaymentStatus("Partially Paid");
                          else setPaymentStatus("Paid");
                        }}
                        className="w-full h-9 px-3 text-xs border border-[var(--border)] rounded-[var(--radius-control)] font-mono font-semibold bg-[var(--paper)] text-[var(--text-heading)] outline-none focus:border-[var(--brand-green)]"
                      />
                    </div>
                    {paymentMode === "UPI" && paymentStatus !== "Unpaid" && (
                      <div className="pt-4">
                        <LiquidButton
                          variant="secondary"
                          type="button"
                          onClick={() => setShowUpiModal(true)}
                          className="h-9"
                        >
                          <QrCode size={14} />
                          <span>UPI QR</span>
                        </LiquidButton>
                      </div>
                    )}
                  </div>

                  {balanceDue > 0 && (
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Balance Due: <strong className="font-mono text-[var(--text-heading)]">₹{balanceDue.toFixed(2)}</strong>
                    </p>
                  )}

                  {/* Single Clear Primary Button: Generate Bill */}
                  <LiquidButton
                    variant="primary"
                    type="button"
                    id="generate-bill-btn"
                    onClick={() => handleSaveBill(false, { showPostActions: true })}
                    disabled={savingBill || items.length === 0}
                    className="w-full h-10 text-sm font-semibold"
                  >
                    <Check size={16} />
                    <span>{savingBill ? "Generating Bill..." : "Generate Bill"}</span>
                  </LiquidButton>
                </>
              )}
            </section>

            {/* ── 6. Expandable Advanced Options ── */}
            <section className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
                className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-[var(--canvas)] transition cursor-pointer"
                aria-expanded={showAdvancedOptions}
              >
                <div>
                  <span className="text-xs font-bold text-[var(--text-heading)]">Advanced Options</span>
                  <span className="block text-[11px] text-[var(--text-muted)]">
                    GST &amp; pricing mode, invoice settings, logo/signature, and live preview
                  </span>
                </div>
                <ChevronDown
                  size={16}
                  className={`text-[var(--text-secondary)] transition-transform duration-150 ${
                    showAdvancedOptions ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showAdvancedOptions && (
                <div className="p-5 pt-3 border-t border-[var(--border)] space-y-4 text-xs">
                  {/* GST & Pricing Settings */}
                  <div className="space-y-2">
                    <p className="font-semibold text-[var(--text-heading)]">Pricing &amp; GST Settings</p>
                    <div className="inline-flex p-1 bg-[var(--canvas)] rounded-[var(--radius-control)] border border-[var(--border)]">
                      <button
                        type="button"
                        onClick={() => {
                          setTaxInclusive(true);
                          setItems((prev) => prev.map((it) => ({ ...it, isTaxInclusive: true })));
                        }}
                        className={`px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-medium cursor-pointer transition ${
                          taxInclusive
                            ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        GST Inclusive (MRP)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTaxInclusive(false);
                          setItems((prev) => prev.map((it) => ({ ...it, isTaxInclusive: false })));
                        }}
                        className={`px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-medium cursor-pointer transition ${
                          !taxInclusive
                            ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        GST Exclusive (Std)
                      </button>
                    </div>
                  </div>

                  {/* Invoice / Utility Actions */}
                  <div className="space-y-2">
                    <p className="font-semibold text-[var(--text-heading)]">Invoice &amp; Scanner Settings</p>
                    <div className="flex flex-wrap gap-2">
                      {documentType === "invoice" && (
                        <LiquidButton
                          variant="secondary"
                          type="button"
                          onClick={handleHoldBill}
                          disabled={items.length === 0}
                        >
                          <Clock size={13} />
                          <span>Hold Current Bill</span>
                        </LiquidButton>
                      )}
                      <LiquidButton
                        variant="secondary"
                        type="button"
                        onClick={() => setShowMobileScannerModal(true)}
                      >
                        <Smartphone size={13} />
                        <span>
                          {mobileScannerStatus === "connected"
                            ? `Mobile: ${activeMobileScanner?.deviceName || "Connected"}`
                            : "Connect Mobile Scanner"}
                        </span>
                      </LiquidButton>
                      <LiquidButton
                        variant="secondary"
                        type="button"
                        onClick={() => handleStartNewBill(true)}
                      >
                        <RotateCcw size={13} />
                        <span>Clear Bill</span>
                      </LiquidButton>
                    </div>
                  </div>

                  {/* Quotation Settings (when in Quotation mode) */}
                  {documentType === "quotation" && (
                    <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                      <p className="font-semibold text-[var(--text-heading)]">Quotation Settings</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                            Valid Until
                          </label>
                          <input
                            type="date"
                            value={quotationValidityDate}
                            onChange={(e) => setQuotationValidityDate(e.target.value)}
                            className="w-full h-9 px-2.5 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--paper)]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                            Status
                          </label>
                          <select
                            value={quotationStatus}
                            onChange={(e) => setQuotationStatus(e.target.value)}
                            className="w-full h-9 px-2.5 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--paper)]"
                          >
                            <option value="DRAFT">Draft</option>
                            <option value="SENT">Sent</option>
                            <option value="ACCEPTED">Accepted</option>
                            <option value="REJECTED">Rejected</option>
                            <option value="EXPIRED">Expired</option>
                          </select>
                        </div>
                      </div>
                      <input
                        type="text"
                        placeholder="Customer notes..."
                        value={quotationNotes}
                        onChange={(e) => setQuotationNotes(e.target.value)}
                        className="w-full h-9 px-2.5 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--paper)]"
                      />
                      <textarea
                        rows={2}
                        placeholder="Terms & conditions..."
                        value={quotationTerms}
                        onChange={(e) => setQuotationTerms(e.target.value)}
                        className="w-full p-2.5 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--paper)] resize-none"
                      />
                    </div>
                  )}

                  {/* Logo, Signature & Live Bill Preview */}
                  <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-[var(--text-heading)]">Logo, Signature &amp; Live Preview</p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStartEditBranding(activeBrandingEditor === "logo" ? null : "logo")}
                          className="px-2 py-1 rounded-[var(--radius-control)] text-[11px] font-semibold border border-[var(--border)] bg-[var(--paper)] hover:bg-[var(--canvas)] cursor-pointer"
                        >
                          Edit Logo
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEditBranding(activeBrandingEditor === "signature" ? null : "signature")}
                          className="px-2 py-1 rounded-[var(--radius-control)] text-[11px] font-semibold border border-[var(--border)] bg-[var(--paper)] hover:bg-[var(--canvas)] cursor-pointer"
                        >
                          Edit Signature
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowLivePreview(!showLivePreview)}
                          className="px-2 py-1 rounded-[var(--radius-control)] text-[11px] font-semibold text-[var(--brand-green-text)] hover:underline cursor-pointer"
                        >
                          {showLivePreview ? "Hide Preview" : "Show Preview"}
                        </button>
                      </div>
                    </div>

                    {showLivePreview && (
                      <div className="border border-[var(--border)] rounded-[var(--radius-control)] overflow-hidden bg-[var(--paper)]">
                        <LiveBrandingEditor
                          activeSection={activeBrandingEditor}
                          onSelectSection={setActiveBrandingEditor}
                          settings={effectiveShopSettings || {}}
                          hasUnsavedChanges={Boolean(draftBranding)}
                          saving={savingBranding}
                          errorMessage={brandingError}
                          onUpdateDraft={handleUpdateDraftBranding}
                          onSelectFile={handleSelectBrandingFile}
                          onRemoveAsset={handleRemoveDraftBranding}
                          onResetDefaults={handleResetDraftBranding}
                          onCancel={handleCancelDraftBranding}
                          onSave={handleSaveDraftBranding}
                        />
                        <div className="p-3 overflow-y-auto max-h-[420px] bg-[var(--paper)]">
                          <TaxInvoice
                            invoice={generateCurrentInvoiceSnapshot()}
                            shopSettings={effectiveShopSettings}
                            isModal={false}
                            showActions={false}
                            editableBranding={true}
                            activeBrandingSection={activeBrandingEditor}
                            onEditLogo={() => handleStartEditBranding("logo")}
                            onEditSignature={() => handleStartEditBranding("signature")}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>

        {/* â”€â”€ Add Item Modal (Keel Fintech styling) â”€â”€ */}
        {showAddItemModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center bg-[var(--ink)]/60 backdrop-blur-xs">
            <div className="relative w-full max-w-lg bg-[var(--surface)] rounded-[var(--radius-panel)] p-6 border border-[var(--border)] animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3.5 border-b border-[var(--border)]">
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm sm:text-base">
                    Add Item to Invoice
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Select from catalog or enter custom line item details
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddItemModal(false)}
                  className="text-[var(--text-secondary)] hover:bg-[var(--slate-600)] p-1 rounded-lg transition cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <form
                ref={addItemModalRef}
                onKeyDown={(e) => handleSmartFormKeyDown(e, addItemModalRef.current)}
                onSubmit={handleSubmitAddItem}
                className="space-y-4 pt-4 text-xs"
              >
                {availableProducts.length > 0 && (
                  <div>
                    <label className="block font-semibold text-[var(--text-heading)] mb-1">
                      Choose from Catalog (Optional)
                    </label>
                    <select
                      value={itemForm.productId}
                      onChange={(e) => handleProductSelectChange(e.target.value)}
                      className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] outline-none focus:border-[var(--ink)]"
                    >
                      <option value="">-- Custom line item --</option>
                      {availableProducts.map((p) => {
                        const id = p.id || p._id;
                        return (
                          <option key={id} value={id}>
                            {p.name} — ₹{p.sellingPrice} (Stock: {p.stock ?? 0})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-[var(--text-heading)] mb-1">
                    Item Name <span className="text-[var(--text-heading)]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Basmati Rice 5kg or Service Fee"
                    value={itemForm.name}
                    onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] outline-none focus:border-[var(--ink)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-heading)] mb-1">HSN / SAC Code</label>
                    <input
                      type="text"
                      placeholder="e.g. 1904"
                      value={itemForm.hsn}
                      onChange={(e) => setItemForm({ ...itemForm, hsn: e.target.value })}
                      className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] font-mono bg-white text-[var(--text-heading)] outline-none focus:border-[var(--ink)]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-heading)] mb-1">
                      Quantity <span className="text-[var(--text-heading)]">*</span>
                    </label>
                    <input
                      type="number"
                      min="0.0001"
                      step="any"
                      required
                      value={itemForm.quantity}
                      onChange={(e) =>
                        setItemForm({
                          ...itemForm,
                          quantity: e.target.value,
                        })
                      }
                      onBlur={() => {
                        const parsed = parseFloat(itemForm.quantity);
                        if (isNaN(parsed) || parsed <= 0) {
                          setItemForm({ ...itemForm, quantity: 1 });
                        }
                      }}
                      className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] font-semibold bg-white text-[var(--text-heading)] outline-none focus:border-[var(--ink)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-heading)] mb-1">
                      Unit Rate (₹) <span className="text-[var(--text-heading)]">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      required
                      value={itemForm.rate}
                      onChange={(e) =>
                        setItemForm({ ...itemForm, rate: e.target.value })
                      }
                      onBlur={() => {
                        const parsed = parseFloat(itemForm.rate);
                        if (isNaN(parsed) || parsed < 0) {
                          setItemForm({ ...itemForm, rate: 0 });
                        }
                      }}
                      className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] font-mono bg-white text-[var(--text-heading)] outline-none focus:border-[var(--ink)]"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[var(--text-heading)] mb-1">Discount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={itemForm.discount}
                      onChange={(e) =>
                        setItemForm({ ...itemForm, discount: e.target.value })
                      }
                      onBlur={() => {
                        const parsed = parseFloat(itemForm.discount);
                        if (isNaN(parsed) || parsed < 0) {
                          setItemForm({ ...itemForm, discount: 0 });
                        }
                      }}
                      className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] font-mono bg-white text-[var(--text-heading)] outline-none focus:border-[var(--ink)]"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[var(--text-heading)] mb-1">GST Rate (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      value={itemForm.taxRate}
                      onChange={(e) =>
                        setItemForm({ ...itemForm, taxRate: e.target.value })
                      }
                      onBlur={() => {
                        const parsed = parseFloat(itemForm.taxRate);
                        if (isNaN(parsed) || parsed < 0) {
                          setItemForm({ ...itemForm, taxRate: 0 });
                        }
                      }}
                      className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] font-mono font-semibold bg-white text-[var(--text-heading)] outline-none focus:border-[var(--ink)]"
                    />
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {[0, 5, 12, 18, 28].map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => setItemForm({ ...itemForm, taxRate: rate })}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition cursor-pointer ${Number(itemForm.taxRate) === rate
                            ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                            : "bg-[var(--canvas)] text-[var(--text-secondary)] hover:bg-[var(--slate-600)]"
                            }`}
                        >
                          {rate}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* GST Mode Toggle & Line Total Preview */}
                {(() => {
                  const modalInclusive =
                    itemForm.isTaxInclusive !== undefined ? Boolean(itemForm.isTaxInclusive) : taxInclusive;
                  const modalGstRate = Math.max(0, parseFloat(itemForm.taxRate) || 0);
                  const previewCalc = calculateLineItemTax({
                    rate: Math.max(0, parseFloat(itemForm.rate) || 0),
                    qty: Math.max(0, parseFloat(itemForm.quantity) || 0),
                    discount: Math.max(0, parseFloat(itemForm.discount) || 0),
                    gstRate: modalGstRate,
                    isTaxInclusive: modalInclusive,
                    placeOfSupply,
                  });
                  return (
                    <div className="p-3 bg-[var(--canvas)] rounded-[var(--radius-control)] border border-[var(--border)] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          GST Pricing Mode
                        </span>
                        <div className="inline-flex p-0.5 bg-[var(--paper)] rounded-[var(--radius-control)] border border-[var(--border)]">
                          <button
                            type="button"
                            onClick={() => setItemForm({ ...itemForm, isTaxInclusive: true })}
                            className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition ${
                              modalInclusive
                                ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold"
                                : "text-[var(--text-secondary)]"
                            }`}
                          >
                            Inclusive (MRP)
                          </button>
                          <button
                            type="button"
                            onClick={() => setItemForm({ ...itemForm, isTaxInclusive: false })}
                            className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition ${
                              !modalInclusive
                                ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold"
                                : "text-[var(--text-secondary)]"
                            }`}
                          >
                            Exclusive (+GST)
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                        <div>
                          <span className="font-semibold text-[var(--text-heading)] block">
                            Calculated Line Total ({modalInclusive ? "GST Inclusive" : "GST Exclusive"}):
                          </span>
                          <span className="text-[11px] text-[var(--text-secondary)] font-mono">
                            Taxable: ₹{previewCalc.taxable.toFixed(2)} + GST ({modalGstRate}%): ₹{previewCalc.tax.toFixed(2)}
                          </span>
                        </div>
                        <span className="font-bold text-[var(--text-heading)] font-mono text-sm">
                          ₹{previewCalc.total.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                <div className="flex justify-end gap-2.5 pt-3.5 border-t border-[var(--border)]">
                  <LiquidButton variant="secondary"
                    type="button"
                    onClick={() => setShowAddItemModal(false)}
                    
                  > Cancel </LiquidButton>
                  <LiquidButton variant="primary"
                    type="submit"
                    
                  > <Plus size={14} className="" /> <span>Add to Bill</span> </LiquidButton>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* â”€â”€ UPI Payment Request Modal â”€â”€ */}
        {showUpiModal && (
          <UpiPaymentModal
            amount={grandTotal}
            invoiceNumber={billNumber}
            customerName={customerName || "Walk-in Retail Customer"}
            upiId={shopSettings?.upiId || "bilzet@hdfcbank"}
            shopName={shopSettings?.shopName || "BILZET Retail POS"}
            onClose={() => setShowUpiModal(false)}
            onSuccess={(res) => {
              setPaymentMode("UPI");
              setPaymentStatus("Paid");
              setAmountReceived(grandTotal);
              notify("success", `Payment of ₹${grandTotal} confirmed via UPI! Ref: ${res.utr}`);
            }}
          />
        )}

        {/* ── Barcode Scanner Modal ── */}
        <BarcodeScannerModal
          isOpen={showBarcodeScanner}
          onClose={() => setShowBarcodeScanner(false)}
          onProductScanned={handleProductScanned}
          onRegisterNewProduct={handleRegisterNewProduct}
          autoCreateOnNotFound={true}
          paused={showQuickAddModal}
          availableProducts={availableProducts}
        />

        {/* ── Quick Add Product Modal (from unknown barcode scan) ── */}
        <QuickAddProductModal
          isOpen={showQuickAddModal}
          onClose={() => {
            setShowQuickAddModal(false);
            setQuickAddBarcode("");
          }}
          initialBarcode={quickAddBarcode}
          onSuccess={(createdProduct) => {
            if (createdProduct) {
              setAvailableProducts((prev) => [
                createdProduct,
                ...prev.filter((p) => (p.id || p._id) !== (createdProduct.id || createdProduct._id)),
              ]);
              const addRes = handleProductScanned(createdProduct);
              if (addRes && addRes.success === false) {
                notify("error", addRes.reason || `Product "${createdProduct.name}" saved to Inventory, but could not be added to bill.`);
              } else {
                notify("success", `New product added to Inventory and Invoice: "${createdProduct.name}".`);
              }
            }
          }}
        />

        {/* â”€â”€ Persistent Mobile Scanner Pairing Modal â”€â”€ */}
        <MobileScannerPairingModal
          isOpen={showMobileScannerModal}
          onClose={() => setShowMobileScannerModal(false)}
          pairedDevices={pairedScannerDevices}
          activeDevice={activeMobileScanner}
          connectionStatus={mobileScannerStatus}
          onDeviceRevoked={handleRevokeScannerDevice}
          onDeviceDisconnected={handleDisconnectScannerDevice}
          recentScans={recentMobileScans}
        />

        {/* â”€â”€ WhatsApp Quotation PDF Sharing Modal â”€â”€ */}
        <WhatsAppQuotationShareModal
          isOpen={Boolean(shareQuotationTarget)}
          onClose={() => setShareQuotationTarget(null)}
          quotation={shareQuotationTarget}
          shopSettings={effectiveShopSettings}
        />

        {/* â”€â”€ Direct Business WhatsApp Invoice Modal â”€â”€ */}
        <WhatsAppInvoiceModal
          isOpen={showWhatsAppModal}
          onClose={() => setShowWhatsAppModal(false)}
          invoice={completedInvoice || generateCurrentInvoiceSnapshot()}
          businessName={effectiveShopSettings?.shopName || "BILZET"}
          onEnsureSavedInvoice={() => handleSaveBill(false, { skipReset: true })}
        />

        {/* â”€â”€ Held Bills Modal â”€â”€ */}
        <HeldBillsModal
          isOpen={showHeldBillsModal}
          onClose={() => setShowHeldBillsModal(false)}
          heldBills={heldBills}
          onResumeBill={handleResumeHeldBill}
          onDeleteHeldBill={handleDeleteHeldBill}
          onClearAllHeld={handleClearAllHeld}
        />
        {/* â”€â”€ Quotation Actions Modal â”€â”€ */}
        {showQuotationActionsModal && savedQuotationRecord && (
          <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center bg-[var(--ink)]/45 backdrop-blur-xs animate-in fade-in">
            <div className="relative w-full max-w-lg bg-white rounded-[var(--radius-panel)] p-6 shadow-2xl border border-[#F7F8F7] space-y-5 animate-in zoom-in-95">
              <div className="flex items-start justify-between pb-3.5 border-b border-[#F7F8F7]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--canvas)] text-[var(--text-heading)] flex items-center justify-center">
                    <CheckCircle2 size={22} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-[#16A36A] text-base">
                      Quotation Saved Successfully!
                    </h3>
                    <p className="text-xs text-[#737373] mt-0.5">
                      Proposal #{savedQuotationRecord.quotationNumber} is securely saved in the system.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQuotationActionsModal(false)}
                  className="p-1 rounded-lg text-[#737373] hover:text-[#16A36A] hover:bg-[#EAF7F0] transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Quotation Quick Details Card */}
              <div className="p-4 bg-[var(--canvas)]/60 rounded-[var(--radius-control)] border border-[var(--border)] text-xs space-y-1.5">
                <div className="flex justify-between text-[var(--text-heading)]">
                  <span className="font-medium">Quotation Number:</span>
                  <strong className="font-mono">{savedQuotationRecord.quotationNumber}</strong>
                </div>
                <div className="flex justify-between text-[var(--text-heading)]">
                  <span className="font-medium">Customer:</span>
                  <span>{savedQuotationRecord.customerName || customerName}</span>
                </div>
                <div className="flex justify-between text-[var(--text-heading)]">
                  <span className="font-medium">Quoted Total:</span>
                  <strong className="font-mono text-sm">₹{grandTotal.toFixed(2)}</strong>
                </div>
                <div className="flex justify-between text-[var(--text-heading)]">
                  <span className="font-medium">Valid Until:</span>
                  <span>{quotationValidityDate}</span>
                </div>
                <div className="flex justify-between text-[var(--text-heading)]">
                  <span className="font-medium">Current Status:</span>
                  <span className="font-semibold text-[var(--text-heading)] text-[10px]">
                    {quotationStatus}
                  </span>
                </div>
              </div>

              {/* Actions Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* 1. Preview & Download PDF */}
                <LiquidButton variant="primary"
                  type="button"
                  onClick={() => {
                    setShowQuotationActionsModal(false);
                    setShowInvoiceModal(true);
                  }}
                  className="text-left group"
                > <div className="w-8 h-8 rounded-lg bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 transition flex items-center justify-center shrink-0"> <Eye size={16} /> </div> <div> <strong className="text-xs font-semibold text-[#16A36A] block">Preview &amp; PDF</strong> <span className="text-[10px] text-[#737373]">Inspect document or download PDF</span> </div> </LiquidButton>

                {/* 2. Print Quotation */}
                <LiquidButton variant="secondary"
                  type="button"
                  onClick={() => {
                    setShowQuotationActionsModal(false);
                    setShowInvoiceModal(true);
                  }}
                  className="text-left group"
                > <div className="w-8 h-8 rounded-lg bg-[var(--canvas)] text-[var(--text-heading)] group-hover:bg-[var(--ink)] group-hover: transition flex items-center justify-center shrink-0"> <Printer size={16} /> </div> <div> <strong className="text-xs font-semibold text-[#16A36A] block">Print Quotation</strong> <span className="text-[10px] text-[#737373]">Send to printer or save to PDF</span> </div> </LiquidButton>

                {/* 3. Send Quotation via WhatsApp (PDF Document) */}
                <LiquidButton variant="secondary"
                  type="button"
                  onClick={() => handleShareQuotation(savedQuotationRecord)}
                  className="text-left group"
                > <div className="w-8 h-8 rounded-lg bg-[#111111] transition flex items-center justify-center shrink-0"> <MessageCircle size={16} className="fill-current" /> </div> <div> <strong className="text-xs font-bold text-[var(--brand-green-hover)] block">Send via WhatsApp (PDF)</strong> <span className="text-[10px] text-[var(--text-heading)]">Attach professional PDF quotation</span> </div> </LiquidButton>

                {/* 4. Convert to Tax Invoice */}
                <LiquidButton variant="secondary"
                  type="button"
                  id="modal-convert-invoice-btn"
                  onClick={() => { setShowQuotationActionsModal(false); handleConvertLoadedQuotationToInvoice(savedQuotationRecord); }} className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] hover:bg-[var(--canvas)] transition cursor-pointer text-left flex items-center gap-3 group" > <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0"> <ArrowRight size={16} /> </div> <div> <strong className="text-xs font-bold text-[var(--text-heading)] block">Convert to Invoice</strong> <span className="text-[11px] text-[var(--text-secondary)]">Pre-fill details into POS for sale</span> </div> </LiquidButton>
              </div>

              {/* Footer buttons */}
              <div className="flex items-center justify-between pt-3.5 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => {
                    setShowQuotationActionsModal(false);
                    handleStartNewBill(true);
                  }}
                  className="text-xs font-semibold text-[var(--text-heading)] hover:underline cursor-pointer flex items-center gap-1.5"
                >
                  <Plus size={13} className="text-[var(--text-heading)]" />
                  <span>Create Another Quotation</span>
                </button>
                <LiquidButton variant="secondary"
                  type="button"
                  onClick={() => setShowQuotationActionsModal(false)}
                  className="text-[#16A36A]"
                > Done </LiquidButton>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          INVOICE MODAL & PRINT CONTAINER
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* ── New Customer Modal ── */}
      {showNewCustomerModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center bg-black/50 backdrop-blur-[1px]">
          <div className="relative w-full max-w-md bg-[var(--surface)] rounded-[var(--radius-panel)] p-6 border border-[var(--border)] shadow-[var(--shadow-overlay)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div>
                <h3 className="font-bold text-[var(--text-heading)] text-base">New Customer</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Save customer details for quick billing and tracking
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewCustomerModal(false)}
                className="p-1.5 rounded-[var(--radius-control)] text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--canvas)] cursor-pointer"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateNewCustomer} className="space-y-3.5 pt-4 text-xs">
              <div>
                <label className="block font-semibold text-[var(--text-heading)] mb-1">
                  Customer Name <span className="text-[var(--danger)]">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Karthikeyan"
                  value={newCustomerForm.name}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, name: e.target.value })}
                  className="w-full h-9 px-3 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--paper)] text-[var(--text-heading)] outline-none focus:border-[var(--brand-green)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-heading)] mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={newCustomerForm.phone}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, phone: e.target.value })}
                  className="w-full h-9 px-3 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--paper)] text-[var(--text-heading)] outline-none focus:border-[var(--brand-green)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-heading)] mb-1">
                  GSTIN (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 33AAAAA0000A1Z5"
                  value={newCustomerForm.gstin}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, gstin: e.target.value.toUpperCase() })}
                  className="w-full h-9 px-3 border border-[var(--border)] rounded-[var(--radius-control)] font-mono uppercase bg-[var(--paper)] text-[var(--text-heading)] outline-none focus:border-[var(--brand-green)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-heading)] mb-1">
                  Billing Address (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Street, City, State"
                  value={newCustomerForm.address}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, address: e.target.value })}
                  className="w-full h-9 px-3 border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--paper)] text-[var(--text-heading)] outline-none focus:border-[var(--brand-green)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <LiquidButton
                  variant="secondary"
                  type="button"
                  onClick={() => setShowNewCustomerModal(false)}
                >
                  Cancel
                </LiquidButton>
                <LiquidButton
                  variant="primary"
                  type="submit"
                  disabled={savingNewCustomer}
                >
                  <Plus size={14} />
                  <span>{savingNewCustomer ? "Saving..." : "Save Customer"}</span>
                </LiquidButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── After Bill Generation Actions Modal ── */}
      {showPostBillModal && completedInvoice && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center bg-black/50 backdrop-blur-[1px]">
          <div className="relative w-full max-w-md bg-[var(--surface)] rounded-[var(--radius-panel)] p-6 border border-[var(--border)] shadow-[var(--shadow-overlay)] space-y-5">
            <div className="flex items-start justify-between pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] flex items-center justify-center shrink-0">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-base">
                    Invoice Generated
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    #{completedInvoice.invoiceNumber} saved successfully
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowPostBillModal(false);
                  handleStartNewBill(false);
                }}
                className="p-1.5 rounded-[var(--radius-control)] text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--canvas)] cursor-pointer"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-3.5 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)] text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Customer</span>
                <span className="font-semibold text-[var(--text-heading)]">
                  {completedInvoice.customerName || customerName || "Walk-in Customer"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Grand Total</span>
                <span className="font-bold font-mono text-[var(--text-heading)]">
                  ₹{Number(completedInvoice.grandTotal ?? grandTotal).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <LiquidButton
                variant="secondary"
                type="button"
                onClick={() => {
                  setShowPostBillModal(false);
                  setShowInvoiceModal(true);
                }}
                className="w-full"
              >
                <Printer size={14} />
                <span>Print Invoice</span>
              </LiquidButton>

              <LiquidButton
                variant="secondary"
                type="button"
                onClick={() => {
                  setShowPostBillModal(false);
                  setShowInvoiceModal(true);
                }}
                className="w-full"
              >
                <FileText size={14} />
                <span>Download PDF</span>
              </LiquidButton>

              <LiquidButton
                variant="secondary"
                type="button"
                onClick={() => {
                  setShowPostBillModal(false);
                  setShowWhatsAppModal(true);
                }}
                className="w-full"
              >
                <MessageCircle size={14} />
                <span>Share via WhatsApp</span>
              </LiquidButton>

              <LiquidButton
                variant="primary"
                type="button"
                onClick={() => {
                  setShowPostBillModal(false);
                  handleStartNewBill(false);
                }}
                className="w-full"
              >
                <Plus size={14} />
                <span>Create New Bill</span>
              </LiquidButton>
            </div>
          </div>
        </div>
      )}

      {showInvoiceModal && completedInvoice && (
        <TaxInvoice
          invoice={completedInvoice}
          shopSettings={effectiveShopSettings}
          isModal={true}
          onClose={() => {
            setShowInvoiceModal(false);
            if (completedInvoice?.persisted) {
              handleStartNewBill(false);
            }
          }}
        />
      )}
    </>
  );
}
