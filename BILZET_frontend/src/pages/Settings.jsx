import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Building2,
  Store,
  Receipt,
  Users,
  Bell,
  Save,
  RotateCcw,
  Check,
  Lock,
  Eye,
  EyeOff,
  Printer,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Crown,
  Shield,
  Maximize2,
  Clock,
  Sparkles,
  Smartphone,
  X,
  CreditCard,
  CheckSquare,
  Square,
  Mail,
  Phone,
  MapPin,
  ChevronRight,
  Star,
  ArrowRight,
  Upload,
  Trash2,
  Image as ImageIcon,
  FileSignature,
  Loader2,
} from "lucide-react";
import TeamManagement from "../components/team/TeamManagement";
import RolesManagement from "../components/team/RolesManagement";
import { settingsApi, subscriptionApi } from "../api";
import TaxInvoice, {
  COLOR_THEMES,
  DEFAULT_INVOICE_SETTINGS,
  resolveAssetUrl,
} from "../components/invoice/TaxInvoice";
import { useAuth } from "../store/auth";
import { useStore } from "../store/storeContext";
import Button from "../components/common/Button";
import { useSecurityStore } from "../store/securityStore";
import { isAdminUser, isAdminEmail, maskAccountNumber } from "../utils/security";

export const PAPER_SIZES = [
  { id: "A4", label: "A4 Standard (Sheet)", tier: "FREE", desc: "Full-page standard invoice layout" },
  { id: "A5", label: "A5 Compact (Half Sheet)", tier: "FREE", desc: "Compact paper-saving bill layout" },
  { id: "Thermal 80mm", label: "Thermal 80mm (Roll)", tier: "PRO", desc: "Standard POS thermal receipt printer" },
  { id: "Thermal 58mm", label: "Thermal 58mm (Roll)", tier: "PREMIUM", desc: "Ultra-compact mobile handheld POS printer" },
];

export default function Settings({ defaultTab: initialTab }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { adminRevealed } = useSecurityStore();
  const isAuthorizedAdmin = isAdminUser(user) || isAdminEmail(user?.email);
  const isStoreOwner = Boolean(user?.isOwner) || Boolean(user?.ownedBusinesses?.length > 0);
  const isCAUser = (user?.role === "CA") && !isStoreOwner;
  const canModifySettings = !isCAUser && (isAuthorizedAdmin || isStoreOwner || user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || user?.role === "OWNER");

  // Tab navigation mapping (backwards compatibility with old tab param names)
  const resolveTab = (tab) => {
    if (!tab) return "business";
    const lower = tab.toLowerCase();
    if (["business", "details", "info"].includes(lower)) return "business";
    if (["branding", "logo", "signature", "invoice-branding"].includes(lower)) return "branding";
    if (["store", "shop"].includes(lower)) return "store";
    if (["tax", "billing", "customizer", "bank", "compliance"].includes(lower)) return "tax";
    if (["users", "permissions", "team", "roles"].includes(lower)) return "users";
    if (["preferences", "notifications", "attendance"].includes(lower)) return "preferences";
    return "business";
  };

  const [activeTab, setActiveTab] = useState(() => resolveTab(initialTab || searchParams.get("tab")));
  const [usersSubTab, setUsersSubTab] = useState(() => {
    const tab = searchParams.get("tab");
    return tab === "roles" ? "roles" : "staff";
  });

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam) {
      setActiveTab(resolveTab(tabParam));
      if (tabParam === "roles") setUsersSubTab("roles");
      if (tabParam === "team") setUsersSubTab("staff");
    }
  }, [searchParams]);

  // Subscription state: verify from backend, fall back to FREE (the only safe default)
  const authUser = useAuth((s) => s.user);
  const [activePlan, setActivePlan] = useState(() => {
    // First priority: verified subscription from auth store (set by /auth/me)
    if (authUser?.subscription?.planTier) {
      const tier = String(authUser.subscription.planTier).toUpperCase();
      const isActive = authUser.subscription.isActive !== false;
      const isExpired = authUser.subscription.isExpired === true;
      if (isActive && !isExpired && ["PRO", "PREMIUM", "ENTERPRISE"].includes(tier)) {
        return tier;
      }
    }
    if (authUser?.currentPlan && String(authUser.currentPlan).toUpperCase() !== "FREE") {
      return String(authUser.currentPlan).toUpperCase();
    }
    // Second priority: validated cached subscription data (check expiry before trusting)
    try {
      const sub = JSON.parse(localStorage.getItem("bilzet_subscription_data") || "{}");
      const pTier = String(sub.planTier || sub.currentPlan || "").toUpperCase();
      const pStatus = String(sub.status || "").toUpperCase();
      const isActive = sub.isActive !== false;
      const isExpired = sub.expiresAt ? new Date(sub.expiresAt) <= new Date() : false;
      if (["PRO", "PREMIUM", "ENTERPRISE"].includes(pTier) && isActive && !isExpired && pStatus !== "CANCELLED" && pStatus !== "EXPIRED") {
        return pTier;
      }
    } catch (_) {}
    // Final fallback: FREE — never default to a paid plan without explicit backend confirmation
    return "FREE";
  });

  useEffect(() => {
    const rawTier = String(authUser?.subscription?.planTier || authUser?.currentPlan || "FREE").toUpperCase();
    const isActive = authUser?.subscription?.isActive !== false;
    const isExpired = authUser?.subscription?.isExpired === true;
    const isValidPaid = ["PRO", "PREMIUM", "ENTERPRISE"].includes(rawTier) && isActive && !isExpired;
    setActivePlan(isValidPaid ? rawTier : "FREE");
  }, [authUser]);

  const tierRank = { FREE: 1, PRO: 2, PREMIUM: 3, ENTERPRISE: 4 };
  const currentRank = tierRank[activePlan] || 1;

  const isFeatureUnlocked = (requiredTier) => {
    if (authUser?.role === "SUPER_ADMIN" || authUser?.isSuperAdmin) {
      return true;
    }
    const req = (requiredTier || "FREE").toUpperCase();
    return currentRank >= (tierRank[req] || 1);
  };

  // Main settings state
  const [form, setForm] = useState(() => {
    const savedLocal = localStorage.getItem("bilzet_invoice_settings");
    let rawParsed = {};
    try {
      rawParsed = savedLocal ? JSON.parse(savedLocal) : {};
    } catch (_) {}
    const parsed = rawParsed?.settings ? { ...rawParsed, ...rawParsed.settings } : rawParsed;
    return {
      ...DEFAULT_INVOICE_SETTINGS,
      // Store information fields
      storeName: parsed.storeName || parsed.shopName || "BILZET Retail Mart",
      storeLocation: parsed.storeLocation || parsed.address || "123 Commercial Plaza, Main Market",
      storePhone: parsed.storePhone || parsed.phone || "+91 9876543210",
      storeEmail: parsed.storeEmail || parsed.email || "billing@bilzet.app",
      // Tax preferences
      enableGst: parsed.enableGst !== undefined ? parsed.enableGst : true,
      defaultTaxRate: parsed.defaultTaxRate || "18",
      taxInclusive: parsed.taxInclusive !== undefined ? parsed.taxInclusive : false,
      showHsnSummary: parsed.showHsnSummary !== undefined ? parsed.showHsnSummary : true,
      // Notifications
      notifyWhatsApp: parsed.notifyWhatsApp !== undefined ? parsed.notifyWhatsApp : true,
      notifySms: parsed.notifySms !== undefined ? parsed.notifySms : false,
      notifyEmail: parsed.notifyEmail !== undefined ? parsed.notifyEmail : true,
      // Paper size & Watermark
      paperSize: parsed.paperSize || "A4",
      showWatermark: parsed.showWatermark !== undefined ? parsed.showWatermark : true,
      removeWatermark: parsed.removeWatermark || false,
      // Bank & UPI
      showBankDetails: parsed.showBankDetails !== undefined ? parsed.showBankDetails : true,
      showQrCode: parsed.showQrCode !== undefined ? parsed.showQrCode : true,
      bankName: parsed.bankName || "HDFC Bank Ltd",
      accountHolder: parsed.accountHolder || "BILZET Retail Mart",
      accountNumber: parsed.accountNumber || "50200012345678",
      ifsc: parsed.ifsc || "HDFC0001234",
      upiId: parsed.upiId || "bilzet@hdfcbank",
      // Color & Design
      colorTheme: parsed.colorTheme || "trust_blue",
      customColor: parsed.customColor || "",
      // Branding: Company Logo & Owner Signature
      logoUrl: parsed.logoUrl || "",
      signatureUrl: parsed.signatureUrl || "",
      showLogoOnInvoices: parsed.showLogoOnInvoices !== undefined ? parsed.showLogoOnInvoices : Boolean(parsed.logoUrl),
      showSignatureOnInvoices: parsed.showSignatureOnInvoices !== undefined ? parsed.showSignatureOnInvoices : Boolean(parsed.signatureUrl),
      showSignatureOnQuotations: parsed.showSignatureOnQuotations !== undefined ? parsed.showSignatureOnQuotations : Boolean(parsed.signatureUrl),
      logoWidth: Number(parsed.logoWidth) || 120,
      logoHeight: Number(parsed.logoHeight) || 52,
      logoAlign: parsed.logoAlign || "left",
      logoLayout: parsed.logoLayout || "side",
      signatureWidth: Number(parsed.signatureWidth) || 140,
      signatureHeight: Number(parsed.signatureHeight) || 48,
      signatureAlign: parsed.signatureAlign || "right",
      authorizedPerson: parsed.authorizedPerson || "",
      signatoryLabel: parsed.signatoryLabel || "Authorized Signatory",
      ...parsed,
    };
  });

  // Business Operational Preferences (Timings & Attendance)
  const [attSettings, setAttSettings] = useState(() => {
    try {
      const saved = localStorage.getItem("bilzet_attendance_settings");
      return saved ? JSON.parse(saved) : {
        officeStartTime: "09:00",
        officeClosingTime: "18:00",
        gracePeriod: 15,
        lateThreshold: "09:15",
        halfDayThreshold: 4.0,
        minWorkingHours: 8.0,
        weeklyHolidays: ["Sunday"],
        overtimeRate: 1.5,
        lateDeductionRule: "3_TO_HALF_DAY",
      };
    } catch (_) {
      return {
        officeStartTime: "09:00",
        officeClosingTime: "18:00",
        gracePeriod: 15,
        lateThreshold: "09:15",
        halfDayThreshold: 4.0,
        minWorkingHours: 8.0,
        weeklyHolidays: ["Sunday"],
        overtimeRate: 1.5,
        lateDeductionRule: "3_TO_HALF_DAY",
      };
    }
  });

  // UI States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [showFullBankDetails, setShowFullBankDetails] = useState(false);
  const [showInvoicePreviewModal, setShowInvoicePreviewModal] = useState(false);

  // Branding upload refs & states
  const logoInputRef = useRef(null);
  const signatureInputRef = useRef(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingSignature, setUploadingSignature] = useState(false);
  const [brandingSuccessMsg, setBrandingSuccessMsg] = useState("");

  const { currentStore } = useStore();

  // Re-fetch store settings whenever the active store changes
  useEffect(() => {
    if (currentStore?.id) {
      settingsApi.get().then((res) => {
        if (res) {
          const data = res?.settings || res;
          setForm((prev) => ({
            ...prev,
            ...data,
            logoUrl: data.logoUrl || "",
            signatureUrl: data.signatureUrl || "",
            showLogoOnInvoices: data.showLogoOnInvoices !== undefined ? data.showLogoOnInvoices : Boolean(data.logoUrl),
            showSignatureOnInvoices: data.showSignatureOnInvoices !== undefined ? data.showSignatureOnInvoices : Boolean(data.signatureUrl),
            logoWidth: Number(data.logoWidth) || 120,
            logoHeight: Number(data.logoHeight) || 52,
            logoAlign: data.logoAlign || "left",
            logoLayout: data.logoLayout || "side",
            signatureWidth: Number(data.signatureWidth) || 140,
            signatureHeight: Number(data.signatureHeight) || 48,
            signatureAlign: data.signatureAlign || "right",
            authorizedPerson: data.authorizedPerson || "",
            signatoryLabel: data.signatoryLabel || "Authorized Signatory",
          }));
        }
      }).catch(() => {});
    }
  }, [currentStore?.id]);

  // Handle uploading company logo
  const handleLogoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage("Company logo file size exceeds 2MB limit. Please choose a smaller image.");
      return;
    }

    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setErrorMessage("Invalid logo format. Please upload a PNG, JPG/JPEG, or WebP image.");
      return;
    }

    setUploadingLogo(true);
    setErrorMessage("");
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const fileData = event.target.result;
        try {
          const res = await settingsApi.uploadBranding({ type: "logo", fileData });
          if (res?.url) {
            handleFieldChange("logoUrl", res.url);
            handleFieldChange("showLogoOnInvoices", true);
            setBrandingSuccessMsg("Company logo uploaded and enabled.");
            setTimeout(() => setBrandingSuccessMsg(""), 3500);
          }
        } catch (err) {
          const msg = err?.response?.data?.message || err?.message || "Failed to upload company logo.";
          setErrorMessage(msg);
        } finally {
          setUploadingLogo(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setErrorMessage("Error reading logo file. Please try again.");
      setUploadingLogo(false);
    }
  };

  // Handle uploading owner signature
  const handleSignatureFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage("Owner signature file size exceeds 2MB limit. Please choose a smaller image.");
      return;
    }

    const validTypes = ["image/png", "image/jpeg", "image/jpg"];
    if (!validTypes.includes(file.type)) {
      setErrorMessage("Invalid signature format. Please upload a PNG (with transparency) or JPG/JPEG image.");
      return;
    }

    setUploadingSignature(true);
    setErrorMessage("");
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const fileData = event.target.result;
        try {
          const res = await settingsApi.uploadBranding({ type: "signature", fileData });
          if (res?.url) {
            handleFieldChange("signatureUrl", res.url);
            handleFieldChange("showSignatureOnInvoices", true);
            setBrandingSuccessMsg("Owner signature uploaded and enabled.");
            setTimeout(() => setBrandingSuccessMsg(""), 3500);
          }
        } catch (err) {
          const msg = err?.response?.data?.message || err?.message || "Failed to upload owner signature.";
          setErrorMessage(msg);
        } finally {
          setUploadingSignature(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setErrorMessage("Error reading signature file. Please try again.");
      setUploadingSignature(false);
    }
  };

  // Handle removing logo
  const handleRemoveLogo = async () => {
    if (!window.confirm("Remove company logo from invoice settings?")) return;
    try {
      await settingsApi.removeBranding("logo");
      handleFieldChange("logoUrl", "");
      handleFieldChange("showLogoOnInvoices", false);
      setBrandingSuccessMsg("Company logo removed.");
      setTimeout(() => setBrandingSuccessMsg(""), 3500);
    } catch (err) {
      setErrorMessage("Failed to remove company logo. Please try again.");
    }
  };

  // Handle removing signature
  const handleRemoveSignature = async () => {
    if (!window.confirm("Remove owner signature from invoice settings?")) return;
    try {
      await settingsApi.removeBranding("signature");
      handleFieldChange("signatureUrl", "");
      handleFieldChange("showSignatureOnInvoices", false);
      setBrandingSuccessMsg("Owner signature removed.");
      setTimeout(() => setBrandingSuccessMsg(""), 3500);
    } catch (err) {
      setErrorMessage("Failed to remove owner signature. Please try again.");
    }
  };

  // Fetch shop settings & subscription from backend
  useEffect(() => {
    let mounted = true;
    Promise.all([
      settingsApi.get().catch(() => null),
      subscriptionApi.getUsage().catch(() => null),
    ]).then(([settingsRes, usageRes]) => {
      if (!mounted) return;
      if (settingsRes) {
        const data = settingsRes?.settings || settingsRes;
        setForm((prev) => {
          const merged = { ...prev, ...data };
          if (data.subscriptionTier && data.subscriptionTier.toUpperCase() !== "FREE") {
            setActivePlan(data.subscriptionTier.toUpperCase());
          }
          localStorage.setItem("bilzet_invoice_settings", JSON.stringify(merged));
          return merged;
        });
      }
      if (usageRes && usageRes.planTier && usageRes.planTier.toUpperCase() !== "FREE") {
        setActivePlan(usageRes.planTier.toUpperCase());
      } else {
        // Fallback to cached active subscription tier if available
        try {
          const savedSub = JSON.parse(localStorage.getItem("bilzet_subscription_data") || "{}");
          const cachedPlan = String(savedSub.planTier || savedSub.currentPlan || "").toUpperCase();
          if (cachedPlan && cachedPlan !== "FREE" && savedSub.status !== "EXPIRED" && savedSub.status !== "CANCELLED") {
            setActivePlan(cachedPlan);
          }
        } catch (_) {}
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, []);

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    setSearchParams({ tab: newTab });
    setErrorMessage("");
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      localStorage.setItem("bilzet_invoice_settings", JSON.stringify(next));
      return next;
    });
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const validateBusinessInfo = () => {
    const errors = {};
    if (!form.shopName || !form.shopName.trim()) {
      errors.shopName = "Business name is required";
    }
    if (!form.ownerName || !form.ownerName.trim()) {
      errors.ownerName = "Owner name is required";
    }
    if (!form.phone || !form.phone.trim()) {
      errors.phone = "Phone number is required";
    }
    if (!form.email || !form.email.trim()) {
      errors.email = "Email address is required";
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      errors.email = "Please enter a valid email address";
    }
    if (!form.address || !form.address.trim()) {
      errors.address = "Business address is required";
    }
    return errors;
  };

  const handleSaveAll = async (e) => {
    if (e) e.preventDefault();
    setErrorMessage("");

    if (!canModifySettings) {
      setErrorMessage("Access forbidden: Chartered Accountants have read-only audit permissions and are not authorized to modify business settings.");
      return;
    }

    const shopName = (form.shopName || form.storeName || "").trim();
    const address = (form.address || form.storeLocation || "").trim();
    const phone = (form.phone || form.storePhone || "").trim();
    const email = (form.email || form.storeEmail || "").trim();

    const normalizedForm = {
      ...form,
      shopName: shopName || form.shopName,
      storeName: shopName || form.storeName,
      address: address || form.address,
      storeLocation: address || form.storeLocation,
      phone: phone || form.phone,
      storePhone: phone || form.storePhone,
      email: email || form.email,
      storeEmail: email || form.storeEmail,
    };

    const errors = validateBusinessInfo();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      if (activeTab !== "business") {
        handleTabChange("business");
      }
      setErrorMessage("Please complete all required fields in Business Information.");
      return;
    }

    setSaving(true);
    try {
      // Save operational preferences
      localStorage.setItem("bilzet_attendance_settings", JSON.stringify(attSettings));
      localStorage.setItem("bilzet_invoice_settings", JSON.stringify(normalizedForm));

      // Persist to backend settings
      await settingsApi.update(normalizedForm);

      // Refresh store context so store switcher and header instantly update
      try {
        const { fetchStores } = useStore.getState();
        if (fetchStores) await fetchStores();
        window.dispatchEvent(
          new CustomEvent("bilzet:store-changed", { detail: { name: shopName } })
        );
      } catch (_) {}

      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err) {
      const errDetails = Array.isArray(err?.response?.data?.errors) && err.response.data.errors.length > 0
        ? ` (${err.response.data.errors.map((e) => `${e.field}: ${e.message}`).join(", ")})`
        : "";
      const apiMsg = (err?.response?.data?.message || err?.message || "Failed to save settings. Please try again.") + errDetails;
      setErrorMessage(apiMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (window.confirm("Discard unsaved edits and reload saved business settings?")) {
      setLoading(true);
      settingsApi
        .get()
        .then((res) => {
          if (res) {
            const data = res?.settings || res;
            setForm((prev) => ({ ...prev, ...data }));
          }
          setErrorMessage("");
          setFormErrors({});
        })
        .finally(() => setLoading(false));
    }
  };

  // Navigates to existing upgrade flow
  const handleUpgrade = (targetTier) => {
    navigate(`/plans?tier=${targetTier}&redirect=/settings`);
  };

  // Sample data for master invoice preview
  const sampleInvoiceData = {
    invoiceNumber: `${form.invoicePrefix || "INV-2026-"}0001`,
    createdAt: new Date().toISOString(),
    date: new Date().toISOString().split("T")[0],
    saleType: "B2B",
    placeOfSupply: `${form.stateCode || "33"}-${form.state || "Tamil Nadu"}`,
    paymentStatus: "PAID",
    business: {
      name: form.shopName || form.storeName || "BILZET Retail Mart",
      address: form.address || form.storeLocation || "123 Commercial Plaza, Main Market",
      phone: form.phone || form.storePhone || "+91 9876543210",
      email: form.email || form.storeEmail || "billing@bilzet.app",
      gstin: form.gstin || "33AAAAA0000A1Z5",
      state: form.state || "Tamil Nadu",
      stateCode: form.stateCode || "33",
      logoUrl: form.logoUrl || "",
      signatureUrl: form.signatureUrl || "",
    },
    customer: {
      name: "Ramesh Traders & Co.",
      phone: "9876543210",
      address: "Plot 42, Commercial Market, Coimbatore, Tamil Nadu",
      gstin: "33ABCDE1234F1Z5",
      state: "Tamil Nadu",
    },
    items: [
      {
        id: 1,
        name: "Standard Retail Product A",
        code: "SKU-001",
        hsn: "1006",
        unit: "box",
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
        name: "Commercial Packaged Goods B",
        code: "SKU-002",
        hsn: "1101",
        unit: "pack",
        qty: 1,
        rate: 420.0,
        discount: 20.0,
        gst: 5,
        taxable: 400.0,
        taxAmt: 20.0,
        total: 420.0,
      },
    ],
    totals: {
      subtotal: 1450.0,
      discount: 70.0,
      taxable: 1450.0,
      cgst: 36.25,
      sgst: 36.25,
      igst: 0.0,
      totalTax: 72.5,
      roundOff: 0.0,
      grandTotal: 1522.5,
      received: 1522.5,
      balance: 0.0,
    },
  };

  const inputCls =
    "w-full px-3.5 py-2.5 text-xs bg-white border border-[var(--border)] rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:ring-[var(--indigo-600)] focus:border-[var(--indigo-600)] transition placeholder:text-[var(--text-muted)] disabled:bg-[var(--bg-page)] disabled:text-[var(--text-secondary)] disabled:cursor-not-allowed";
  const labelCls = "block text-xs font-semibold text-[var(--text-secondary)] mb-1.5";

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* â”€â”€ 1. PAGE HEADER â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <div className="bg-white p-6 rounded-[var(--radius-panel)] border border-[var(--border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-[var(--text-heading)]">Business Settings</h1>
            <span
              className={`text-[11px] font-bold ${ activePlan === "PREMIUM" ? "text-[var(--text-heading)]" : activePlan === "PRO" ? "text-[var(--text-heading)]" : "text-[var(--text-secondary)]" }`}
            >
              {activePlan} PLAN
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Manage your business details, store information, billing preferences, user access, and operational settings.
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="neutral"
            size="sm"
            icon={Eye}
            onClick={() => setShowInvoicePreviewModal(true)}
            title="Preview master invoice layout"
          >
            Preview Bill
          </Button>

          {canModifySettings && (
            <>
              <Button
                variant="neutral"
                size="sm"
                icon={RotateCcw}
                onClick={handleReset}
                disabled={loading || saving}
                title="Reset form to last saved data"
              >
                Cancel
              </Button>

              <Button
                variant={savedSuccess ? "success" : "primary"}
                size="sm"
                icon={savedSuccess ? Check : Save}
                onClick={handleSaveAll}
                disabled={loading || saving}
              >
                {saving ? "Saving…" : savedSuccess ? "Saved!" : "Save Changes"}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* â”€â”€ ALERTS: CA READ-ONLY NOTICE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {isCAUser && (
        <div className="p-4 bg-[var(--surface)] border border-[var(--indigo-600)] rounded-[var(--radius-control)] text-xs text-[var(--text-heading)] font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <Shield size={18} className="text-[var(--text-heading)] shrink-0" />
            <span>
              <strong>Chartered Accountant Notice:</strong> You have read-only access to view business information. Store settings and configuration can only be modified by the business owner or platform administrator.
            </span>
          </div>
          <Button
            variant="neutral"
            size="sm"
            onClick={() => navigate("/ca-portal")}
            className="shrink-0"
          >
            Switch to CA Portal
          </Button>
        </div>
      )}

      {/* â”€â”€ ALERTS: SUCCESS & ERROR â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {savedSuccess && (
        <div className="p-4 bg-[var(--surface-soft)] border border-[var(--border)] rounded-[var(--radius-control)] text-xs text-[var(--text-heading)] font-semibold flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-[var(--text-secondary)] shrink-0" />
            <span>Settings saved successfully. All changes are active for your business.</span>
          </div>
          <span className="text-[10px] text-[var(--text-heading)] font-bold uppercase">
            Updated
          </span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-[var(--surface)] border border-[var(--indigo-600)] rounded-[var(--radius-control)] text-xs text-[var(--text-heading)] font-semibold flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-[var(--text-heading)] shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage("")}
            className="text-[var(--text-heading)] hover:text-[var(--indigo-600)] text-xs font-bold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* â”€â”€ 2. MAIN NAVIGATION TABS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-1.5 overflow-x-auto">
        <nav className="flex gap-1 min-w-max">
          {[
            { id: "business", label: "Business Information", icon: Building2 },
            { id: "branding", label: "Invoice Branding", icon: Sparkles },
            { id: "store", label: "Store Information", icon: Store },
            { id: "tax", label: "Tax & Billing", icon: Receipt },
            { id: "users", label: "Users & Permissions", icon: Users },
            { id: "preferences", label: "Notifications & Preferences", icon: Bell },
          ].map((tab) => {
            const Icon = tab.icon;
            const isCurrent = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-control)] text-xs font-semibold transition cursor-pointer ${
                  isCurrent
                    ? "bg-[var(--surface-soft)] text-[var(--indigo-700)] font-bold border border-[var(--indigo-600)]/30/80"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-page)] hover:text-[var(--indigo-600)]"
                }`}
              >
                <Icon size={15} className={isCurrent ? "text-[var(--text-heading)]" : "text-[var(--text-muted)]"} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* â”€â”€ 3. TAB CONTENT â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          SECTION 1: BUSINESS INFORMATION
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "business" && (
        <div className="bg-white p-6 sm:p-7 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-6">
          <div className="border-b border-[var(--border)] pb-3">
            <h2 className="text-base font-bold text-[var(--text-heading)]">Business Information</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Legal name, owner details, contact information, and principal place of business.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className={labelCls}>
                Business Name <span className="text-[var(--text-heading)]">*</span>
              </label>
              <input
                type="text"
                value={form.shopName || ""}
                onChange={(e) => handleFieldChange("shopName", e.target.value)}
                placeholder="e.g. BILZET Retail Mart"
                className={`${inputCls} ${formErrors.shopName ? "border-[var(--indigo-600)] bg-[var(--surface)]" : ""}`}
              />
              {formErrors.shopName ? (
                <span className="text-[11px] text-[var(--text-heading)] font-medium mt-1 block">
                  {formErrors.shopName}
                </span>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  The primary registered name of your company or shop.
                </span>
              )}
            </div>

            <div>
              <label className={labelCls}>
                Owner Name <span className="text-[var(--text-heading)]">*</span>
              </label>
              <input
                type="text"
                value={form.ownerName || ""}
                onChange={(e) => handleFieldChange("ownerName", e.target.value)}
                placeholder="e.g. Karthi Kevan"
                className={`${inputCls} ${formErrors.ownerName ? "border-[var(--indigo-600)] bg-[var(--surface)]" : ""}`}
              />
              {formErrors.ownerName ? (
                <span className="text-[11px] text-[var(--text-heading)] font-medium mt-1 block">
                  {formErrors.ownerName}
                </span>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Name of proprietor, partner, or managing director.
                </span>
              )}
            </div>

            <div>
              <label className={labelCls}>
                Phone Number <span className="text-[var(--text-heading)]">*</span>
              </label>
              <input
                type="tel"
                value={form.phone || ""}
                onChange={(e) => handleFieldChange("phone", e.target.value)}
                placeholder="e.g. +91 9876543210"
                className={`${inputCls} ${formErrors.phone ? "border-[var(--indigo-600)] bg-[var(--surface)]" : ""}`}
              />
              {formErrors.phone ? (
                <span className="text-[11px] text-[var(--text-heading)] font-medium mt-1 block">
                  {formErrors.phone}
                </span>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Official phone number printed on customer receipts and quotes.
                </span>
              )}
            </div>

            <div>
              <label className={labelCls}>
                Email Address <span className="text-[var(--text-heading)]">*</span>
              </label>
              <input
                type="email"
                value={form.email || ""}
                onChange={(e) => handleFieldChange("email", e.target.value)}
                placeholder="e.g. billing@bilzet.app"
                className={`${inputCls} ${formErrors.email ? "border-[var(--indigo-600)] bg-[var(--surface)]" : ""}`}
              />
              {formErrors.email ? (
                <span className="text-[11px] text-[var(--text-heading)] font-medium mt-1 block">
                  {formErrors.email}
                </span>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Email for billing communications and customer inquiries.
                </span>
              )}
            </div>

            <div className="md:col-span-2">
              <label className={labelCls}>
                Business Address <span className="text-[var(--text-heading)]">*</span>
              </label>
              <textarea
                rows={3}
                value={form.address || ""}
                onChange={(e) => handleFieldChange("address", e.target.value)}
                placeholder="e.g. 123 Commercial Plaza, Main Market, Coimbatore, Tamil Nadu - 641001"
                className={`${inputCls} leading-relaxed ${
                  formErrors.address ? "border-[var(--indigo-600)] bg-[var(--surface)]" : ""
                }`}
              />
              {formErrors.address ? (
                <span className="text-[11px] text-[var(--text-heading)] font-medium mt-1 block">
                  {formErrors.address}
                </span>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Complete physical address displayed in the bill header.
                </span>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border)] flex items-center justify-end gap-3">
            <Button variant="neutral" size="sm" onClick={handleReset} disabled={saving}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Save}
              onClick={handleSaveAll}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save Business Information"}
            </Button>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          SECTION: INVOICE BRANDING (COMPANY LOGO & OWNER SIGNATURE)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "branding" && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="bg-white p-6 sm:p-7 rounded-[var(--radius-panel)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[var(--text-heading)]">Invoice Branding</h2>
                <span className="text-[10px] font-bold text-[var(--text-heading)]">
                  STORE CUSTOMIZATION
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Upload your company logo and owner's authorized signature to brand generated invoices and POS receipts.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                variant="neutral"
                size="sm"
                icon={Eye}
                onClick={() => setShowInvoicePreviewModal(true)}
              >
                Preview Bill
              </Button>
              <Button
                variant="neutral"
                size="sm"
                icon={RotateCcw}
                onClick={handleReset}
                disabled={loading || saving}
              >
                Cancel
              </Button>
              <Button
                variant={savedSuccess ? "success" : "primary"}
                size="sm"
                icon={savedSuccess ? Check : Save}
                onClick={handleSaveAll}
                disabled={loading || saving}
              >
                {saving ? "Saving…" : savedSuccess ? "Saved!" : "Save Changes"}
              </Button>
            </div>
          </div>

          {/* Alert for Branding Actions */}
          {brandingSuccessMsg && (
            <div className="p-4 bg-[var(--surface-soft)] border border-[var(--border)] rounded-[var(--radius-control)] text-xs text-[var(--text-heading)] font-semibold flex items-center justify-between animate-fadeIn">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-[var(--text-secondary)] shrink-0" />
                <span>{brandingSuccessMsg}</span>
              </div>
            </div>
          )}

          {/* Configuration Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* â”€â”€ CARD 1: COMPANY LOGO â”€â”€ */}
            <div className="bg-white p-6 rounded-[var(--radius-panel)] border border-[var(--border)] flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <ImageIcon size={18} className="text-[var(--text-heading)]" />
                      <h3 className="text-sm font-bold text-[var(--text-heading)]">Company Logo</h3>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      Your logo will appear on generated invoices and supported invoice exports.
                    </p>
                  </div>
                </div>

                {/* Hidden File Input */}
                <input
                  type="file"
                  ref={logoInputRef}
                  onChange={handleLogoFileChange}
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                />

                {/* Logo Preview or Upload Box */}
                {form.logoUrl ? (
                  <div className="p-4 rounded-[var(--radius-control)] border border-[var(--border)] bg-[#F4F5FB] flex flex-col items-center justify-center space-y-3">
                    <div className="w-full h-32 flex items-center justify-center p-2 bg-white rounded-lg border border-[var(--border)]">
                      <img
                        src={resolveAssetUrl(form.logoUrl)}
                        alt="Company Logo Preview"
                        className="max-h-28 max-w-full object-contain"
                      />
                    </div>
                    <div className="flex items-center gap-2 w-full justify-end">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        disabled={uploadingLogo}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-page)] transition cursor-pointer flex items-center gap-1.5"
                      >
                        {uploadingLogo ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                        <span>Replace Logo</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        disabled={uploadingLogo}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--indigo-600)] text-[var(--text-heading)] hover:bg-[var(--surface)] transition cursor-pointer flex items-center gap-1.5"
                      >
                        <Trash2 size={13} />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => logoInputRef.current?.click()}
                    className="p-8 rounded-[var(--radius-control)] border-2 border-dashed border-[var(--border)] hover:border-[var(--indigo-600)] bg-[#F4F5FB] hover:bg-[var(--surface-soft)]/20 transition cursor-pointer text-center space-y-2"
                  >
                    <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--text-heading)] mx-auto flex items-center justify-center">
                      {uploadingLogo ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[var(--text-heading)]">
                        {uploadingLogo ? "Uploading company logo…" : "Upload Company Logo"}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        PNG, JPG/JPEG or WebP up to 2MB
                      </p>
                    </div>
                  </div>
                )}

                {/* Show on Invoices Toggle */}
                <div className="pt-2">
                  <label className="flex items-center justify-between p-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-page)] cursor-pointer hover:bg-[var(--bg-page)] transition">
                    <div>
                      <span className="text-xs font-bold text-[var(--text-heading)] block">
                        Show company logo on invoices
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)] block mt-0.5">
                        Controls visibility in invoice headers, thermal slips, and PDFs.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(form.showLogoOnInvoices)}
                      disabled={!form.logoUrl}
                      onChange={(e) => handleFieldChange("showLogoOnInvoices", e.target.checked)}
                      className="w-4 h-4 rounded text-[var(--text-heading)] focus:ring-[var(--indigo-600)] border-[var(--border)] disabled:opacity-50 cursor-pointer"
                    />
                  </label>
                  {!form.logoUrl && (
                    <span className="text-[10px] text-[var(--text-muted)] mt-1 block italic">
                      Upload a logo above to enable on invoices.
                    </span>
                  )}

                  {/* Business Logo Size & Left-Area Positioning */}
                  <div className="mt-4 pt-4 border-t border-[var(--border)] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">Left-Side Logo Sizing &amp; Position</span>
                      <span className="text-[10px] text-[var(--text-muted)]">BILZET logo stays fixed Top-Right</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between text-[11px] text-[var(--text-secondary)] mb-1">
                          <span>Width</span>
                          <span className="font-mono font-medium">{Number(form.logoWidth) || 120}px</span>
                        </div>
                        <input
                          type="range"
                          min={36}
                          max={240}
                          step={4}
                          value={Number(form.logoWidth) || 120}
                          onChange={(e) => setForm((prev) => ({ ...prev, logoWidth: Number(e.target.value) }))}
                          className="w-full accent-[var(--indigo-600)] cursor-pointer"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] text-[var(--text-secondary)] mb-1">
                          <span>Height</span>
                          <span className="font-mono font-medium">{Number(form.logoHeight) || 52}px</span>
                        </div>
                        <input
                          type="range"
                          min={24}
                          max={120}
                          step={2}
                          value={Number(form.logoHeight) || 52}
                          onChange={(e) => setForm((prev) => ({ ...prev, logoHeight: Number(e.target.value) }))}
                          className="w-full accent-[var(--indigo-600)] cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Left-Area Alignment</label>
                        <div className="grid grid-cols-3 gap-1 bg-[var(--bg-page)] p-1 rounded-lg">
                          {[
                            { value: "left", label: "Left" },
                            { value: "center", label: "Center" },
                            { value: "right", label: "Right" },
                          ].map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setForm((prev) => ({ ...prev, logoAlign: opt.value }))}
                              className={`px-2 py-1 text-[11px] font-medium rounded-md transition ${
                                (form.logoAlign || "left") === opt.value
                                  ? "bg-white text-[var(--text-heading)]"
                                  : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Header Arrangement</label>
                        <div className="grid grid-cols-2 gap-1 bg-[var(--bg-page)] p-1 rounded-lg">
                          {[
                            { value: "side", label: "Side-by-Side" },
                            { value: "top", label: "Stacked" },
                          ].map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setForm((prev) => ({ ...prev, logoLayout: opt.value }))}
                              className={`px-2 py-1 text-[11px] font-medium rounded-md transition ${
                                (form.logoLayout || "side") === opt.value
                                  ? "bg-white text-[var(--text-heading)]"
                                  : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* â”€â”€ CARD 2: OWNER SIGNATURE â”€â”€ */}
            <div className="bg-white p-6 rounded-[var(--radius-panel)] border border-[var(--border)] flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <FileSignature size={18} className="text-[var(--text-heading)]" />
                      <h3 className="text-sm font-bold text-[var(--text-heading)]">Owner Signature</h3>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      Your signature will appear in the authorized signature area of generated invoices.
                    </p>
                  </div>
                </div>

                {/* Hidden File Input */}
                <input
                  type="file"
                  ref={signatureInputRef}
                  onChange={handleSignatureFileChange}
                  accept="image/png,image/jpeg"
                  className="hidden"
                />

                {/* Signature Preview or Upload Box */}
                {form.signatureUrl ? (
                  <div className="p-4 rounded-[var(--radius-control)] border border-[var(--border)] bg-[#F4F5FB] flex flex-col items-center justify-center space-y-3">
                    <div className="w-full h-32 flex items-center justify-center p-2 bg-white rounded-lg border border-[var(--border)] relative">
                      {/* Checkered pattern background to verify PNG transparency */}
                      <div className="absolute inset-2 opacity-15 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:8px_8px]" />
                      <img
                        src={resolveAssetUrl(form.signatureUrl)}
                        alt="Owner Signature Preview"
                        className="max-h-24 max-w-full object-contain relative z-10"
                      />
                    </div>
                    <div className="flex items-center gap-2 w-full justify-end">
                      <button
                        type="button"
                        onClick={() => signatureInputRef.current?.click()}
                        disabled={uploadingSignature}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-page)] transition cursor-pointer flex items-center gap-1.5"
                      >
                        {uploadingSignature ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                        <span>Replace Signature</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveSignature}
                        disabled={uploadingSignature}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--indigo-600)] text-[var(--text-heading)] hover:bg-[var(--surface)] transition cursor-pointer flex items-center gap-1.5"
                      >
                        <Trash2 size={13} />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => signatureInputRef.current?.click()}
                    className="p-8 rounded-[var(--radius-control)] border-2 border-dashed border-[var(--border)] hover:border-[var(--indigo-600)] bg-[#F4F5FB] hover:bg-[var(--surface-soft)]/20 transition cursor-pointer text-center space-y-2"
                  >
                    <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--text-heading)] mx-auto flex items-center justify-center">
                      {uploadingSignature ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[var(--text-heading)]">
                        {uploadingSignature ? "Uploading owner signature…" : "Upload Owner Signature"}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        PNG (transparent background recommended) or JPG up to 2MB
                      </p>
                    </div>
                  </div>
                )}

                {/* Show on Invoices Toggle */}
                <div className="pt-2">
                  <label className="flex items-center justify-between p-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-page)] cursor-pointer hover:bg-[var(--bg-page)] transition">
                    <div>
                      <span className="text-xs font-bold text-[var(--text-heading)] block">
                        Show owner signature on invoices
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)] block mt-0.5">
                        Controls display above the Authorized Signatory stamp area.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(form.showSignatureOnInvoices)}
                      disabled={!form.signatureUrl}
                      onChange={(e) => handleFieldChange("showSignatureOnInvoices", e.target.checked)}
                      className="w-4 h-4 rounded text-[var(--text-heading)] focus:ring-[var(--indigo-600)] border-[var(--border)] disabled:opacity-50 cursor-pointer"
                    />
                  </label>
                  {!form.signatureUrl && (
                    <span className="text-[10px] text-[var(--text-muted)] mt-1 block italic">
                      Upload a signature above to enable on invoices.
                    </span>
                  )}

                  {/* Signature Size, Position & Signatory Details */}
                  <div className="mt-4 pt-4 border-t border-[var(--border)] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">Bottom-Right Signature Settings</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between text-[11px] text-[var(--text-secondary)] mb-1">
                          <span>Width</span>
                          <span className="font-mono font-medium">{Number(form.signatureWidth) || 140}px</span>
                        </div>
                        <input
                          type="range"
                          min={48}
                          max={240}
                          step={4}
                          value={Number(form.signatureWidth) || 140}
                          onChange={(e) => setForm((prev) => ({ ...prev, signatureWidth: Number(e.target.value) }))}
                          className="w-full accent-[var(--indigo-600)] cursor-pointer"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] text-[var(--text-secondary)] mb-1">
                          <span>Height</span>
                          <span className="font-mono font-medium">{Number(form.signatureHeight) || 48}px</span>
                        </div>
                        <input
                          type="range"
                          min={24}
                          max={120}
                          step={2}
                          value={Number(form.signatureHeight) || 48}
                          onChange={(e) => setForm((prev) => ({ ...prev, signatureHeight: Number(e.target.value) }))}
                          className="w-full accent-[var(--indigo-600)] cursor-pointer"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Alignment in Bottom-Right Box</label>
                      <div className="grid grid-cols-3 gap-1 bg-[var(--bg-page)] p-1 rounded-lg">
                        {[
                          { value: "left", label: "Left" },
                          { value: "center", label: "Center" },
                          { value: "right", label: "Right" },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, signatureAlign: opt.value }))}
                            className={`px-2 py-1 text-[11px] font-medium rounded-md transition ${
                              (form.signatureAlign || "right") === opt.value
                                ? "bg-white text-[var(--text-heading)]"
                                : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Authorized Signatory Name</label>
                        <input
                          type="text"
                          value={form.authorizedPerson || ""}
                          onChange={(e) => setForm((prev) => ({ ...prev, authorizedPerson: e.target.value }))}
                          placeholder="e.g. Rajesh Kumar"
                          className="w-full px-2.5 py-1.5 text-xs border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--indigo-600)] focus:border-[var(--border)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Designation / Label</label>
                        <input
                          type="text"
                          value={form.signatoryLabel ?? "Authorized Signatory"}
                          onChange={(e) => setForm((prev) => ({ ...prev, signatoryLabel: e.target.value }))}
                          placeholder="Authorized Signatory"
                          className="w-full px-2.5 py-1.5 text-xs border border-[var(--border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--indigo-600)] focus:border-[var(--border)]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* â”€â”€ LIVE INVOICE PREVIEW (MASTER TAXINVOICE) â”€â”€ */}
          <div className="bg-white p-6 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-heading)]">Live Invoice Branding Preview</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Instant preview of your Business Logo (Left), fixed BILZET Logo (Top-Right), and Authorized Signature (Bottom-Right).
                </p>
              </div>
              <div className="flex items-center gap-1 bg-[var(--bg-page)] p-1 rounded-lg self-start sm:self-auto">
                {[
                  { value: "A4", label: "A4" },
                  { value: "A5", label: "A5" },
                  { value: "80mm", label: "80mm Thermal" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, paperSize: opt.value }))}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition ${
                      (form.paperSize || "A4") === opt.value
                        ? "bg-white text-[var(--text-heading)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Master Invoice Frame */}
            <div className="bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-control)] p-3 sm:p-5 overflow-x-auto">
              <div className="mx-auto flex justify-center">
                <TaxInvoice
                  invoice={{
                    ...sampleInvoiceData,
                    business: {
                      ...(sampleInvoiceData?.business || {}),
                      name: form.shopName || sampleInvoiceData?.business?.name,
                      address: form.address || sampleInvoiceData?.business?.address,
                      phone: form.phone || sampleInvoiceData?.business?.phone,
                      email: form.email || sampleInvoiceData?.business?.email,
                      gstin: form.gstin || sampleInvoiceData?.business?.gstin,
                      logoUrl: form.logoUrl,
                      signatureUrl: form.signatureUrl,
                      authorizedPerson: form.authorizedPerson,
                    },
                  }}
                  shopSettings={form}
                  plan={activePlan}
                  isModal={false}
                  showActions={false}
                />
              </div>
            </div>

            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 pt-2">
              <p className="text-[11px] text-[var(--text-muted)] italic">
                Note: Saved branding preferences apply per store across A4, A5, 80mm thermal prints, downloaded PDFs, and WhatsApp invoices.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="neutral"
                  size="sm"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      logoWidth: 120,
                      logoHeight: 52,
                      logoAlign: "left",
                      logoLayout: "side",
                      signatureWidth: 140,
                      signatureHeight: 48,
                      signatureAlign: "right",
                      authorizedPerson: "",
                      signatoryLabel: "Authorized Signatory",
                    }))
                  }
                  disabled={saving}
                >
                  Reset Branding
                </Button>
                <Button
                  variant="neutral"
                  size="sm"
                  onClick={handleReset}
                  disabled={saving}
                >
                  Cancel Changes
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSaveAll}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
                <Button
                  variant="neutral"
                  size="sm"
                  icon={Eye}
                  onClick={() => setShowInvoicePreviewModal(true)}
                >
                  Preview Full Bill
                </Button>
              </div>
            </div>
          </div>

          {/* Bottom Save Bar */}
          <div className="pt-4 border-t border-[var(--border)] flex items-center justify-end gap-3">
            <Button variant="neutral" size="sm" onClick={handleReset} disabled={saving}>
              Cancel
            </Button>
            <Button
              variant={savedSuccess ? "success" : "primary"}
              size="sm"
              icon={savedSuccess ? Check : Save}
              onClick={handleSaveAll}
              disabled={saving}
            >
              {saving ? "Saving…" : savedSuccess ? "Saved!" : "Save Changes"}
            </Button>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          SECTION 3: STORE INFORMATION
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "store" && (
        <div className="bg-white p-6 sm:p-7 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-6">
          <div className="border-b border-[var(--border)] pb-3">
            <h2 className="text-base font-bold text-[var(--text-heading)]">Store Information</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Specific outlet or branch details used for point of sale billing and branch identification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className={labelCls}>Store Name</label>
              <input
                type="text"
                value={form.storeName || form.shopName || ""}
                onChange={(e) => handleFieldChange("storeName", e.target.value)}
                placeholder="e.g. Central Outlet - Store #1"
                className={inputCls}
              />
              <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                Branch or franchise name for this physical outlet.
              </span>
            </div>

            <div>
              <label className={labelCls}>Store Location / Landmark</label>
              <input
                type="text"
                value={form.storeLocation || form.address || ""}
                onChange={(e) => handleFieldChange("storeLocation", e.target.value)}
                placeholder="e.g. Ground Floor, West Wing"
                className={inputCls}
              />
              <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                Local branch address or mall location.
              </span>
            </div>

            <div>
              <label className={labelCls}>Store Phone Number</label>
              <input
                type="tel"
                value={form.storePhone || form.phone || ""}
                onChange={(e) => handleFieldChange("storePhone", e.target.value)}
                placeholder="e.g. +91 9876543210"
                className={inputCls}
              />
              <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                Counter or cash desk contact number.
              </span>
            </div>

            <div>
              <label className={labelCls}>Store Email Address</label>
              <input
                type="email"
                value={form.storeEmail || form.email || ""}
                onChange={(e) => handleFieldChange("storeEmail", e.target.value)}
                placeholder="e.g. store1@bilzet.app"
                className={inputCls}
              />
              <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                Direct branch correspondence email.
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border)] flex items-center justify-end gap-3">
            <Button variant="neutral" size="sm" onClick={handleReset} disabled={saving}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Save}
              onClick={handleSaveAll}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save Store Information"}
            </Button>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          SECTION 3: TAX & BILLING
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "tax" && (
        <div className="space-y-6">
          {/* Subsection 3.1: GST Details & Preferences */}
          <div className="bg-white p-6 sm:p-7 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-5">
            <div className="border-b border-[var(--border)] pb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[var(--text-heading)]">GST &amp; Tax Preferences</h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Goods and Services Tax identification, place of supply, and default calculation rules.
                </p>
              </div>
              <span className="text-[10px] font-bold text-[var(--text-heading)]">
                FREE INCLUDED
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelCls}>GSTIN (Goods and Services Tax Number)</label>
                <input
                  type="text"
                  maxLength={15}
                  value={form.gstin || ""}
                  onChange={(e) => handleFieldChange("gstin", e.target.value.toUpperCase())}
                  placeholder="33AAAAA0000A1Z5"
                  className={`${inputCls} font-mono uppercase font-bold tracking-wider`}
                />
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  15-digit Indian GST identification number.
                </span>
              </div>

              <div>
                <label className={labelCls}>State &amp; State Code</label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    maxLength={2}
                    value={form.stateCode || ""}
                    onChange={(e) => handleFieldChange("stateCode", e.target.value)}
                    placeholder="33"
                    className={`${inputCls} font-mono text-center`}
                  />
                  <input
                    type="text"
                    value={form.state || ""}
                    onChange={(e) => handleFieldChange("state", e.target.value)}
                    placeholder="Tamil Nadu"
                    className={`${inputCls} col-span-2`}
                  />
                </div>
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Determines CGST + SGST vs IGST for inter-state supply.
                </span>
              </div>

              <div>
                <label className={labelCls}>Default Tax Rate (%)</label>
                <select
                  value={form.defaultTaxRate || "18"}
                  onChange={(e) => handleFieldChange("defaultTaxRate", e.target.value)}
                  className={inputCls}
                >
                  <option value="0">0% (Exempt)</option>
                  <option value="5">5% (Essentials)</option>
                  <option value="12">12% (Standard Low)</option>
                  <option value="18">18% (Standard General)</option>
                  <option value="28">28% (Luxury / Higher)</option>
                </select>
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Pre-selected tax rate for new products and quick billing.
                </span>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.enableGst}
                    onChange={(e) => handleFieldChange("enableGst", e.target.checked)}
                    className="w-4 h-4 rounded text-[var(--text-heading)] focus:ring-[var(--indigo-600)] border-[var(--border)]"
                  />
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Enable GST calculations on sales
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.showHsnSummary}
                    onChange={(e) => handleFieldChange("showHsnSummary", e.target.checked)}
                    className="w-4 h-4 rounded text-[var(--text-heading)] focus:ring-[var(--indigo-600)] border-[var(--border)]"
                  />
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Print HSN/SAC summary table on invoices
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Subsection 3.2: Invoice Settings (Numbering, Title, Paper Size) */}
          <div className="bg-white p-6 sm:p-7 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-6">
            <div className="border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-bold text-[var(--text-heading)]">Invoice Settings &amp; Printing</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Document title, serial numbering prefix, paper layout, and watermark rules.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelCls}>Document Title</label>
                <input
                  type="text"
                  value={form.invoiceTitle || "TAX INVOICE"}
                  onChange={(e) => handleFieldChange("invoiceTitle", e.target.value)}
                  placeholder="TAX INVOICE"
                  className={inputCls}
                />
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Header printed at the top of the bill (e.g. TAX INVOICE, RETAIL BILL, CASH MEMO).
                </span>
              </div>

              <div>
                <label className={labelCls}>Invoice Prefix</label>
                <input
                  type="text"
                  value={form.invoicePrefix || "INV-2026-"}
                  onChange={(e) => handleFieldChange("invoicePrefix", e.target.value)}
                  placeholder="INV-2026-"
                  className={`${inputCls} font-mono`}
                />
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Prefix placed before sequential invoice numbers (e.g. INV-2026-0001).
                </span>
              </div>
            </div>

            {/* Paper Size Gating */}
            <div className="space-y-3 pt-2">
              <label className={labelCls}>Paper Size &amp; Printer Layout</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PAPER_SIZES.map((paper) => {
                  const isLocked = !isFeatureUnlocked(paper.tier);
                  const isSelected = form.paperSize === paper.id;
                  return (
                    <div
                      key={paper.id}
                      onClick={() => {
                        if (!isLocked) {
                          handleFieldChange("paperSize", paper.id);
                        }
                      }}
                      className={`p-3.5 rounded-[var(--radius-control)] border transition relative flex items-start justify-between cursor-pointer ${
                        isSelected
                          ? "border-[var(--indigo-600)] bg-[var(--surface-soft)]/50"
                          : isLocked
                          ? "border-[var(--border)] bg-[var(--bg-page)] opacity-90 cursor-default"
                          : "border-[var(--border)] hover:border-[var(--border)] bg-white"
                      }`}
                    >
                      <div className="space-y-1 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[var(--text-heading)]">{paper.label}</span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                              paper.tier === "FREE"
                                ? "bg-[var(--surface-soft)] text-[var(--text-heading)] border-[var(--border)]"
                                : paper.tier === "PRO"
                                ? "bg-[var(--surface-soft)] text-[var(--indigo-700)] border-[var(--indigo-600)]/30"
                                : "bg-[var(--surface)] text-[var(--text-heading)] border-[var(--indigo-600)]"
                            }`}
                          >
                            {paper.tier}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)]">{paper.desc}</p>
                      </div>

                      {isLocked ? (
                        <div className="shrink-0 flex flex-col items-end gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--text-secondary)]">
                            <Lock size={10} /> Locked
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpgrade(paper.tier);
                            }}
                            className="text-[11px] font-bold text-[var(--text-heading)] hover:text-[var(--indigo-700)] underline"
                          >
                            Upgrade to {paper.tier === "PREMIUM" ? "Premium" : "Pro"}
                          </button>
                        </div>
                      ) : (
                        <div className="shrink-0 pt-0.5">
                          <input
                            type="radio"
                            name="paperSize"
                            checked={isSelected}
                            onChange={() => handleFieldChange("paperSize", paper.id)}
                            className="w-4 h-4 text-[var(--text-heading)] border-[var(--border)]"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Watermark Removal (Pro Feature) */}
            <div className="p-4 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-page)] space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--text-heading)]">Remove BILZET Watermark</span>
                    {!isFeatureUnlocked("PRO") && (
                      <span className="text-[10px] font-bold text-[var(--text-heading)] inline-flex items-center gap-1">
                        <Lock size={10} /> PRO FEATURE
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Print bills with pure 100% white-label store branding without "Powered by BILZET".
                  </p>
                </div>

                {!isFeatureUnlocked("PRO") ? (
                  <Button
                    variant="neutral"
                    size="sm"
                    icon={Lock}
                    onClick={() => handleUpgrade("PRO")}
                  >
                    Upgrade to Pro
                  </Button>
                ) : (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!form.showWatermark || form.removeWatermark}
                      onChange={(e) => {
                        handleFieldChange("showWatermark", !e.target.checked);
                        handleFieldChange("removeWatermark", e.target.checked);
                      }}
                      className="w-4 h-4 rounded text-[var(--text-heading)] focus:ring-[var(--indigo-600)] border-[var(--border)]"
                    />
                    <span className="text-xs font-bold text-[var(--text-secondary)]">Remove Watermark</span>
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Subsection 3.3: Direct Bank Settlement & Scan-to-Pay UPI QR (Pro Feature) */}
          <div className="bg-white p-6 sm:p-7 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-5">
            <div className="border-b border-[var(--border)] pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[var(--text-heading)]">
                    Bank Settlement &amp; UPI QR Code
                  </h2>
                  {!isFeatureUnlocked("PRO") && (
                    <span className="text-[10px] font-bold text-[var(--text-heading)] inline-flex items-center gap-1">
                      <Lock size={10} /> PRO FEATURE
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Print bank account details and dynamic scan-and-pay UPI QR on invoices for instant customer settlement.
                </p>
              </div>

              {!isFeatureUnlocked("PRO") ? (
                <Button
                  variant="primary"
                  size="sm"
                  icon={Lock}
                  onClick={() => handleUpgrade("PRO")}
                >
                  Upgrade to Pro
                </Button>
              ) : (
                isAuthorizedAdmin && (
                  <button
                    type="button"
                    onClick={() => setShowFullBankDetails(!showFullBankDetails)}
                    className="text-xs font-semibold text-[var(--text-heading)] hover:text-[var(--indigo-700)] flex items-center gap-1"
                  >
                    {showFullBankDetails ? <EyeOff size={13} /> : <Eye size={13} />}
                    <span>{showFullBankDetails ? "Mask Details" : "Reveal Numbers"}</span>
                  </button>
                )
              )}
            </div>

            {!isFeatureUnlocked("PRO") ? (
              <div className="p-5 rounded-[var(--radius-control)] border border-dashed border-[var(--indigo-600)]/30 bg-[var(--surface-soft)]/40 text-center space-y-2">
                <CreditCard size={28} className="mx-auto text-[var(--text-heading)]" />
                <h3 className="text-xs font-bold text-[var(--text-heading)]">
                  Accept Direct Bank Payments &amp; UPI QR on Invoices
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)] max-w-md mx-auto">
                  Upgrade to Pro to include your bank beneficiary name, account number, IFSC code, and scan-and-pay UPI QR code automatically on all printed and PDF invoices.
                </p>
                <div className="pt-2">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={ExternalLink}
                    onClick={() => handleUpgrade("PRO")}
                  >
                    Upgrade to Pro to Unlock
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelCls}>Bank Name</label>
                  <input
                    type="text"
                    value={form.bankName || ""}
                    onChange={(e) => handleFieldChange("bankName", e.target.value)}
                    placeholder="e.g. HDFC Bank Ltd"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Beneficiary / Account Holder</label>
                  <input
                    type="text"
                    value={form.accountHolder || ""}
                    onChange={(e) => handleFieldChange("accountHolder", e.target.value)}
                    placeholder="e.g. BILZET Retail Mart"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Account Number</label>
                  <input
                    type="text"
                    value={
                      showFullBankDetails
                        ? form.accountNumber || ""
                        : maskAccountNumber(form.accountNumber, false)
                    }
                    disabled={!showFullBankDetails}
                    onChange={(e) => handleFieldChange("accountNumber", e.target.value)}
                    placeholder="50200012345678"
                    className={`${inputCls} font-mono`}
                  />
                </div>

                <div>
                  <label className={labelCls}>IFSC Code</label>
                  <input
                    type="text"
                    value={form.ifsc || ""}
                    onChange={(e) => handleFieldChange("ifsc", e.target.value.toUpperCase())}
                    placeholder="HDFC0001234"
                    className={`${inputCls} font-mono uppercase`}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelCls}>UPI ID (VPA)</label>
                  <input
                    type="text"
                    value={form.upiId || ""}
                    onChange={(e) => handleFieldChange("upiId", e.target.value)}
                    placeholder="e.g. bilzet@hdfcbank"
                    className={`${inputCls} font-mono`}
                  />
                  <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                    Dynamic QR code generated from this UPI ID will be printed on bills.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Subsection 3.4: Appearance & Brand Colors */}
          <div className="bg-white p-6 sm:p-7 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-5">
            <div className="border-b border-[var(--border)] pb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[var(--text-heading)]">Color Palette &amp; Themes</h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Choose the invoice accent color. Free includes 3 standard themes. Custom HEX color requires Premium.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <label className={labelCls}>Standard Color Palettes</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {COLOR_THEMES.slice(0, 4).map((theme) => {
                  const isSel = form.colorTheme === theme.id && !form.customColor;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => {
                        handleFieldChange("colorTheme", theme.id);
                        handleFieldChange("customColor", "");
                      }}
                      className={`p-3 rounded-[var(--radius-control)] border text-left transition flex items-center gap-2.5 cursor-pointer ${
                        isSel
                          ? "border-[var(--indigo-600)] bg-[var(--surface-soft)]/40"
                          : "border-[var(--border)] hover:border-[var(--border)] bg-white"
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full shrink-0 border border-[var(--text-heading)]/10"
                        style={{ backgroundColor: theme.primary }}
                      />
                      <span className="text-xs font-semibold text-[var(--text-heading)]">{theme.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Custom HEX Color (Premium Feature) */}
              <div className="p-4 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-page)] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[var(--text-heading)]">Custom Brand HEX Color</span>
                      {!isFeatureUnlocked("PREMIUM") && (
                        <span className="text-[10px] font-bold text-[var(--text-heading)] inline-flex items-center gap-1">
                          <Lock size={10} /> PREMIUM FEATURE
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      Use your exact company brand color on invoice headers, tables, and totals.
                    </p>
                  </div>

                  {!isFeatureUnlocked("PREMIUM") ? (
                    <Button
                      variant="neutral"
                      size="sm"
                      icon={Lock}
                      onClick={() => handleUpgrade("PREMIUM")}
                    >
                      Upgrade to Premium
                    </Button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.customColor || "#1F2340"}
                        onChange={(e) => handleFieldChange("customColor", e.target.value)}
                        className="w-8 h-8 rounded-lg cursor-pointer border border-[var(--border)]"
                      />
                      <input
                        type="text"
                        value={form.customColor || ""}
                        onChange={(e) => handleFieldChange("customColor", e.target.value)}
                        placeholder="#1F2340"
                        className={`${inputCls} w-28 font-mono`}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Subsection 3.5: Notes, Terms & Signatory */}
          <div className="bg-white p-6 sm:p-7 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-5">
            <div className="border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-bold text-[var(--text-heading)]">Terms, Greetings &amp; Signatures</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Customer notes, terms of sale, and authorized signatory line.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelCls}>Thank-You Note / Greeting</label>
                <input
                  type="text"
                  value={form.thankYouMessage || form.notes || "Thank you for shopping with us! Visit again."}
                  onChange={(e) => {
                    handleFieldChange("thankYouMessage", e.target.value);
                    handleFieldChange("notes", e.target.value);
                  }}
                  placeholder="Thank you for shopping with us! Visit again."
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Authorized Signatory Name</label>
                <input
                  type="text"
                  value={form.authorizedPerson || ""}
                  onChange={(e) => handleFieldChange("authorizedPerson", e.target.value)}
                  placeholder="e.g. Karthi Kevan"
                  className={inputCls}
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelCls}>Terms &amp; Conditions (Printed on bill)</label>
                <textarea
                  rows={3}
                  value={form.terms || ""}
                  onChange={(e) => handleFieldChange("terms", e.target.value)}
                  placeholder="1. Goods once sold will not be taken back without valid bill.&#10;2. Subject to local jurisdiction."
                  className={`${inputCls} font-mono text-[11px] leading-relaxed`}
                />
              </div>
            </div>

            {/* â”€â”€ Business Logo & Authorized Signature (Screenshot 2) â”€â”€ */}
            <div className="pt-5 border-t border-[var(--border)]">
              <div className="border-b border-[var(--border)] pb-3 mb-5">
                <div className="flex items-center gap-2">
                  <FileSignature size={18} className="text-[var(--text-heading)]" />
                  <h3 className="text-sm font-bold text-[var(--text-heading)]">
                    Business Logo &amp; Authorized Signature
                  </h3>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Upload official business logo and authorized signature to display on tax invoices, quotations, print layouts, and customer receipts.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 1. Business Logo Upload */}
                <div className="space-y-3 bg-[#F4F5FB] p-4 rounded-[var(--radius-control)] border border-[var(--border)]">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-xs font-bold text-[var(--text-heading)] block">
                        Business Logo
                      </label>
                      <span className="text-[11px] text-[var(--text-secondary)] block">
                        PNG, JPG, JPEG, or WebP (max 2MB)
                      </span>
                    </div>
                    {form.logoUrl && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--text-heading)]">
                        <Check size={10} /> Uploaded
                      </span>
                    )}
                  </div>

                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    className="hidden"
                    onChange={handleLogoFileChange}
                  />

                  {form.logoUrl ? (
                    <div className="p-3 rounded-lg border border-[var(--border)] bg-white flex flex-col items-center justify-center space-y-2.5">
                      <div className="w-full h-24 flex items-center justify-center p-2 rounded bg-[var(--bg-page)] border border-[var(--border)]">
                        <img
                          src={resolveAssetUrl(form.logoUrl)}
                          alt="Business Logo Preview"
                          className="max-h-20 max-w-full object-contain"
                        />
                      </div>
                      <div className="flex items-center gap-2 w-full justify-end">
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          disabled={uploadingLogo}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-page)] transition cursor-pointer flex items-center gap-1.5"
                        >
                          {uploadingLogo ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                          <span>Replace Logo</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveLogo}
                          disabled={uploadingLogo}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--indigo-600)] text-[var(--text-heading)] hover:bg-[var(--surface)] transition cursor-pointer flex items-center gap-1.5"
                        >
                          <Trash2 size={13} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => logoInputRef.current?.click()}
                      className="p-6 rounded-lg border-2 border-dashed border-[var(--border)] hover:border-[var(--indigo-600)] bg-white hover:bg-[var(--surface-soft)]/20 transition cursor-pointer text-center space-y-1.5"
                    >
                      <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--text-heading)] mx-auto flex items-center justify-center">
                        {uploadingLogo ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                      </div>
                      <p className="text-xs font-bold text-[var(--text-heading)]">
                        {uploadingLogo ? "Uploading logo…" : "Upload Business Logo"}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        Displays on invoice headers, print receipts, and quotations
                      </p>
                    </div>
                  )}

                  {/* Show Logo Toggle */}
                  <label className="flex items-center justify-between p-2.5 rounded-lg border border-[var(--border)] bg-white cursor-pointer hover:bg-[var(--bg-page)] transition">
                    <div>
                      <span className="text-xs font-semibold text-[var(--text-heading)] block">
                        Display logo on invoices &amp; quotations
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] block">
                        Include in master document headers and printouts
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(form.showLogoOnInvoices)}
                      disabled={!form.logoUrl}
                      onChange={(e) => handleFieldChange("showLogoOnInvoices", e.target.checked)}
                      className="w-4 h-4 rounded text-[var(--text-heading)] focus:ring-[var(--indigo-600)] border-[var(--border)] disabled:opacity-50 cursor-pointer"
                    />
                  </label>
                </div>

                {/* 2. Authorized Signature Upload */}
                <div className="space-y-3 bg-[#F4F5FB] p-4 rounded-[var(--radius-control)] border border-[var(--border)]">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-xs font-bold text-[var(--text-heading)] block">
                        Authorized Signature
                      </label>
                      <span className="text-[11px] text-[var(--text-secondary)] block">
                        Transparent PNG or JPG (max 2MB)
                      </span>
                    </div>
                    {form.signatureUrl && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--text-heading)]">
                        <Check size={10} /> Uploaded
                      </span>
                    )}
                  </div>

                  <input
                    ref={signatureInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    className="hidden"
                    onChange={handleSignatureFileChange}
                  />

                  {form.signatureUrl ? (
                    <div className="p-3 rounded-lg border border-[var(--border)] bg-white flex flex-col items-center justify-center space-y-2.5">
                      <div className="w-full h-24 flex items-center justify-center p-2 rounded bg-[var(--bg-page)] border border-[var(--border)] relative">
                        <div className="absolute inset-1 opacity-15 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] [background-size:6px_6px]" />
                        <img
                          src={resolveAssetUrl(form.signatureUrl)}
                          alt="Authorized Signature Preview"
                          className="max-h-20 max-w-full object-contain relative z-10"
                        />
                      </div>
                      <div className="flex items-center gap-2 w-full justify-end">
                        <button
                          type="button"
                          onClick={() => signatureInputRef.current?.click()}
                          disabled={uploadingSignature}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-page)] transition cursor-pointer flex items-center gap-1.5"
                        >
                          {uploadingSignature ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                          <span>Replace Signature</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveSignature}
                          disabled={uploadingSignature}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--indigo-600)] text-[var(--text-heading)] hover:bg-[var(--surface)] transition cursor-pointer flex items-center gap-1.5"
                        >
                          <Trash2 size={13} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => signatureInputRef.current?.click()}
                      className="p-6 rounded-lg border-2 border-dashed border-[var(--border)] hover:border-[var(--indigo-600)] bg-white hover:bg-[var(--surface-soft)]/20 transition cursor-pointer text-center space-y-1.5"
                    >
                      <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--text-heading)] mx-auto flex items-center justify-center">
                        {uploadingSignature ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                      </div>
                      <p className="text-xs font-bold text-[var(--text-heading)]">
                        {uploadingSignature ? "Uploading signature…" : "Upload Authorized Signature"}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        Appears above the Authorized Signatory name
                      </p>
                    </div>
                  )}

                  {/* Independent Toggles: Invoices vs Quotations */}
                  <div className="space-y-2">
                    <label className="flex items-center justify-between p-2 rounded-lg border border-[var(--border)] bg-white cursor-pointer hover:bg-[var(--bg-page)] transition">
                      <div>
                        <span className="text-xs font-semibold text-[var(--text-heading)] block">
                          Enable signature on Invoices
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)] block">
                          Displays on Sales Invoices &amp; Printouts
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={Boolean(form.showSignatureOnInvoices)}
                        disabled={!form.signatureUrl}
                        onChange={(e) => handleFieldChange("showSignatureOnInvoices", e.target.checked)}
                        className="w-4 h-4 rounded text-[var(--text-heading)] focus:ring-[var(--indigo-600)] border-[var(--border)] disabled:opacity-50 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between p-2 rounded-lg border border-[var(--border)] bg-white cursor-pointer hover:bg-[var(--bg-page)] transition">
                      <div>
                        <span className="text-xs font-semibold text-[var(--text-heading)] block">
                          Enable signature on Quotations
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)] block">
                          Displays on formal Quotations &amp; Proformas
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={Boolean(form.showSignatureOnQuotations)}
                        disabled={!form.signatureUrl}
                        onChange={(e) => handleFieldChange("showSignatureOnQuotations", e.target.checked)}
                        className="w-4 h-4 rounded text-[var(--text-heading)] focus:ring-[var(--indigo-600)] border-[var(--border)] disabled:opacity-50 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between">
              <Button
                variant="neutral"
                size="sm"
                icon={Eye}
                onClick={() => setShowInvoicePreviewModal(true)}
              >
                Preview Invoice Sample
              </Button>

              <div className="flex items-center gap-3">
                <Button variant="neutral" size="sm" onClick={handleReset} disabled={saving}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Save}
                  onClick={handleSaveAll}
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Save Tax & Billing"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          SECTION 4: USERS & PERMISSIONS
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "users" && (
        <div className="space-y-4">
          {/* Sub-tabs for Staff Access vs Roles */}
          <div className="bg-white p-2 rounded-[var(--radius-panel)] border border-[var(--border)] flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUsersSubTab("staff")}
              className={`px-4 py-2 rounded-[var(--radius-control)] text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                usersSubTab === "staff"
                  ? "bg-[var(--indigo-600)] text-white"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-page)]"
              }`}
            >
              <Users size={14} />
              <span>Staff &amp; Manager Access</span>
            </button>

            <button
              type="button"
              onClick={() => setUsersSubTab("roles")}
              className={`px-4 py-2 rounded-[var(--radius-control)] text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                usersSubTab === "roles"
                  ? "bg-[var(--indigo-600)] text-white"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-page)]"
              }`}
            >
              <Shield size={14} />
              <span>Roles &amp; Permissions</span>
            </button>
          </div>

          {usersSubTab === "staff" ? (
            <div className="w-full">
              <TeamManagement />
            </div>
          ) : (
            <div className="w-full">
              <RolesManagement />
            </div>
          )}
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          SECTION 5: NOTIFICATIONS & PREFERENCES
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "preferences" && (
        <div className="space-y-6">
          {/* Subsection 5.1: Notifications */}
          <div className="bg-white p-6 sm:p-7 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-5">
            <div className="border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-bold text-[var(--text-heading)]">Notification Settings</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Configure automated customer receipts and business alert channels.
              </p>
            </div>

            <div className="space-y-4">
              <label className="flex items-start gap-3 p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] hover:bg-[var(--bg-page)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.notifyWhatsApp}
                  onChange={(e) => handleFieldChange("notifyWhatsApp", e.target.checked)}
                  className="w-4 h-4 rounded text-[var(--text-heading)] focus:ring-[var(--indigo-600)] border-[var(--border)] mt-0.5"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-[var(--text-heading)] block">
                    WhatsApp Bill Sharing Prompt
                  </span>
                  <span className="text-[11px] text-[var(--text-secondary)] block">
                    Automatically display a one-click WhatsApp share button after generating each new invoice.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] hover:bg-[var(--bg-page)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.notifySms}
                  onChange={(e) => handleFieldChange("notifySms", e.target.checked)}
                  className="w-4 h-4 rounded text-[var(--text-heading)] focus:ring-[var(--indigo-600)] border-[var(--border)] mt-0.5"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-[var(--text-heading)] block">
                    SMS Order Dispatch Alerts
                  </span>
                  <span className="text-[11px] text-[var(--text-secondary)] block">
                    Send real-time SMS delivery confirmation alerts when goods are marked as dispatched.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] hover:bg-[var(--bg-page)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.notifyEmail}
                  onChange={(e) => handleFieldChange("notifyEmail", e.target.checked)}
                  className="w-4 h-4 rounded text-[var(--text-heading)] focus:ring-[var(--indigo-600)] border-[var(--border)] mt-0.5"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-[var(--text-heading)] block">
                    Email PDF Invoice Copies
                  </span>
                  <span className="text-[11px] text-[var(--text-secondary)] block">
                    Attach clean PDF copies of finalized invoices and send to the customer's email address.
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Subsection 5.2: Business Shift & Attendance Preferences */}
          <div className="bg-white p-6 sm:p-7 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-5">
            <div className="border-b border-[var(--border)] pb-3">
              <h2 className="text-base font-bold text-[var(--text-heading)]">Business Shift &amp; Working Hours</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Standard office opening and closing hours, grace periods, weekly off days, and automated attendance rules.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className={labelCls}>Office Opening Time</label>
                <input
                  type="time"
                  value={attSettings.officeStartTime}
                  onChange={(e) => setAttSettings({ ...attSettings, officeStartTime: e.target.value })}
                  className={inputCls}
                />
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Morning start time for daily business operations (e.g. 09:00 AM).
                </span>
              </div>

              <div>
                <label className={labelCls}>Office Closing Time</label>
                <input
                  type="time"
                  value={attSettings.officeClosingTime}
                  onChange={(e) => setAttSettings({ ...attSettings, officeClosingTime: e.target.value })}
                  className={inputCls}
                />
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Evening closing time for daily business operations (e.g. 06:00 PM).
                </span>
              </div>

              <div>
                <label className={labelCls}>Grace Period (Minutes)</label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={attSettings.gracePeriod}
                  onChange={(e) =>
                    setAttSettings({ ...attSettings, gracePeriod: Number(e.target.value) })
                  }
                  className={`${inputCls} font-mono`}
                />
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Allowable late arrival without penalty (e.g. 15 minutes).
                </span>
              </div>

              <div>
                <label className={labelCls}>Late Threshold Time</label>
                <input
                  type="time"
                  value={attSettings.lateThreshold}
                  onChange={(e) => setAttSettings({ ...attSettings, lateThreshold: e.target.value })}
                  className={inputCls}
                />
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Check-ins after this time are marked as Late.
                </span>
              </div>

              <div>
                <label className={labelCls}>Minimum Working Hours (Full Day)</label>
                <input
                  type="number"
                  step="0.5"
                  min="4"
                  max="16"
                  value={attSettings.minWorkingHours}
                  onChange={(e) =>
                    setAttSettings({ ...attSettings, minWorkingHours: Number(e.target.value) })
                  }
                  className={`${inputCls} font-mono`}
                />
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Hours needed to qualify for a full day's attendance (e.g. 8.0 hrs).
                </span>
              </div>

              <div>
                <label className={labelCls}>Half-Day Threshold (Hours)</label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="12"
                  value={attSettings.halfDayThreshold}
                  onChange={(e) =>
                    setAttSettings({ ...attSettings, halfDayThreshold: Number(e.target.value) })
                  }
                  className={`${inputCls} font-mono`}
                />
                <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                  Working hours below this are recorded as half-day.
                </span>
              </div>

              <div className="sm:col-span-2">
                <label className={labelCls}>Weekly Holidays</label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {["Sunday", "Saturday", "Friday"].map((day) => {
                    const isChecked = attSettings.weeklyHolidays?.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          const list = [...(attSettings.weeklyHolidays || [])];
                          if (isChecked) {
                            setAttSettings({
                              ...attSettings,
                              weeklyHolidays: list.filter((d) => d !== day),
                            });
                          } else {
                            setAttSettings({
                              ...attSettings,
                              weeklyHolidays: [...list, day],
                            });
                          }
                        }}
                        className={`px-3 py-1.5 rounded-[var(--radius-control)] text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                          isChecked
                            ? "bg-[var(--indigo-600)] text-white"
                            : "bg-[var(--bg-page)] text-[var(--text-secondary)] hover:bg-[var(--indigo-100)]"
                        }`}
                      >
                        <span>{day}</span>
                        {isChecked && <Check size={12} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className={labelCls}>Overtime Rate Multiplier</label>
                <select
                  value={attSettings.overtimeRate}
                  onChange={(e) =>
                    setAttSettings({ ...attSettings, overtimeRate: Number(e.target.value) })
                  }
                  className={inputCls}
                >
                  <option value={1.0}>1.0x (Standard hourly rate)</option>
                  <option value={1.5}>1.5x (Standard 150% overtime)</option>
                  <option value={2.0}>2.0x (Double rate)</option>
                </select>
              </div>

              <div>
                <label className={labelCls}>Late Attendance Deduction Rule</label>
                <select
                  value={attSettings.lateDeductionRule}
                  onChange={(e) =>
                    setAttSettings({ ...attSettings, lateDeductionRule: e.target.value })
                  }
                  className={inputCls}
                >
                  <option value="3_TO_HALF_DAY">3 Late Marks = 0.5 Day Salary Deduction</option>
                  <option value="2_TO_HALF_DAY">2 Late Marks = 0.5 Day Salary Deduction</option>
                  <option value="NONE">No Automatic Deduction</option>
                </select>
              </div>
            </div>

            {/* Subsection 5.3: Refer & Earn Partner Program */}
            <div className="bg-[var(--surface)] border border-[var(--border)] p-5 sm:p-6 rounded-[var(--radius-panel)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--text-heading)] border border-[var(--indigo-600)]/20 flex items-center justify-center shrink-0">
                  <Star size={18} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-[var(--text-heading)] font-heading">Refer &amp; Earn Merchant Rewards</h3>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 font-medium">
                    Invite fellow retail merchants to BILZET. They get 10% off their subscription, and you get 1 bonus month of Pro ERP.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate("/referral")}
                className="px-5 py-2.5 rounded-[var(--radius-control)] bg-[var(--indigo-600)] hover:bg-[#1F2340] text-white text-xs font-bold shrink-0 transition-colors cursor-pointer flex items-center justify-center gap-2 self-start sm:self-center"
              >
                <span>View Refer &amp; Earn</span>
                <ArrowRight size={13} className="text-[var(--text-heading)]" />
              </button>
            </div>

            <div className="pt-4 border-t border-[var(--border)] flex items-center justify-end gap-3">
              <Button variant="neutral" size="sm" onClick={handleReset} disabled={saving}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Save}
                onClick={handleSaveAll}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save Preferences"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MODAL: FULL MASTER INVOICE PREVIEW
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {showInvoicePreviewModal && (
        <TaxInvoice
          invoice={{
            ...sampleInvoiceData,
            business: {
              name: form.shopName || form.storeName || "BILZET Retail Mart",
              address: form.address || form.storeLocation || "123 Commercial Plaza, Main Market",
              phone: form.phone || form.storePhone || "+91 9876543210",
              email: form.email || form.storeEmail || "billing@bilzet.app",
              gstin: form.gstin || "33AAAAA0000A1Z5",
              state: form.state || "Tamil Nadu",
              stateCode: form.stateCode || "33",
              logoUrl: form.logoUrl || "",
              signatureUrl: form.signatureUrl || "",
            },
          }}
          shopSettings={form}
          plan={activePlan}
          isModal={true}
          onClose={() => setShowInvoicePreviewModal(false)}
        />
      )}
    </div>
  );
}
