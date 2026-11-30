import { useEffect, useRef, useState } from "react";
import WhatsAppInvoiceModal from "./WhatsAppInvoiceModal";
import {
  Printer,
  Download,
  MessageCircle,
  X,
  Building2,
  Phone,
  Mail,
  MapPin,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Clock,
  CreditCard,
  AlertCircle,
  Sparkles,
  Loader2,
} from "lucide-react";
import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";
import { preloadPrintableImages, sanitizeClonedDocumentForPdf } from "../../utils/pdfRenderUtils";

// Convert number to Indian words
export function numberToWordsINR(num) {
  const n = Math.round(Number(num) || 0);
  if (n === 0) return "Zero Rupees Only";

  const a = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const b = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
  ];

  function convertGroup(val) {
    let str = "";
    if (val > 99) {
      str += a[Math.floor(val / 100)] + " Hundred ";
      val %= 100;
    }
    if (val > 19) {
      str += b[Math.floor(val / 10)] + " " + a[val % 10] + " ";
    } else if (val > 0) {
      str += a[val] + " ";
    }
    return str.trim();
  }

  let crore = Math.floor(n / 10000000);
  let lakh = Math.floor((n % 10000000) / 100000);
  let thousand = Math.floor((n % 100000) / 1000);
  let remainder = n % 1000;

  let res = "";
  if (crore > 0) res += convertGroup(crore) + " Crore ";
  if (lakh > 0) res += convertGroup(lakh) + " Lakh ";
  if (thousand > 0) res += convertGroup(thousand) + " Thousand ";
  if (remainder > 0) res += convertGroup(remainder);

  return `Rupees ${res.trim()} Only`;
}

export const COLOR_THEMES = [
  { id: "trust_blue", label: "Trust Blue", plan: "FREE", isFree: true, primary: "#111111", secondary: "#111111", light: "#EAF7F0", dark: "#111111", border: "#E7EAE8", tableBorder: "#F7F8F7" },
  { id: "growth_green", label: "Growth Green", plan: "FREE", isFree: true, primary: "#111111", secondary: "#111111", light: "#F7F8F7", dark: "#111111", border: "#E7EAE8", tableBorder: "#F7F8F7" },
  { id: "professional_slate", label: "Professional Slate", plan: "FREE", isFree: true, primary: "#111111", secondary: "#737373", light: "#F7F8F7", dark: "#111111", border: "#E7EAE8", tableBorder: "#F7F8F7" },
  { id: "indigo_focus", label: "Indigo Focus", plan: "PRO", isFree: false, primary: "#111111", secondary: "#111111", light: "#F7F8F7", dark: "#111111", border: "#E7EAE8", tableBorder: "#E7EAE8" },
  { id: "calm_teal", label: "Calm Teal", plan: "PRO", isFree: false, primary: "#111111", secondary: "#111111", light: "#F7F8F7", dark: "#111111", border: "#E7EAE8", tableBorder: "#F7F8F7" },
  { id: "retail_orange", label: "Retail Orange", plan: "PRO", isFree: false, primary: "#111111", secondary: "#111111", light: "#F7F8F7", dark: "#111111", border: "#E7EAE8", tableBorder: "#F7F8F7" },
  { id: "bold_ruby", label: "Bold Ruby", plan: "PRO", isFree: false, primary: "#111111", secondary: "#111111", light: "#F7F8F7", dark: "#111111", border: "#E7EAE8", tableBorder: "#E7EAE8" },
  { id: "premium_purple", plan: "PRO", isFree: false, primary: "#111111", secondary: "#111111", light: "#F7F8F7", dark: "#111111", border: "#E7EAE8", tableBorder: "#F7F8F7" },
  { id: "fresh_cyan", label: "Fresh Cyan", plan: "PRO", isFree: false, primary: "#111111", secondary: "#111111", light: "#F7F8F7", dark: "#111111", border: "#E7EAE8", tableBorder: "#F7F8F7" },
  { id: "luxury_gold", label: "Luxury Gold", plan: "PREMIUM", isFree: false, primary: "#111111", secondary: "#111111", light: "#F7F8F7", dark: "#111111", border: "#E7EAE8", tableBorder: "#F7F8F7" },
  { id: "executive_navy", label: "Executive Navy", plan: "PREMIUM", isFree: false, primary: "#111111", secondary: "#111111", light: "#EAF7F0", dark: "#111111", border: "#E7EAE8", tableBorder: "#E7EAE8" },
  { id: "mono_premium", label: "Mono Premium", plan: "PREMIUM", isFree: false, primary: "#171717", secondary: "#111111", light: "#F7F8F7", dark: "#171717", border: "#EAF7F0", tableBorder: "#E7EAE8" },
];

export const FONT_OPTIONS = [
  { id: "inter", name: "Inter (Modern Sans)", value: "Inter, system-ui, sans-serif", plan: "FREE" },
  { id: "roboto", name: "Roboto (Clean Standard)", value: "Roboto, sans-serif", plan: "PRO" },
  { id: "outfit", name: "Outfit (Geometric Pro)", value: "Outfit, sans-serif", plan: "PRO" },
  { id: "poppins", name: "Poppins (Rounded Elegant)", value: "Poppins, sans-serif", plan: "PRO" },
  { id: "playfair", name: "Playfair Display (Luxury Serif)", value: "'Playfair Display', Georgia, serif", plan: "PREMIUM" },
  { id: "mono", name: "JetBrains Mono (Technical)", value: "'JetBrains Mono', monospace", plan: "PREMIUM" },
];

export const HEADER_STYLES = [
  { id: "professional_navy", name: "BILZET Executive Navy", description: "Clean brand header with horizontal strip", plan: "FREE" },
  { id: "minimal", name: "Minimal Clean", description: "Sleek modern border with subtle accent line", plan: "PRO" },
  { id: "bold_banner", name: "Bold Accent Banner", description: "Full-width colored header with inverted typography", plan: "PREMIUM" },
  { id: "executive", name: "Executive Dual Split", description: "High-contrast split branding layout", plan: "PREMIUM" },
];

export const BORDER_STYLES = [
  { id: "crisp", name: "Classic Crisp (4px)", plan: "FREE" },
  { id: "rounded", name: "Modern Rounded (12px)", plan: "FREE" },
  { id: "subtle", name: "Subtle Soft (8px)", plan: "PRO" },
  { id: "double", name: "Executive Double Line", plan: "PREMIUM" },
];

export const INVOICE_TEMPLATES = [
  { id: "modern", name: "BILZET Professional Navy", isFree: true, accent: "#111111", tag: "FREE" },
  { id: "minimal", name: "Minimal Clean", isFree: false, accent: "#111111", tag: "PRO" },
  { id: "bold_banner", name: "Bold Accent Banner", isFree: false, accent: "#111111", tag: "PREMIUM" },
  { id: "executive", name: "Executive Dual Split", isFree: false, accent: "#111111", tag: "PREMIUM" },
];

export const DEFAULT_INVOICE_SETTINGS = {
  invoiceTitle: "TAX INVOICE",
  invoicePrefix: "INV-2026-",
  invoiceNumberDigits: 4,
  dateFormat: "DD/MM/YYYY",
  currency: "INR",
  currencySymbol: "₹",

  // Business Information
  shopName: "BILZET Retail Mart",
  tagline: "",
  ownerName: "Store Manager",
  phone: "+91 98765 43210",
  email: "billing@bilzet.app",
  address: "123 Commercial Plaza, Main Market",
  city: "Bengaluru",
  state: "Tamil Nadu",
  stateCode: "33",
  pincode: "600001",
  gstin: "33AAAAA0000A1Z5",
  fssai: "",
  logoUrl: "",
  showLogo: true,
  showLogoOnInvoices: true,
  logoWidth: 120,
  logoHeight: 52,
  logoAlign: "left",
  logoLayout: "side",
  signatureUrl: "",
  showSignatory: true,
  showSignatureOnInvoices: true,
  signatureWidth: 140,
  signatureHeight: 48,
  signatureAlign: "right",

  // Table & Columns
  showItemNumber: true,
  showItemName: true,
  showHsn: true,
  showQuantity: true,
  showRate: true,
  showItemDiscount: true,
  showGstPercent: true,
  showTotal: true,
  showWatermark: true,
  watermarkText: "BILZET",

  // Totals Section
  showSubtotal: true,
  showDiscountTotal: true,
  showCgstSgst: true,
  showIgst: true,
  showGrandTotal: true,
  showAmountInWords: true,

  // Bank & UPI
  showBankDetails: true,
  showQrCode: true,
  bankName: "HDFC Bank Ltd",
  accountHolder: "BILZET Retail Mart",
  accountNumber: "50200012345678",
  ifsc: "HDFC0001234",
  upiId: "bilzet@hdfcbank",

  // Notes & Footer
  notes: "Thank you for your business! Please visit us again.",
  terms: "1. Goods once sold are subject to standard return policy within 7 days.\n2. Warranty claims as per manufacturer terms.\n3. All disputes subject to local jurisdiction.",
  signatoryLabel: "Authorized Signatory",
  authorizedPerson: "Authorized Signatory",
};

/**
 * BILZET Professional Tax Invoice Template
 * 
 * Clean, precisely aligned, BILZET-branded invoice template with:
 * - BILZET logo & store information header
 * - Horizontal GSTIN/FSSAI/State strip
 * - "TAX INVOICE" on left, aligned invoice info & payment status card on right
 * - Compact Customer Details panel (Customer Name & Customer Number ONLY)
 * - Itemized table with dark navy-blue header & subtle background watermark
 * - Notes & payment details on left, bill summary on right
 * - Clean footer with BILZET branding
 * - Real downloadable PDF export & native print support
 */
// Helper to normalize relative /api asset URLs to full backend URLs
export const resolveAssetUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  if (
    url.startsWith("data:") ||
    url.startsWith("blob:") ||
    url.startsWith("http://") ||
    url.startsWith("https://")
  ) {
    return url;
  }
  const backendBase = (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL)
    ? import.meta.env.VITE_API_URL.replace(/\/api\/v1\/?$/, "")
    : "http://localhost:5000";
  return `${backendBase}${url.startsWith("/") ? "" : "/"}${url}`;
};

export default function TaxInvoice({
  invoice,
  shopSettings = {},
  customizationSettings = {},
  plan = "Free",
  onClose,
  isModal = false,
  showActions = true,
  lastChangedField = "",
  lastChangeTitle = "",
  editableBranding = false,
  activeBrandingSection = null,
  onEditLogo,
  onEditSignature,
}) {
  const printRef = useRef(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [sharingWhatsApp, setSharingWhatsApp] = useState(false);
  const [whatsappFeedback, setWhatsappFeedback] = useState(null);
  const [showDirectWhatsAppModal, setShowDirectWhatsAppModal] = useState(false);
  const [logoLoadFailed, setLogoLoadFailed] = useState(false);
  const [signatureLoadFailed, setSignatureLoadFailed] = useState(false);

  // Merge shopSettings with customizationSettings and fallback defaults (strip nested .settings wrapper)
  const cleanShopSettings = (() => {
    if (!shopSettings) return {};
    const { settings: nested, ...rest } = shopSettings;
    return nested ? { ...rest, ...nested } : rest;
  })();
  const cleanCustomizationSettings = (() => {
    if (!customizationSettings) return {};
    const { settings: nested, ...rest } = customizationSettings;
    return nested ? { ...rest, ...nested } : rest;
  })();

  const settings = {
    ...DEFAULT_INVOICE_SETTINGS,
    ...cleanShopSettings,
    ...cleanCustomizationSettings,
  };

  // Resolve branding URLs: respect explicit "" (removed) in settings instead of falling through with ||
  // Respect explicit empty string ("") when logo/signature is removed in draft or settings
  const rawLogoUrl =
    cleanCustomizationSettings.logoUrl !== undefined
      ? cleanCustomizationSettings.logoUrl
      : cleanShopSettings.logoUrl !== undefined
        ? cleanShopSettings.logoUrl
        : (invoice?.business?.logoUrl || "");

  const rawSignatureUrl =
    cleanCustomizationSettings.signatureUrl !== undefined
      ? cleanCustomizationSettings.signatureUrl
      : cleanShopSettings.signatureUrl !== undefined
        ? cleanShopSettings.signatureUrl
        : (invoice?.business?.signatureUrl || "");

  const resolvedLogoUrl = resolveAssetUrl(rawLogoUrl);
  const resolvedSignatureUrl = resolveAssetUrl(rawSignatureUrl);

  useEffect(() => {
    setLogoLoadFailed(false);
  }, [resolvedLogoUrl]);

  useEffect(() => {
    setSignatureLoadFailed(false);
  }, [resolvedSignatureUrl]);

  // Independent visibility toggles
  const isLogoEnabled =
    settings.showLogoOnInvoices !== undefined
      ? Boolean(settings.showLogoOnInvoices)
      : (cleanShopSettings?.showLogoOnInvoices !== undefined
        ? Boolean(cleanShopSettings.showLogoOnInvoices)
        : (settings.showLogo !== undefined ? Boolean(settings.showLogo) : Boolean(resolvedLogoUrl)));

  // Detect if rendering a Quotation vs an Invoice
  const isQuotationDoc = Boolean(
    invoice?.quotationNumber ||
    invoice?.documentType === "quotation" ||
    invoice?.type === "quotation" ||
    settings.documentType === "quotation"
  );

  const isSignatureEnabled = isQuotationDoc
    ? (settings.showSignatureOnQuotations !== undefined
      ? Boolean(settings.showSignatureOnQuotations)
      : (cleanShopSettings?.showSignatureOnQuotations !== undefined
        ? Boolean(cleanShopSettings.showSignatureOnQuotations)
        : Boolean(resolvedSignatureUrl)))
    : (settings.showSignatureOnInvoices !== undefined
      ? Boolean(settings.showSignatureOnInvoices)
      : (cleanShopSettings?.showSignatureOnInvoices !== undefined
        ? Boolean(cleanShopSettings.showSignatureOnInvoices)
        : (settings.showSignatory !== undefined ? Boolean(settings.showSignatory) : Boolean(resolvedSignatureUrl))));

  const shouldDisplayLogo = isLogoEnabled && Boolean(resolvedLogoUrl) && !logoLoadFailed;
  const shouldDisplaySignature = isSignatureEnabled && Boolean(resolvedSignatureUrl) && !signatureLoadFailed;

  // Sanitize and clean document title
  const rawTitle = isQuotationDoc
    ? (settings.quotationTitle || "QUOTATION")
    : (settings.invoiceTitle || "TAX INVOICE");
  const displayTitle =
    rawTitle.includes("TAX INVOICESUPER") || rawTitle.includes("SUPER TAX INVOICE")
      ? "TAX INVOICE"
      : rawTitle.trim() || (isQuotationDoc ? "QUOTATION" : "TAX INVOICE");

  // Customer bills must not display subscription-tier promotional watermarks
  const isWatermarkVisible = false;

  // Dynamic Store Information from currently selected store / settings
  const storeName =
    invoice?.business?.name ||
    shopSettings?.shopName ||
    shopSettings?.storeName ||
    settings?.shopName ||
    "BILZET Retail Mart";

  const storeAddress =
    invoice?.business?.address ||
    shopSettings?.address ||
    shopSettings?.storeLocation ||
    settings?.address ||
    "123 Commercial Plaza, Main Market";

  const storeCity =
    shopSettings?.city ||
    settings?.city ||
    "";

  const storeState =
    invoice?.business?.state ||
    shopSettings?.state ||
    settings?.state ||
    "Tamil Nadu";

  const storeStateCode =
    invoice?.business?.stateCode ||
    shopSettings?.stateCode ||
    settings?.stateCode ||
    "33";

  const storePinCode =
    shopSettings?.pincode ||
    shopSettings?.pinCode ||
    settings?.pincode ||
    "";

  const cityStatePin = [
    storeCity,
    storeState,
    storePinCode ? `PIN: ${storePinCode}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  const gstin =
    invoice?.business?.gstin ||
    shopSettings?.gstin ||
    settings?.gstin ||
    "33AAAAA0000A1Z5";

  const fssai =
    shopSettings?.fssai ||
    settings?.fssai ||
    "";

  // Parse items safely with calculations
  const rawItems = invoice?.items && invoice.items.length > 0 ? invoice.items : null;

  const items = rawItems
    ? rawItems.map((item, idx) => {
      const qty = Number(item.quantity !== undefined ? item.quantity : (item.qty || 1));
      const rate = Number(item.rate !== undefined ? item.rate : (item.price || item.sellingPrice || item.unitPrice || 0));
      const gst = Number(
        item.gstRate !== undefined
          ? item.gstRate
          : item.taxPercent !== undefined
            ? item.taxPercent
            : item.taxRate !== undefined
              ? item.taxRate
              : item.gst || 0
      );
      const discount = Number(item.discount || 0);
      const taxable = (rate * qty) - discount;
      const taxAmt = Number(
        item.taxAmount !== undefined
          ? item.taxAmount
          : (taxable * gst) / 100
      );
      const total = Number(
        item.total !== undefined
          ? item.total
          : item.totalPrice !== undefined
            ? item.totalPrice
            : taxable + taxAmt
      );

      return {
        id: item.id || item._id || idx + 1,
        name: item.name || item.productName || item.product?.name || "Sample Product",
        code: item.code || item.sku || item.product?.code || `SKU-${idx + 1}`,
        hsn: item.hsn || item.hsnCode || item.sku || "1904",
        unit: item.unit || "pcs",
        qty,
        originalQuantity: Number(item.originalQuantity || qty),
        returnedQuantity: Number(item.returnedQuantity || 0),
        rate,
        discount,
        gst,
        taxable,
        taxAmt,
        total,
        image: item.image || item.imageUrl || item.product?.image || null,
      };
    })
    : [
      {
        id: 1,
        name: "Premium Basmati Rice (5kg)",
        code: "RIC-001",
        hsn: "1006",
        unit: "bag",
        qty: 2,
        rate: 550.0,
        discount: 50.0,
        gst: 5,
        taxable: 1050.0,
        taxAmt: 52.5,
        total: 1102.5,
      },
      {
        id: 2,
        name: "Organic Whole Wheat Flour (10kg)",
        code: "WHT-002",
        hsn: "1101",
        unit: "bag",
        qty: 1,
        rate: 420.0,
        discount: 20.0,
        gst: 5,
        taxable: 400.0,
        taxAmt: 20.0,
        total: 420.0,
      },
      {
        id: 3,
        name: "Cold-Pressed Groundnut Oil (1L)",
        code: "OIL-003",
        hsn: "1508",
        unit: "btl",
        qty: 2,
        rate: 240.0,
        discount: 0.0,
        gst: 12,
        taxable: 480.0,
        taxAmt: 57.6,
        total: 537.6,
      },
    ];

  const calculatedSubtotal = items.reduce((acc, i) => acc + (i.rate * i.qty), 0);
  const calculatedDiscount = items.reduce((acc, i) => acc + i.discount, 0);
  const calculatedTaxable = items.reduce((acc, i) => acc + i.taxable, 0);
  const calculatedTax = items.reduce((acc, i) => acc + i.taxAmt, 0);
  const calculatedGrandTotal = items.reduce((acc, i) => acc + i.total, 0);

  const subtotalVal = invoice?.subtotal !== undefined ? Number(invoice.subtotal) : calculatedSubtotal;
  const discountTotalVal = invoice?.discountTotal !== undefined ? Number(invoice.discountTotal) : calculatedDiscount;
  const taxableVal = invoice?.taxableAmount !== undefined ? Number(invoice.taxableAmount) : calculatedTaxable;
  const grandTotalVal = invoice?.grandTotal !== undefined ? Number(invoice.grandTotal) : calculatedGrandTotal;
  const isInterState = invoice?.isInterState || false;
  const totalTaxAmt = invoice?.tax !== undefined ? Number(invoice.tax) : invoice?.taxTotal !== undefined ? Number(invoice.taxTotal) : calculatedTax;

  const cgstVal = invoice?.cgst !== undefined ? Number(invoice.cgst) : (isInterState ? 0 : totalTaxAmt / 2);
  const sgstVal = invoice?.sgst !== undefined ? Number(invoice.sgst) : (isInterState ? 0 : totalTaxAmt / 2);
  const igstVal = invoice?.igst !== undefined ? Number(invoice.igst) : (isInterState ? totalTaxAmt : 0);

  // Authoritative Payment Status
  const rawPaymentStatus = (invoice?.paymentStatus || invoice?.status || "PAID").toUpperCase();
  let paymentStatus = "UNPAID";
  if (rawPaymentStatus === "PAID" || rawPaymentStatus === "COMPLETED") {
    paymentStatus = "PAID";
  } else if (
    rawPaymentStatus === "PARTIALLY_PAID" ||
    rawPaymentStatus === "PARTIALLY PAID" ||
    rawPaymentStatus === "PARTIAL"
  ) {
    paymentStatus = "PARTIALLY PAID";
  } else if (rawPaymentStatus === "PENDING") {
    paymentStatus = "PENDING";
  } else {
    paymentStatus = "UNPAID";
  }

  const roundOffVal = Number(invoice?.roundOff !== undefined ? invoice.roundOff : 0);
  const returnedAmountVal = Number(invoice?.totalReturnedAmount || invoice?.returnedAmount || 0);
  const netPayableVal = Number(
    invoice?.total !== undefined
      ? invoice.total
      : invoice?.netPayable !== undefined
        ? invoice.netPayable
        : Math.max(0, grandTotalVal - returnedAmountVal + roundOffVal)
  );

  const receivedVal =
    invoice?.paidAmount !== undefined
      ? Number(invoice.paidAmount)
      : invoice?.received !== undefined
        ? Number(invoice.received)
        : paymentStatus === "PAID"
          ? netPayableVal
          : 0;

  const balanceDueVal =
    invoice?.balanceDue !== undefined
      ? Number(invoice.balanceDue)
      : invoice?.outstandingBalance !== undefined
        ? Number(invoice.outstandingBalance)
        : Math.max(0, netPayableVal - receivedVal);

  const invNumber = isQuotationDoc
    ? (invoice?.quotationNumber || invoice?.number || invoice?.billNumber || `${settings.quotationPrefix || "QUO-2026-"}0001`)
    : (invoice?.invoiceNumber || invoice?.billNumber || `${settings.invoicePrefix || "INV-2026-"}0001`);

  // Quotation Validity Formatted
  const quotationValidityFormatted = () => {
    const raw = invoice?.expiryDate || invoice?.validUntil;
    if (!raw) return "15 Days from Date of Issue";
    try {
      const d = new Date(raw);
      if (isNaN(d.getTime())) return String(raw);
      return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return String(raw);
    }
  };

  const quotationStatus = (invoice?.status || "DRAFT").toUpperCase();

  // Formatted Date & Time
  const formattedDateTime = () => {
    const raw = invoice?.createdAt || invoice?.date || invoice?.invoiceDate || invoice?.quotationDate;
    if (!raw) {
      const now = new Date();
      return `${now.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" })}, ${now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
    }
    try {
      const d = new Date(raw);
      if (isNaN(d.getTime())) return String(raw);
      const datePart = d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
      const timePart = d.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      });
      return `${datePart}, ${timePart}`;
    } catch {
      return String(raw);
    }
  };

  // Payment Mode & Order Type
  const paymentMode =
    invoice?.paymentMethod ||
    invoice?.paymentMode ||
    (invoice?.payments && invoice.payments.length > 0 ? invoice.payments[0].method : null) ||
    "CASH";

  const orderType =
    invoice?.orderType ||
    (invoice?.type ? String(invoice.type).toUpperCase() : "Retail Sale / POS");

  const paymentRef =
    invoice?.paymentId ||
    invoice?.transactionId ||
    invoice?.reference ||
    (invoice?.payments && invoice.payments.length > 0 ? invoice.payments[0].id : null) ||
    "";

  // Customer Details
  const customerName =
    invoice?.customer?.name ||
    invoice?.customerName ||
    "Walk-in Retail Customer";

  const customerPhone =
    invoice?.customer?.phone ||
    invoice?.mobileNumber ||
    invoice?.customerPhone ||
    invoice?.phone ||
    "Not Provided";

  const customerGstin =
    invoice?.customer?.gstin ||
    invoice?.customerGstin ||
    invoice?.gstin ||
    "";

  const customerAddress =
    invoice?.customer?.address ||
    invoice?.customerAddress ||
    invoice?.billingAddress ||
    invoice?.address ||
    "";

  // UPI payment QR URL using actual configured UPI ID & store details
  const upiPayUrl = `upi://pay?pa=${encodeURIComponent(settings.upiId || "bilzet@hdfcbank")}&pn=${encodeURIComponent(storeName)}&am=${netPayableVal.toFixed(2)}&cu=INR&tn=${encodeURIComponent(invNumber)}`;
  const qrImgSrc = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(upiPayUrl)}`;

  // Native Print
  const handlePrint = () => {
    window.print();
  };

  // Real PDF Download (Generates actual downloadable PDF file)
  const handleDownloadPdf = async () => {
    if (!printRef.current || downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const element = printRef.current;
      // Preload all images before capturing canvas to ensure logo & signature render flawlessly in PDF
      await preloadPrintableImages(element);

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#FFFFFF",
        onclone: (clonedDoc, clonedElement) => {
          sanitizeClonedDocumentForPdf(clonedDoc, clonedElement);
        },
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight, undefined, "FAST");
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight, undefined, "FAST");
        heightLeft -= pageHeight;
      }

      const safeDocNum = (invNumber || (isQuotationDoc ? "QUOTATION" : "TAX_INVOICE")).replace(/[^a-zA-Z0-9_-]/g, "_");
      pdf.save(`BILZET_${isQuotationDoc ? "Quotation" : "Invoice"}_${safeDocNum}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      window.print();
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Share Official Document via WhatsApp (Document Attachment Flow)
  const handleShareWhatsApp = async () => {
    if (!printRef.current || sharingWhatsApp || downloadingPdf) return;
    setSharingWhatsApp(true);
    setWhatsappFeedback(null);
    try {
      const element = printRef.current;
      await preloadPrintableImages(element);

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#FFFFFF",
        onclone: (clonedDoc, clonedElement) => {
          sanitizeClonedDocumentForPdf(clonedDoc, clonedElement);
        },
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight, undefined, "FAST");
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight, undefined, "FAST");
        heightLeft -= pageHeight;
      }

      const safeDocNum = (invNumber || (isQuotationDoc ? "QUOTATION" : "TAX_INVOICE")).replace(/[^a-zA-Z0-9_-]/g, "_");
      const docLabel = isQuotationDoc ? "Quotation" : "Invoice";
      const fileName = `BILZET_${docLabel}_${safeDocNum}.pdf`;
      const pdfBlob = pdf.output("blob");
      const pdfFile = new File([pdfBlob], fileName, { type: "application/pdf" });

      let rawPhone = (customerPhone || "").replace(/\D/g, "");
      if (rawPhone.length === 10) rawPhone = "91" + rawPhone;

      const shopName = shopDetails?.shopName || shopDetails?.businessName || settings?.shopName || "BILZET Retail";
      const totalAmount = Number(invoice?.grandTotal || invoice?.total || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const captionText = `Dear ${customerName || "Valued Customer"},\n\nThank you for your business at ${shopName}! Please find attached your official ${docLabel.toUpperCase()} #${invNumber} for Rs. ${totalAmount}.\n\nFor any queries, please reach out to us.`;

      // 1. Mobile Web Share API: Attaches PDF directly into WhatsApp app
      if (typeof navigator !== "undefined" && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        try {
          await navigator.share({
            title: `${docLabel} ${invNumber}`,
            text: captionText,
            files: [pdfFile],
          });
          setWhatsappFeedback("Document shared to WhatsApp!");
          setTimeout(() => setWhatsappFeedback(null), 3000);
          return;
        } catch (shareErr) {
          if (shareErr.name === "AbortError") return;
          console.warn("Navigator share failed, using WhatsApp Web fallback:", shareErr);
        }
      }

      // 2. Desktop WhatsApp Web Flow: Downloads PDF & opens WhatsApp Web chat
      pdf.save(fileName);
      const waUrl = rawPhone
        ? `https://web.whatsapp.com/send?phone=${rawPhone}&text=${encodeURIComponent(captionText)}`
        : `https://web.whatsapp.com/send?text=${encodeURIComponent(captionText)}`;

      window.open(waUrl, "_blank");
      setWhatsappFeedback(`PDF saved as "${fileName}". WhatsApp Web opened for ${customerName || "Customer"}! Click paperclip to attach.`);
      setTimeout(() => setWhatsappFeedback(null), 5000);
    } catch (err) {
      console.error("WhatsApp share failed:", err);
      setWhatsappFeedback("Failed to generate PDF for WhatsApp.");
      setTimeout(() => setWhatsappFeedback(null), 4000);
    } finally {
      setSharingWhatsApp(false);
    }
  };

  return (
    <div
      className={`${isModal
        ? "fixed inset-0 z-50 overflow-y-auto bg-[var(--ink)]/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5 print:p-0 print:bg-white print:static"
        : "w-full"
        }`}
    >
      <div
        className={`bg-white max-w-[850px] w-full overflow-hidden relative flex flex-col my-auto border transition-all ${isModal
          ? "rounded-2xl shadow-2xl border-[var(--border-strong)] print:border-none print:shadow-none print:rounded-none max-h-[94vh]"
          : "rounded-xl shadow-md border-[var(--border)]"
          }`}
      >
        {/* ══════════════════════════════════════════════════
            TOP ACTION BAR (Hidden in print)
        ══════════════════════════════════════════════════ */}
        {showActions && (
          <div className="bg-[#EAF7F0] text-[#111111] px-5 sm:px-6 py-2.5 flex items-center justify-between print:hidden shrink-0 border-b border-[#F7F8F7] select-none">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[var(--ink)] animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#111111]">
                {settings.invoiceTitle || "TAX INVOICE"} &middot; {invNumber}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#F7F8F7] hover:bg-[#F7F8F7] text-[#111111] border border-[#F7F8F7] shadow-2xs transition active:scale-95 cursor-pointer"
                title="Print Invoice"
              >
                <Printer size={13} />
                <span>Print</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf || sharingWhatsApp}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-white hover:bg-[#EAF7F0] text-[#111111] border border-[#F7F8F7] transition active:scale-95 cursor-pointer disabled:opacity-60 shadow-2xs"
                title="Download official PDF file"
              >
                {downloadingPdf ? (
                  <>
                    <Loader2 size={13} className="animate-spin text-[#111111]" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Download size={13} />
                    <span>Export PDF</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={!isQuotationDoc ? () => setShowDirectWhatsAppModal(true) : handleShareWhatsApp}
                disabled={sharingWhatsApp || downloadingPdf}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#111111] hover:bg-[#111111] text-white shadow-2xs transition active:scale-95 cursor-pointer disabled:opacity-60"
                title={customerPhone ? `Send official ${isQuotationDoc ? "Quotation" : "Invoice"} PDF to ${customerPhone} via WhatsApp` : "Share PDF via WhatsApp"}
              >
                {sharingWhatsApp ? (
                  <>
                    <Loader2 size={13} className="animate-spin text-white" />
                    <span>Preparing...</span>
                  </>
                ) : (
                  <>
                    <MessageCircle size={13} className="fill-current" />
                    <span>WhatsApp</span>
                  </>
                )}
              </button>

              {isModal && onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-[#111111] hover:text-[#111111] hover:bg-[#EAF7F0] transition ml-1 cursor-pointer"
                  title="Close Preview"
                >
                  <X size={17} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* WhatsApp Real-time User Feedback Banner */}
        {whatsappFeedback && (
          <div className="bg-[#EAF7F0] text-[#111111] px-5 py-2 text-xs font-semibold flex items-center justify-between border-b border-[#E7EAE8]/40 print:hidden select-none animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={14} className="text-[#111111] shrink-0" />
              <span>{whatsappFeedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setWhatsappFeedback(null)}
              className="p-1 rounded-md text-[#111111] hover:bg-[var(--ink)]/5 transition cursor-pointer"
              title="Dismiss"
            >
              <X size={13} />
            </button>
          </div>
        )}

        {/* ══════════════════════════════════════════════════
            PRINTABLE A4 INVOICE SHEET (BILZET BRANDED)
        ══════════════════════════════════════════════════ */}
        <div className={isModal ? "overflow-y-auto flex-1 print:overflow-visible" : "w-full"}>
          <div
            ref={printRef}
            id="printable-tax-invoice"
            className={`@container relative bg-white text-[var(--text-heading)] text-xs p-5 sm:p-8 space-y-4 print:p-6 print:m-0 print:border-none ${settings.paperSize === "Thermal 80mm"
              ? "max-w-[340px] mx-auto text-[11px]"
              : settings.paperSize === "Thermal 58mm"
                ? "max-w-[260px] mx-auto text-[10px]"
                : ""
              }`}
            style={{
              fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
              color: "#111111",
            }}
          >
            {/* ── 1. Store Information & Business Logo (Left) + Fixed BILZET Logo (Top Right) ── */}
            {(() => {
              const isThermal = Boolean(settings.paperSize?.includes("Thermal"));
              const safeLogoWidth = Math.min(isThermal ? 110 : 240, Math.max(36, Number(settings.logoWidth || 120)));
              const safeLogoHeight = Math.min(isThermal ? 56 : 120, Math.max(24, Number(settings.logoHeight || 52)));
              const logoAlignJustify =
                settings.logoAlign === "center"
                  ? "justify-center"
                  : settings.logoAlign === "right"
                    ? "justify-end"
                    : "justify-start";
              const isTopLogoLayout = settings.logoLayout === "top" || isThermal;

              return (
                <div className="flex flex-row items-start justify-between gap-3 pb-3 border-b border-[var(--border)]">
                  {/* Left Side: Customizable Business Logo + Store Information */}
                  <div
                    className={`min-w-0 flex-1 flex ${isTopLogoLayout ? "flex-col gap-2" : "flex-col sm:flex-row sm:items-center gap-3"
                      }`}
                  >
                    {(shouldDisplayLogo || editableBranding) && (
                      <div
                        onClick={editableBranding ? () => onEditLogo?.() : undefined}
                        title={editableBranding ? "Click to customize Business Logo (Left Side)" : undefined}
                        className={`shrink-0 flex items-center ${logoAlignJustify} ${editableBranding
                          ? `cursor-pointer group relative rounded-lg p-1 transition ${activeBrandingSection === "logo"
                            ? "ring-2 ring-[var(--slate-600)] bg-[var(--slate-50)]/40"
                            : "hover:ring-2 hover:ring-[var(--slate-600)]/70 hover:bg-[var(--slate-50)]/20"
                          }`
                          : ""
                          }`}
                        style={isTopLogoLayout ? { width: "100%" } : undefined}
                      >
                        {shouldDisplayLogo ? (
                          <img
                            key={resolvedLogoUrl}
                            src={resolvedLogoUrl}
                            alt={storeName}
                            crossOrigin="anonymous"
                            style={{
                              width: `${safeLogoWidth}px`,
                              height: `${safeLogoHeight}px`,
                              maxWidth: "100%",
                              objectFit: "contain",
                            }}
                            className="rounded"
                            onError={() => setLogoLoadFailed(true)}
                          />
                        ) : (
                          <div className="px-2.5 py-2 border border-dashed border-[var(--slate-200)] rounded-lg text-[10px] font-semibold text-[var(--slate-600)] bg-[var(--slate-50)]/50 whitespace-nowrap">
                            + Add Business Logo
                          </div>
                        )}
                        {editableBranding && (
                          <span className="pointer-events-none absolute -top-2 left-1 px-1.5 py-0.5 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] text-[9px] font-semibold opacity-0 group-hover:opacity-100 transition shadow-xs whitespace-nowrap">
                            Edit Logo
                          </span>
                        )}
                      </div>
                    )}

                    <div
                      className={`min-w-0 flex-1 space-y-0.5 ${shouldDisplayLogo && !isTopLogoLayout ? "sm:border-l sm:border-[var(--border)] sm:pl-3" : ""
                        }`}
                    >
                      <h2 className="text-sm sm:text-base font-extrabold text-[#111111] tracking-tight uppercase leading-snug">
                        {storeName}
                      </h2>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-tight">
                        {storeAddress}
                      </p>
                      {cityStatePin && (
                        <p className="text-[11px] text-[var(--text-secondary)] leading-tight">
                          {cityStatePin}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Top Right: Permanently Fixed, Non-Editable BILZET Logo */}
                  <div className="shrink-0 ml-auto flex items-start justify-end pt-0.5 select-none pointer-events-none">
                    <img
                      src="/assets/bilzet-logo-dark.png"
                      alt="BILZET"
                      className={`${isThermal ? "h-6 max-w-[78px]" : "h-9 sm:h-11 max-w-[130px]"
                        } w-auto object-contain`}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = "/assets/bilzet-logo-main.png";
                      }}
                    />
                  </div>
                </div>
              );
            })()}

            {/* ── 2. Horizontal Information Strip (GSTIN, FSSAI, State) ── */}
            <div className="bg-[#EAF7F0] border border-[#F7F8F7] rounded-lg px-4 py-2 flex flex-wrap items-center justify-between gap-2.5 text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-[var(--text-secondary)] uppercase tracking-wider text-[10px]">GSTIN:</span>
                <span className="font-mono font-bold text-[#111111]">{gstin}</span>
              </div>

              {fssai && (
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[var(--text-secondary)] uppercase tracking-wider text-[10px]">FSSAI:</span>
                  <span className="font-mono font-semibold text-[var(--text-heading)]">{fssai}</span>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <span className="font-bold text-[var(--text-secondary)] uppercase tracking-wider text-[10px]">State &amp; Code:</span>
                <span className="font-semibold text-[var(--text-heading)]">
                  {storeState} {storeStateCode ? `(Code: ${storeStateCode})` : ""}
                </span>
              </div>
            </div>

            {/* ── 3. Document Title & Status Header Row ── */}
            <div className="flex items-center justify-between gap-3 pt-1">
              {/* Left: Document Title & Notice Badge */}
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-black text-[#111111] tracking-tight uppercase leading-tight truncate">
                  {isQuotationDoc ? "QUOTATION" : displayTitle}
                </h1>
                {isQuotationDoc ? (
                  <span className="inline-block px-3 py-1 mt-1 rounded bg-[var(--slate-50)] text-[var(--text-heading)] text-[10px] font-black uppercase tracking-wider border border-[var(--slate-200)] shadow-2xs">
                    QUOTATION — NOT A TAX INVOICE
                  </span>
                ) : (
                  <span className="inline-block px-2.5 py-0.5 mt-1 rounded bg-[#EAF7F0] text-[#111111] text-[10px] font-bold uppercase tracking-wider border border-[#E7EAE8]">
                    Original for Recipient
                  </span>
                )}
              </div>

              {/* Right: Status Badge (Quotation Status vs Invoice Payment Status) */}
              {isQuotationDoc ? (
                <div
                  className={`px-3 py-1.5 rounded-xl border text-center shrink-0 shadow-2xs whitespace-nowrap ${quotationStatus === "ACCEPTED"
                    ? "bg-[#EAF7F0] border-[#F7F8F7] text-[#111111]"
                    : quotationStatus === "SENT"
                      ? "bg-[#EAF7F0] border-[#E7EAE8] text-[#111111]"
                      : quotationStatus === "REJECTED"
                        ? "bg-[#F7F8F7] border-[#E7EAE8] text-[#111111]"
                        : quotationStatus === "EXPIRED"
                          ? "bg-[#EAF7F0] border-[#F7F8F7] text-[#111111]"
                          : "bg-[var(--slate-50)] border-[var(--border)] text-[var(--text-body)]"
                    }`}
                >
                  <div className="flex items-center justify-center gap-1.5 font-black text-xs uppercase tracking-wider">
                    <FileText size={13} />
                    <span>STATUS: {quotationStatus}</span>
                  </div>
                  <div className="text-[9px] font-mono text-[var(--text-secondary)] mt-0.5">
                    Valid Until: {quotationValidityFormatted()}
                  </div>
                </div>
              ) : (
                <div
                  className={`px-3 py-1.5 rounded-xl border text-center shrink-0 shadow-2xs whitespace-nowrap ${paymentStatus === "PAID"
                    ? "bg-[#EAF7F0] border-[#F7F8F7] text-[#111111]"
                    : paymentStatus === "PARTIALLY PAID"
                      ? "bg-[#EAF7F0] border-[#F7F8F7] text-[#111111]"
                      : "bg-[#F7F8F7] border-[#E7EAE8] text-[#111111]"
                    }`}
                >
                  <div className="flex items-center justify-center gap-1.5 font-black text-xs uppercase tracking-wider">
                    {paymentStatus === "PAID" && <CheckCircle2 size={13} />}
                    {paymentStatus === "PARTIALLY PAID" && <AlertCircle size={13} />}
                    <span>{paymentStatus}</span>
                  </div>
                  {paymentRef && (
                    <div className="text-[9px] font-mono text-[var(--text-secondary)] mt-0.5 truncate max-w-[110px]">
                      Ref: {paymentRef}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── 3B. Aligned Document Metadata Card ── */}
            <div className="bg-[#EAF7F0] border border-[#F7F8F7] rounded-xl px-4 py-2.5 text-xs shadow-2xs">
              <div className="grid grid-cols-2 @2xl:grid-cols-4 print:grid-cols-4 gap-x-4 gap-y-2">
                <div className="flex items-center gap-1.5 whitespace-nowrap min-w-0">
                  <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider shrink-0">
                    {isQuotationDoc ? "Quotation No:" : "Invoice No:"}
                  </span>
                  <span className="font-mono font-extrabold text-[#111111] text-xs truncate">
                    {invNumber}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 whitespace-nowrap min-w-0">
                  <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider shrink-0">
                    {isQuotationDoc ? "Quotation Date:" : "Date:"}
                  </span>
                  <span className="font-mono text-[var(--text-heading)] text-[11px] truncate">
                    {formattedDateTime()}
                  </span>
                </div>

                {isQuotationDoc ? (
                  <>
                    <div className="flex items-center gap-1.5 whitespace-nowrap min-w-0">
                      <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider shrink-0">
                        Valid Until:
                      </span>
                      <span className="font-bold text-[var(--text-heading)] text-[11px] truncate">
                        {quotationValidityFormatted()}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 whitespace-nowrap min-w-0">
                      <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider shrink-0">
                        Doc Type:
                      </span>
                      <span className="text-[var(--text-heading)] font-bold uppercase text-[11px] truncate">
                        Official Quotation
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-1.5 whitespace-nowrap min-w-0">
                      <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider shrink-0">
                        Payment:
                      </span>
                      <span className="font-bold text-[var(--text-heading)] uppercase text-[11px] truncate">
                        {paymentMode}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 whitespace-nowrap min-w-0">
                      <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider shrink-0">
                        Order Type:
                      </span>
                      <span className="text-[var(--text-heading)] text-[11px] truncate">
                        {orderType || "Retail Sale / POS"}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* ── 4. Customer Details Section (Name, Contact, GSTIN, Address) ── */}
            <div className="bg-[#EAF7F0] border border-[#F7F8F7] rounded-xl px-4 py-2.5 text-xs shadow-2xs space-y-1.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider shrink-0 whitespace-nowrap">
                    Customer Name:
                  </span>
                  <span className="font-bold text-[var(--text-heading)] truncate">
                    {customerName && customerName.trim() ? customerName : "Walk-in Retail Customer"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                  <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider shrink-0 whitespace-nowrap">
                    Contact Number:
                  </span>
                  <span className="font-mono font-bold text-[var(--text-heading)] tracking-wide whitespace-nowrap">
                    {customerPhone && customerPhone.trim() ? customerPhone : "+91 98000 00000"}
                  </span>
                </div>
              </div>
              {(customerGstin || customerAddress) && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-[var(--border)]/70 text-[11px]">
                  {customerGstin && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">Customer GSTIN:</span>
                      <span className="font-mono font-bold text-[#111111]">{customerGstin}</span>
                    </div>
                  )}
                  {customerAddress && (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider shrink-0">Billing Address:</span>
                      <span className="text-[var(--text-body)] truncate">{customerAddress}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── 5. Itemized Invoice Table with Navy Header & BILZET Watermark ── */}
            <div className="relative border border-[#F7F8F7] rounded-xl overflow-hidden shadow-2xs">
              {/* Subtle BILZET Watermark Centered Behind Table Content */}
              {isWatermarkVisible && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden">
                  <span
                    className="text-7xl sm:text-9xl font-black uppercase tracking-[0.25em] text-[#111111] transform -rotate-15 select-none"
                    style={{ opacity: 0.045 }}
                  >
                    {settings.watermarkText || "BILZET"}
                  </span>
                </div>
              )}

              <div className="overflow-x-auto relative z-10">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-[#111111] text-white font-bold text-[11px] uppercase tracking-wider">
                      <th className="py-2.5 px-2 text-center w-[5%] border-r border-[#111111]/50">#</th>
                      <th className="py-2.5 px-3 text-left w-[33%] border-r border-[#111111]/50">Item Name</th>
                      <th className="py-2.5 px-2 text-center w-[11%] border-r border-[#111111]/50">HSN Code</th>
                      <th className="py-2.5 px-2 text-center w-[8%] border-r border-[#111111]/50">Qty</th>
                      <th className="py-2.5 px-2.5 text-right w-[12%] border-r border-[#111111]/50">Unit Price (₹)</th>
                      <th className="py-2.5 px-2 text-right w-[10%] border-r border-[#111111]/50">Discount (₹)</th>
                      <th className="py-2.5 px-2 text-center w-[9%] border-r border-[#111111]/50">Tax Rate</th>
                      <th className="py-2.5 px-3 text-right w-[12%]">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)] bg-white/95 text-[var(--text-heading)]">
                    {items.map((item, idx) => (
                      <tr
                        key={item.id || idx}
                        className={idx % 2 === 0 ? "bg-white" : "bg-[#EAF7F0]/60"}
                      >
                        <td className="py-2 px-2 text-center border-r border-[var(--border)] text-[var(--text-secondary)] font-mono text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3 border-r border-[var(--border)] font-medium text-[var(--text-heading)]">
                          <div className="flex items-center gap-2">
                            {item.image && (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-7 h-7 object-cover rounded-md shrink-0 border border-[var(--border)]"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-[var(--text-heading)] leading-snug truncate">
                                {item.name}
                              </p>
                              {item.code && (
                                <p className="text-[10px] font-mono text-[var(--text-muted)]">
                                  {item.code}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-2 px-2 text-center border-r border-[var(--border)] font-mono text-[var(--text-secondary)] text-[11px]">
                          {item.hsn || "—"}
                        </td>
                        <td className="py-2 px-2 text-center border-r border-[var(--border)] font-bold text-[var(--text-heading)] font-mono">
                          {item.qty} {item.unit ? <span className="text-[10px] font-normal text-[var(--text-secondary)]">{item.unit}</span> : ""}
                        </td>
                        <td className="py-2 px-2.5 text-right border-r border-[var(--border)] font-mono text-[var(--text-body)]">
                          {Number(item.rate).toFixed(2)}
                        </td>
                        <td className="py-2 px-2 text-right border-r border-[var(--border)] font-mono text-[var(--slate-600)] font-medium">
                          {item.discount > 0 ? `-${Number(item.discount).toFixed(2)}` : "0.00"}
                        </td>
                        <td className="py-2 px-2 text-center border-r border-[var(--border)] font-mono text-[var(--text-body)] text-[11px]">
                          {item.gst}%
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-[#111111]">
                          {Number(item.total).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── 6. Notes and Bill Summary (Two Column Layout) ── */}
            <div className="grid grid-cols-1 @lg:grid-cols-2 print:grid-cols-2 gap-4 items-start pt-1">
              {/* Left Column: Notes & Settlement Panel */}
              <div className="space-y-3">
                {/* Notes Panel */}
                <div className="bg-[#EAF7F0] border border-[#F7F8F7] rounded-xl p-3 text-xs space-y-1">
                  <p className="font-bold uppercase tracking-wider text-[10px] text-[var(--text-secondary)]">
                    {isQuotationDoc ? "Quotation Notes & Remarks:" : "Notes & Remarks:"}
                  </p>
                  <p className="text-[11px] text-[var(--text-body)] leading-relaxed whitespace-pre-line">
                    {invoice?.notes ||
                      (isQuotationDoc
                        ? "Thank you for considering our proposal. Valid for 15 days from date of issue."
                        : settings.notes || settings.thankYouMessage || "Thank you for your business. Please visit us again.")}
                  </p>
                  {(invoice?.terms || settings.terms) && (
                    <div className="pt-1.5 border-t border-[var(--border)] mt-1.5">
                      <p className="font-bold uppercase tracking-wider text-[9px] text-[var(--text-secondary)]">
                        Terms &amp; Conditions:
                      </p>
                      <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                        {invoice?.terms ||
                          (isQuotationDoc
                            ? "1. Prices are valid until quotation expiry date.\n2. Payment terms as agreed upon invoice creation.\n3. Taxes as applicable at time of invoicing."
                            : settings.terms)}
                      </p>
                    </div>
                  )}
                </div>

                {/* Settlement Panel (Bank Details for Invoices with UPI QR; Bank Info only for Quotations) */}
                {settings.showBankDetails !== false && (
                  <div className="bg-[#EAF7F0] border border-[#E7EAE8] rounded-xl p-3 flex items-center justify-between text-xs text-[var(--text-body)] shadow-2xs">
                    <div className="space-y-1 pr-2 min-w-0">
                      <p className="font-bold uppercase tracking-wider text-[#111111] text-[10px] flex items-center gap-1.5">
                        <Building2 size={12} className="text-[#111111]" />
                        <span>{isQuotationDoc ? "Settlement Account Details" : "Bank & UPI Settlement"}</span>
                      </p>
                      <div className="space-y-0.5 text-[11px]">
                        <p className="truncate">
                          <span className="font-semibold text-[var(--text-body)]">Bank:</span>{" "}
                          <span className="text-[var(--text-heading)] font-medium">{settings.bankName || "HDFC Bank Ltd"}</span>
                        </p>
                        <p>
                          <span className="font-semibold text-[var(--text-body)]">A/C No:</span>{" "}
                          <span className="font-mono font-bold text-[var(--text-heading)]">{settings.accountNumber || "50200012345678"}</span>
                        </p>
                        <p>
                          <span className="font-semibold text-[var(--text-body)]">IFSC:</span>{" "}
                          <span className="font-mono text-[var(--text-heading)]">{settings.ifsc || "HDFC0001234"}</span>
                        </p>
                        {!isQuotationDoc && (
                          <p className="truncate">
                            <span className="font-semibold text-[var(--text-body)]">UPI ID:</span>{" "}
                            <span className="font-mono font-bold text-[#111111]">{settings.upiId || "bilzet@hdfcbank"}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {!isQuotationDoc && settings.showQrCode !== false && (
                      <div className="text-center shrink-0 pl-2 border-l border-[var(--slate-200)]">
                        <img
                          src={qrImgSrc}
                          alt="UPI QR Code"
                          className="w-16 h-16 rounded-lg border border-white bg-white p-0.5 shadow-xs mx-auto"
                        />
                        <span className="text-[9px] font-extrabold text-[#111111] uppercase tracking-wider block mt-1">
                          Scan to Pay
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column: Bill Summary Panel */}
              <div className="space-y-2">
                <div className="bg-[#EAF7F0] border border-[#F7F8F7] rounded-xl p-3.5 space-y-1.5 text-xs text-[var(--text-body)]">
                  <p className="font-bold uppercase tracking-wider text-[10px] text-[var(--text-secondary)] pb-1 border-b border-[var(--border)]">
                    Bill Summary
                  </p>

                  {/* Subtotal */}
                  <div className="flex justify-between py-0.5 text-[var(--text-body)]">
                    <span className="font-medium">Subtotal</span>
                    <span className="font-mono font-semibold text-[var(--text-heading)]">
                      ₹{subtotalVal.toFixed(2)}
                    </span>
                  </div>

                  {/* Total Discount */}
                  {discountTotalVal > 0 && (
                    <div className="flex justify-between py-0.5 text-[var(--slate-600)] font-medium">
                      <span>Total Discount</span>
                      <span className="font-mono font-bold">
                        -₹{discountTotalVal.toFixed(2)}
                      </span>
                    </div>
                  )}

                  {/* Taxable Amount */}
                  <div className="flex justify-between py-0.5 text-[var(--text-body)]">
                    <span className="font-medium">Taxable Amount</span>
                    <span className="font-mono font-semibold text-[var(--text-heading)]">
                      ₹{taxableVal.toFixed(2)}
                    </span>
                  </div>

                  {/* Tax Details */}
                  {!isInterState ? (
                    <>
                      {cgstVal > 0 && (
                        <div className="flex justify-between py-0.5 text-[var(--text-secondary)] text-[11px]">
                          <span>CGST</span>
                          <span className="font-mono">₹{cgstVal.toFixed(2)}</span>
                        </div>
                      )}
                      {sgstVal > 0 && (
                        <div className="flex justify-between py-0.5 text-[var(--text-secondary)] text-[11px]">
                          <span>SGST</span>
                          <span className="font-mono">₹{sgstVal.toFixed(2)}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    igstVal > 0 && (
                      <div className="flex justify-between py-0.5 text-[var(--text-secondary)] text-[11px]">
                        <span>IGST</span>
                        <span className="font-mono">₹{igstVal.toFixed(2)}</span>
                      </div>
                    )
                  )}

                  {/* Round Off */}
                  {roundOffVal !== 0 && (
                    <div className="flex justify-between py-0.5 text-[var(--text-secondary)] text-[11px] font-mono">
                      <span className="font-sans">Round-off</span>
                      <span>{roundOffVal > 0 ? "+" : ""}₹{Number(roundOffVal).toFixed(2)}</span>
                    </div>
                  )}

                  {/* Goods Return Credit */}
                  {returnedAmountVal > 0 && (
                    <div className="flex justify-between py-0.5 text-[var(--text-heading)] font-medium">
                      <span>Returned Goods Credit</span>
                      <span className="font-mono font-bold">-₹{returnedAmountVal.toFixed(2)}</span>
                    </div>
                  )}

                  {/* Visually Prominent Final Total Amount */}
                  <div className="bg-[#EAF7F0] border border-[#E7EAE8] p-2.5 rounded-lg flex items-center justify-between text-[var(--text-heading)] mt-2">
                    <span className="font-black text-xs uppercase tracking-wider text-[#111111]">
                      Total Amount
                    </span>
                    <span className="font-mono text-base sm:text-lg font-black text-[#111111]">
                      ₹{netPayableVal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  {/* Amount in Words */}
                  <div className="pt-1 text-[10px] text-[var(--text-secondary)] italic">
                    <span className="font-bold text-[var(--text-body)] not-italic">In Words: </span>
                    {numberToWordsINR(netPayableVal)}
                  </div>

                  {/* Payments & Balance (Invoices Only) */}
                  {!isQuotationDoc && (
                    <div className="pt-2 border-t border-[var(--border)] space-y-1">
                      <div className="flex justify-between text-[var(--text-body)] text-[11px]">
                        <span className="font-medium">Amount Paid</span>
                        <span className="font-mono font-bold text-[var(--slate-600)]">
                          ₹{receivedVal.toFixed(2)}
                        </span>
                      </div>

                      {balanceDueVal > 0 && (
                        <div className="flex justify-between text-[var(--text-heading)] font-bold text-[11px]">
                          <span>Balance Due</span>
                          <span className="font-mono">
                            ₹{balanceDueVal.toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ── 7. Clean Footer with Authorized Signature ── */}
            <div className="pt-4 border-t border-[var(--border)] flex flex-col sm:flex-row items-end justify-between gap-4 text-xs">
              {/* Left: Computer-generated invoice notice */}
              <div className="pb-1 self-start sm:self-end text-[10px] text-[var(--text-muted)]">
                This is a computer-generated document.
              </div>

              {/* Right: Authorized Signature Area (Bottom Right) */}
              {(() => {
                const safeSigWidth = Math.min(240, Math.max(48, Number(settings.signatureWidth || 140)));
                const safeSigHeight = Math.min(120, Math.max(24, Number(settings.signatureHeight || 48)));
                const sigAlignJustify =
                  settings.signatureAlign === "left"
                    ? "justify-start"
                    : settings.signatureAlign === "center"
                      ? "justify-center"
                      : "justify-end";
                const sigTextAlign =
                  settings.signatureAlign === "left"
                    ? "text-left"
                    : settings.signatureAlign === "center"
                      ? "text-center"
                      : "text-right";

                return (
                  <div className="flex items-end gap-4 ml-auto">
                    <div
                      onClick={editableBranding ? () => onEditSignature?.() : undefined}
                      title={editableBranding ? "Click to customize Authorized Signature (Bottom Right)" : undefined}
                      className={`flex flex-col min-w-[160px] ${editableBranding
                        ? `cursor-pointer group relative rounded-lg p-1.5 -m-1.5 transition ${activeBrandingSection === "signature"
                          ? "ring-2 ring-[var(--slate-600)] bg-[var(--slate-50)]/40"
                          : "hover:ring-2 hover:ring-[var(--slate-600)]/70 hover:bg-[var(--slate-50)]/20"
                        }`
                        : ""
                        }`}
                      style={{ minWidth: `${Math.max(150, safeSigWidth + 16)}px` }}
                    >
                      {editableBranding && (
                        <span className="pointer-events-none absolute -top-2 right-1 px-1.5 py-0.5 rounded bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] text-[9px] font-semibold opacity-0 group-hover:opacity-100 transition shadow-xs whitespace-nowrap">
                          Edit Signature
                        </span>
                      )}
                      {/* Dedicated Space for Owner Signature */}
                      {shouldDisplaySignature ? (
                        <div className={`flex items-end ${sigAlignJustify} w-full pb-1`} style={{ minHeight: `${safeSigHeight + 6}px` }}>
                          <img
                            key={resolvedSignatureUrl}
                            src={resolvedSignatureUrl}
                            alt="Authorized Owner Signature"
                            crossOrigin="anonymous"
                            style={{
                              width: `${safeSigWidth}px`,
                              height: `${safeSigHeight}px`,
                              maxWidth: "100%",
                              objectFit: "contain",
                            }}
                            onError={() => setSignatureLoadFailed(true)}
                          />
                        </div>
                      ) : (
                        <div className="h-10 sm:h-12 flex items-end justify-center w-full pb-1">
                          <span className="text-[9px] font-medium text-[var(--text-muted)] select-none tracking-wider italic">
                            (Signature / Seal)
                          </span>
                        </div>
                      )}
                      <div className={`border-t border-[var(--border-strong)] pt-1 w-full ${sigTextAlign}`}>
                        <p className="text-[11px] font-bold text-[#111111] leading-tight">
                          {settings.authorizedPerson || storeName}
                        </p>
                        <p className="text-[9px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                          {settings.signatoryLabel || "Authorized Signatory"}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      {!isQuotationDoc && (
        <WhatsAppInvoiceModal
          isOpen={showDirectWhatsAppModal}
          onClose={() => setShowDirectWhatsAppModal(false)}
          invoice={invoice}
          businessName={storeName}
        />
      )}
    </div >
  );
}

export { TaxInvoice as InvoiceTemplate };
