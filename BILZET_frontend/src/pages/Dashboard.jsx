import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  RefreshCw,
  UserPlus,
  PackagePlus,
  CreditCard,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  Copy,
  Check,
  ShoppingCart,
  Receipt,
  ExternalLink,
  MessageSquare,
  BarChart3,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Layers,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Calendar,
  ArrowRight,
  Search,
  Building2,
  Eye,
  Share2,
  Wallet,
  Boxes,
  FileSpreadsheet,
  Scale,
  ShoppingBag,
  CheckSquare,
  Paperclip,
  QrCode,
  Phone,
  Filter,
  X,
  ChevronRight,
  Shield,
  HelpCircle,
  Package,
  Users,
} from "lucide-react";
import {
  dashboardApi,
  EMPTY_DASHBOARD_DATA,
  settingsApi,
  productsApi,
  customersApi,
  salesApi,
  caConnectApi,
  expensesApi,
} from "../api";
import { mockDashboardData } from "../api/mockData";
import { useAuth } from "../store/auth";
import Modal from "../components/common/Modal";
import TaxInvoice from "../components/invoice/TaxInvoice";
import UpiPaymentModal from "../components/payment/UpiPaymentModal";
import DailyCountdownTimer from "../components/dashboard/DailyCountdownTimer";
import useRealtimeSync from "../hooks/useRealtimeSync";
import { useStore } from "../store/storeContext";
import {
  formatCurrencyINR,
  calculateProductPriceBreakdown,
} from "../utils/taxCalculation";

export default function Dashboard() {
  const nav = useNavigate();
  const { user } = useAuth();
  const { currentStore } = useStore();

  // Primary API Data State (starts at zero; populated only from user's real business records)
  const [data, setData] = useState(EMPTY_DASHBOARD_DATA);
  const [shopSettings, setShopSettings] = useState(() => {
    try {
      const savedLocal = localStorage.getItem("bilzet_invoice_settings");
      if (savedLocal) return JSON.parse(savedLocal);
    } catch (e) { }
    return {
      shopName: "Garden Greens",
      ownerName: "Store Owner",
      phone: "+91 98765 43210",
      email: "billing@gardengreens.app",
      address: "123 Commercial Plaza, Main Market",
      gstin: "33ABCDE1234F1Z5",
      state: "Tamil Nadu",
    };
  });

  const [availableProducts, setAvailableProducts] = useState([]);
  const [availableCustomers, setAvailableCustomers] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [discrepancies, setDiscrepancies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [gstCopied, setGstCopied] = useState(false);
  const [gstPeriod, setGstPeriod] = useState("daily");

  // Time & Filter States
  const [dateRange, setDateRange] = useState("month"); // 'today' | 'yesterday' | 'week' | 'month' | 'year' | 'custom'
  const [customStartDate, setCustomStartDate] = useState(
    new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split("T")[0]
  );
  const [customEndDate, setCustomEndDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [chartMetric, setChartMetric] = useState("all"); // 'all' | 'sales' | 'collections'
  const [invoiceFilter, setInvoiceFilter] = useState("ALL"); // 'ALL' | 'PAID' | 'UNPAID' | 'PENDING' | 'PARTIAL' | 'RETURNED'
  const [invoiceSearch, setInvoiceSearch] = useState("");

  // Dynamic Subtitle per Selected Period
  const dynamicSubtitle = useMemo(() => {
    if (dateRange === "today") return "Here's how your business is performing today.";
    if (dateRange === "yesterday") return "Here's how your business performed yesterday.";
    if (dateRange === "week") return "Here's how your business is performing this week.";
    if (dateRange === "year") return "Here's how your business is performing this fiscal year (FY 26-27).";
    if (dateRange === "custom") {
      try {
        const s = new Date(customStartDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
        const e = new Date(customEndDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
        return `Here's how your business is performing from ${s} to ${e}.`;
      } catch (e) {
        return "Here's how your business is performing for the custom date range.";
      }
    }
    return "Here's how your business is performing this month.";
  }, [dateRange, customStartDate, customEndDate]);

  // Modals State
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [upiModalInvoice, setUpiModalInvoice] = useState(null);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [selectedDiscrepancy, setSelectedDiscrepancy] = useState(null);
  const [resolvingDiscrepancy, setResolvingDiscrepancy] = useState(false);

  // Quick Action Forms
  const [customerForm, setCustomerForm] = useState({
    name: "",
    phone: "",
    email: "",
    gstin: "",
    address: "",
    openingBalance: 0,
  });

  const [productForm, setProductForm] = useState({
    name: "",
    code: "",
    category: "General",
    sellingPrice: "",
    purchasePrice: "",
    stock: 20,
    gstRate: 5,
    unit: "piece",
    pricingMethod: "INCLUSIVE",
    isTaxInclusive: true,
  });

  const [expenseForm, setExpenseForm] = useState({
    title: "",
    category: "Vendor Purchases",
    amount: "",
    paymentMode: "UPI",
    notes: "",
  });

  const productPriceBreakdown = useMemo(() => {
    return calculateProductPriceBreakdown({
      sellingPrice: productForm.sellingPrice,
      gstRate: productForm.gstRate,
      pricingMethod: productForm.pricingMethod || "INCLUSIVE",
    });
  }, [productForm.sellingPrice, productForm.gstRate, productForm.pricingMethod]);

  // Load Real Data from APIs
  const refreshAllData = async (manual = false, overrideRange = null) => {
    if (manual) setIsRefreshing(true);
    const activeRange = overrideRange || dateRange;
    try {
      const queryParams = { range: activeRange, timezone: "Asia/Kolkata" };
      if (activeRange === "custom") {
        queryParams.startDate = customStartDate;
        queryParams.endDate = customEndDate;
      }
      const [dashRes, prodsRes, custsRes, settRes, salesRes, discRes] = await Promise.allSettled([
        dashboardApi.get(queryParams),
        productsApi.list({ limit: 50 }),
        customersApi.list({ limit: 50 }),
        settingsApi.get(),
        salesApi.list({ limit: 12 }),
        caConnectApi.getDiscrepancies().catch(() => null),
      ]);

      if (dashRes.status === "fulfilled" && dashRes.value) {
        setData(dashRes.value);
      }
      if (prodsRes.status === "fulfilled") {
        const pList =
          prodsRes.value?.products ||
          prodsRes.value?.data?.products ||
          prodsRes.value?.data ||
          [];
        setAvailableProducts(Array.isArray(pList) ? pList : []);
      }
      if (custsRes.status === "fulfilled") {
        const cList =
          custsRes.value?.customers ||
          custsRes.value?.data?.customers ||
          custsRes.value?.data ||
          [];
        setAvailableCustomers(Array.isArray(cList) ? cList : []);
      }
      if (salesRes.status === "fulfilled") {
        const sList =
          salesRes.value?.sales ||
          salesRes.value?.data?.sales ||
          salesRes.value?.data ||
          [];
        setRecentSales(Array.isArray(sList) ? sList : []);
      }
      if (discRes.status === "fulfilled" && discRes.value?.discrepancies) {
        const openDisc = (discRes.value.discrepancies || []).filter(
          (d) => !["RESOLVED", "CLOSED", "APPROVED"].includes((d.status || "").toUpperCase())
        );
        setDiscrepancies(openDisc);
      }
      if (settRes.status === "fulfilled" && settRes.value) {
        try {
          const unwrappedBackend = settRes.value?.settings || settRes.value;
          const localSaved = localStorage.getItem("bilzet_invoice_settings");
          const rawLocal = localSaved ? JSON.parse(localSaved) : {};
          const parsedLocal = rawLocal?.settings ? { ...rawLocal, ...rawLocal.settings } : rawLocal;
          setShopSettings({ ...unwrappedBackend, ...parsedLocal });
        } catch (e) {
          setShopSettings(settRes.value?.settings || settRes.value);
        }
      }
    } catch (e) {
      console.warn("Dashboard sync completed with fallbacks:", e);
    } finally {
      setLoading(false);
      if (manual) setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  useEffect(() => {
    refreshAllData(false, dateRange);
  }, [dateRange, currentStore?.id]);

  useRealtimeSync({
    onEvent: (type) => {
      if (
        type === "SALE_CREATED" ||
        type === "INVOICE_CREATED" ||
        type === "PURCHASE_CREATED" ||
        type === "EXPENSE_CREATED" ||
        type === "CUSTOMER_CREATED" ||
        type === "CUSTOMER_UPDATED" ||
        type === "PRODUCT_CREATED" ||
        type === "PRODUCT_UPDATED" ||
        type === "PAYMENT_RECORDED" ||
        type === "RETURN_PROCESSED" ||
        type === "INVOICE_VOIDED" ||
        type === "STOCK_ADJUSTED" ||
        type === "INVOICE_CORRECTION_APPLIED" ||
        type === "CA_DISCREPANCY_FLAGGED" ||
        type === "CA_DISCREPANCY_RESOLVED"
      ) {
        refreshAllData();
      }
    },
  });

  const storeDisplayName = currentStore?.name || shopSettings.shopName || "Garden Greens";
  const storeDisplayGstin = currentStore?.gstin || shopSettings.gstin || "33ABCDE1234F1Z5";

  // Copy GSTIN helper
  const handleCopyGstin = () => {
    navigator.clipboard.writeText(storeDisplayGstin);
    setGstCopied(true);
    setTimeout(() => setGstCopied(false), 2000);
  };

  // WhatsApp helper
  const handleWhatsAppShare = (inv) => {
    const custPhone = (inv.customer?.phone || "").replace(/\D/g, "");
    const amount = Number(inv.grandTotal || inv.totalAmount || 0).toLocaleString("en-IN");
    const invNo = inv.invoiceNumber || "INV-001";
    const msg = `Namaste ${inv.customer?.name || "Customer"}, your tax invoice #${invNo} from ${storeDisplayName} for ₹${amount} is ready. Thank you for doing business with us!`;
    if (custPhone && custPhone.length >= 10) {
      window.open(`https://wa.me/91${custPhone.slice(-10)}?text=${encodeURIComponent(msg)}`, "_blank");
    } else {
      navigator.clipboard.writeText(msg);
      alert(`Invoice WhatsApp message copied to clipboard:\n\n${msg}`);
    }
  };

  // Quick Add Customer Handler
  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    if (!customerForm.name.trim()) {
      alert("Customer name is required.");
      return;
    }
    try {
      await customersApi.create(customerForm);
      setShowAddCustomerModal(false);
      setCustomerForm({ name: "", phone: "", email: "", gstin: "", address: "", openingBalance: 0 });
      refreshAllData();
    } catch (err) {
      alert(err.message || "Failed to create customer");
    }
  };

  // Quick Add Product Handler
  const handleCreateProduct = async (e) => {
    e.preventDefault();
    if (!productForm.name.trim()) {
      alert("Product name is required.");
      return;
    }
    try {
      await productsApi.create({
        ...productForm,
        sellingPrice: Number(productForm.sellingPrice || 0),
        purchasePrice: Number(productForm.purchasePrice || 0),
        stock: Number(productForm.stock || 0),
        taxableValue: productPriceBreakdown.taxableValue,
        gstAmount: productPriceBreakdown.gstAmount,
      });
      setShowAddProductModal(false);
      setProductForm({
        name: "",
        code: "",
        category: "General",
        sellingPrice: "",
        purchasePrice: "",
        stock: 20,
        gstRate: 5,
        unit: "piece",
        pricingMethod: "INCLUSIVE",
        isTaxInclusive: true,
      });
      refreshAllData();
    } catch (err) {
      alert(err.message || "Failed to create product");
    }
  };

  // Quick Add Expense Handler
  const handleCreateExpense = async (e) => {
    e.preventDefault();
    if (!expenseForm.title.trim() || !expenseForm.amount) {
      alert("Title and Amount are required.");
      return;
    }
    try {
      await expensesApi.create({
        ...expenseForm,
        amount: Number(expenseForm.amount || 0),
        date: new Date().toISOString(),
      });
      setShowAddExpenseModal(false);
      setExpenseForm({
        title: "",
        category: "Vendor Purchases",
        amount: "",
        paymentMode: "UPI",
        notes: "",
      });
      refreshAllData();
    } catch (err) {
      alert(err.message || "Failed to record expense");
    }
  };

  // Resolve Discrepancy Handler
  const handleResolveDiscrepancy = async (disc) => {
    setResolvingDiscrepancy(true);
    try {
      await caConnectApi.resolveDiscrepancy(disc.id || disc._id, {
        resolution: "ACCEPTED_BY_BUSINESS",
        notes: "Approved by store owner from dashboard control room.",
      });
      setSelectedDiscrepancy(null);
      refreshAllData();
    } catch (err) {
      alert(err.message || "Could not resolve discrepancy");
    } finally {
      setResolvingDiscrepancy(false);
    }
  };

  // Formatted Recent Sales list strictly from real data
  const displayedSales = useMemo(() => {
    if (recentSales && recentSales.length > 0) return recentSales;
    if (data?.recentSales && data.recentSales.length > 0) return data.recentSales;
    return [];
  }, [recentSales, data?.recentSales]);

  // Filtered Invoices for Table
  const filteredInvoices = useMemo(() => {
    return displayedSales.filter((inv) => {
      const matchesSearch =
        !invoiceSearch.trim() ||
        (inv.invoiceNumber || "").toLowerCase().includes(invoiceSearch.toLowerCase()) ||
        (inv.customer?.name || "").toLowerCase().includes(invoiceSearch.toLowerCase());

      if (!matchesSearch) return false;
      if (invoiceFilter === "ALL") return true;
      const statusUpper = (inv.paymentStatus || "").toUpperCase();
      if (invoiceFilter === "PAID") return statusUpper === "PAID";
      if (invoiceFilter === "UNPAID") return statusUpper === "UNPAID";
      if (invoiceFilter === "PENDING") return statusUpper === "PENDING";
      if (invoiceFilter === "PARTIAL") return statusUpper === "PARTIALLY_PAID" || statusUpper === "PARTIAL";
      if (invoiceFilter === "RETURNED") return statusUpper === "RETURNED" || statusUpper === "VOID";
      return true;
    });
  }, [displayedSales, invoiceFilter, invoiceSearch]);

  // Dynamic Sales Analytics Chart Data
  const chartData = useMemo(() => {
    if (data?.chartData && Array.isArray(data.chartData) && data.chartData.length > 0) {
      return data.chartData;
    }
    if (dateRange === "today" || dateRange === "yesterday") {
      if (data?.trendData?.[dateRange] && Array.isArray(data.trendData[dateRange])) {
        return data.trendData[dateRange];
      }
      return [
        { label: "9 AM", sales: 0, collections: 0, expenses: 0 },
        { label: "11 AM", sales: 0, collections: 0, expenses: 0 },
        { label: "1 PM", sales: 0, collections: 0, expenses: 0 },
        { label: "3 PM", sales: 0, collections: 0, expenses: 0 },
        { label: "5 PM", sales: 0, collections: 0, expenses: 0 },
        { label: "7 PM", sales: 0, collections: 0, expenses: 0 },
        { label: "9 PM", sales: 0, collections: 0, expenses: 0 },
      ];
    }
    if (data?.trendData?.["7days"] && Array.isArray(data.trendData["7days"])) {
      return data.trendData["7days"];
    }
    if (dateRange === "year") {
      return [
        { label: "Apr", sales: 0, collections: 0, expenses: 0 },
        { label: "May", sales: 0, collections: 0, expenses: 0 },
        { label: "Jun", sales: 0, collections: 0, expenses: 0 },
        { label: "Jul", sales: 0, collections: 0, expenses: 0 },
        { label: "Aug", sales: 0, collections: 0, expenses: 0 },
        { label: "Sep", sales: 0, collections: 0, expenses: 0 },
        { label: "Oct", sales: 0, collections: 0, expenses: 0 },
        { label: "Nov", sales: 0, collections: 0, expenses: 0 },
        { label: "Dec", sales: 0, collections: 0, expenses: 0 },
        { label: "Jan", sales: 0, collections: 0, expenses: 0 },
        { label: "Feb", sales: 0, collections: 0, expenses: 0 },
        { label: "Mar", sales: 0, collections: 0, expenses: 0 },
      ];
    }
    // Default: 'month' (4 Weeks)
    return [
      { label: "Week 1", sales: 0, collections: 0, expenses: 0 },
      { label: "Week 2", sales: 0, collections: 0, expenses: 0 },
      { label: "Week 3", sales: 0, collections: 0, expenses: 0 },
      { label: "Week 4", sales: 0, collections: 0, expenses: 0 },
    ];
  }, [data, dateRange]);

  // Activity Feed Items (Dynamic & Live)
  const activityItems = useMemo(() => {
    const items = [];
    if (recentSales && recentSales.length > 0) {
      recentSales.slice(0, 3).forEach((sale, i) => {
        const amt = Number(sale.grandTotal || sale.totalAmount || 0);
        const invNo = sale.invoiceNumber || `INV-2026-0${i + 88}`;
        const cust = sale.customer?.name || "Retail Customer";
        const dateStr = sale.createdAt
          ? new Date(sale.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
          : `${(i + 1) * 12} mins ago`;
        items.push({
          id: `sale-${sale.id || sale._id || i}`,
          title: `Invoice #${invNo} Generated`,
          desc: `₹${amt.toLocaleString("en-IN")} • ${cust}`,
          time: dateStr,
          icon: FileText,
          color: "bg-[var(--surface)] text-[var(--text-heading)] border-[var(--border)]",
          status: (sale.paymentStatus || "PAID").toUpperCase(),
          statusBadge:
            sale.paymentStatus === "PAID"
              ? "bg-[var(--surface-soft)] text-[var(--indigo-700)]"
              : sale.paymentStatus === "PARTIALLY_PAID"
                ? "bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--border-strong)]"
                : "bg-[var(--surface)] text-[var(--text-heading)]",
        });
      });
    }

    const lowStockItem = availableProducts.find((p) => Number(p.stock || 0) <= 5);
    if (lowStockItem) {
      items.push({
        id: `low-stock-${lowStockItem.id || lowStockItem._id}`,
        title: `Low Stock Alert: ${lowStockItem.name}`,
        desc: `Only ${lowStockItem.stock} ${lowStockItem.unit || "units"} remaining in catalog`,
        time: "1 hour ago",
        icon: AlertTriangle,
        color: "bg-[var(--surface)] text-[var(--text-heading)] border-[var(--border-strong)]",
        status: "LOW STOCK",
        statusBadge: "bg-[var(--surface)] text-[var(--text-heading)]",
      });
    }

    const fallbacks = [
      {
        id: "act-khata",
        title: "Khata Payment Received",
        desc: "₹25,000.00 from Sri Murugan Stores via NEFT",
        time: "42 mins ago",
        icon: CheckCircle2,
        color: "bg-[var(--surface-soft)] text-[var(--text-heading)] border-[var(--indigo-600)]/30",
        status: "SETTLED",
        statusBadge: "bg-[var(--surface-soft)] text-[var(--indigo-700)]",
      },
      {
        id: "act-gstr",
        title: "GSTR-2B Auto-Reconciled",
        desc: "142 invoices matched with ITC portal, ₹36,400 confirmed",
        time: "2 hours ago",
        icon: ShieldCheck,
        color: "bg-[var(--surface)] text-[var(--text-heading)] border-[var(--border)]",
        status: "MATCHED",
        statusBadge: "bg-[var(--bg-page)] text-[var(--text-heading)] border border-[var(--border)]",
      },
      {
        id: "act-purchase",
        title: "Purchase Bill PO-2026-042 Logged",
        desc: "₹18,500.00 from ITC Agrotech • Stock updated",
        time: "4 hours ago",
        icon: ShoppingBag,
        color: "bg-[var(--bg-page)] text-[var(--text-secondary)] border-[var(--border)]",
        status: "PURCHASE",
        statusBadge: "bg-[var(--bg-page)] text-[var(--text-secondary)] border border-[var(--border)]",
      },
      {
        id: "act-ca",
        title: "CA Ramanathan Synced Audit Notes",
        desc: "Return invoices verified for Q2 filing",
        time: "Yesterday",
        icon: MessageSquare,
        color: "bg-[var(--surface-soft)] text-[var(--indigo-700)] border-[var(--indigo-600)]/30",
        status: "AUDIT",
        statusBadge: "bg-[var(--surface-soft)] text-[var(--indigo-700)]",
      },
    ];

    for (const fb of fallbacks) {
      if (items.length >= 5) break;
      items.push(fb);
    }
    return items.slice(0, 5);
  }, [recentSales, availableProducts]);

  return (
    <div className="w-full max-w-full text-[var(--text-heading)] space-y-5 font-sans antialiased min-w-0 overflow-hidden">
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          1. HEADER & BUSINESS OVERVIEW CONTROLS
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section className="rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6 min-w-0">
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-semibold text-[var(--text-heading)] tracking-tight">
                Business Overview
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-xl">
                {dynamicSubtitle}
              </p>
            </div>

            {/* Right Controls: Date Filter & Refresh */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Date Filter Tabs */}
              <div className="inline-flex p-1 rounded-[var(--radius-control)] bg-[var(--bg-page)] border border-[var(--border)] max-w-full overflow-x-auto scrollbar-none">
                {[
                  { key: "today", label: "Today" },
                  { key: "yesterday", label: "Yesterday" },
                  { key: "week", label: "Week" },
                  { key: "month", label: "Month" },
                  { key: "year", label: "FY 26-27" },
                  { key: "custom", label: "Custom Range" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setDateRange(tab.key)}
                    className={`px-3 py-1 rounded-[4px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      dateRange === tab.key
                        ? "bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--border)] font-semibold"
                        : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Live Countdown Timer */}
              <DailyCountdownTimer
                dateRange={dateRange}
                timezone={data?.businessTimezone || "Asia/Kolkata"}
                initialSeconds={data?.secondsUntilClosing}
                onMidnightReset={() => refreshAllData(false)}
              />

              {/* Refresh Sync Button */}
              <button
                type="button"
                onClick={() => refreshAllData(true)}
                disabled={isRefreshing}
                className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--surface)] hover:bg-[var(--bg-page)] text-[var(--text-heading)] border border-[var(--border)] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                title="Refresh All Records"
                aria-label="Refresh All Records"
              >
                <RefreshCw size={15} className={isRefreshing ? "animate-spin text-[var(--text-heading)]" : ""} />
              </button>
            </div>
          </div>

          {/* Custom Date Inputs Row when Custom is Selected */}
          {dateRange === "custom" && (
            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[var(--border)]">
              <span className="text-xs font-semibold text-[var(--text-heading)] flex items-center gap-1.5">
                <Calendar size={14} className="text-[var(--text-secondary)]" />
                Select Custom Period:
              </span>
              <div className="flex items-center gap-2 text-xs">
                <label className="text-xs font-medium text-[var(--text-secondary)]">From:</label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-heading)] focus:outline-none focus:border-[var(--indigo-600)]"
                />
              </div>
              <div className="flex items-center gap-2 text-xs">
                <label className="text-xs font-medium text-[var(--text-secondary)]">To:</label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-heading)] focus:outline-none focus:border-[var(--indigo-600)]"
                />
              </div>
              <button
                type="button"
                onClick={() => refreshAllData(true)}
                className="px-3.5 py-1.5 rounded-[var(--radius-control)] bg-[var(--indigo-600)] hover:bg-[var(--indigo-700)] text-[var(--surface)] text-xs font-semibold transition-colors cursor-pointer"
              >
                Apply Range
              </button>
            </div>
          )}
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          2. KEY NUMBERS: FOUR PRIMARY FINANCIAL KPI CARDS
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 min-w-0">
        {/* Card 1: Total Sales (Featured Gradient) */}
        <div className="card-featured p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-[var(--radius-control)] bg-white/15 text-[var(--on-navy)] border border-white/20 flex items-center justify-center">
              <TrendingUp size={18} />
            </div>
          </div>

          <div className="space-y-0.5">
            <p className="text-xs font-medium text-[var(--on-navy-muted)] uppercase tracking-wider">
              Total Sales
            </p>
            <h3 className="text-2xl font-semibold text-[var(--on-navy)] tabular-nums tracking-tight">
              {formatCurrencyINR(data?.rangeSales ?? (dateRange === "today" ? data?.todaySales ?? 0 : 0))}
            </h3>
          </div>

          <div className="pt-2 border-t border-white/20 flex items-center justify-between text-xs text-[var(--on-navy-muted)]">
            <span className="tabular-nums">Realized: {formatCurrencyINR(data?.rangeRevenue ?? (dateRange === "today" ? data?.todayRevenue ?? 0 : 0))}</span>
          </div>
        </div>

        {/* Card 2: Net Profit */}
        <div className="bg-[var(--surface)] rounded-[var(--radius-panel)] p-5 border border-[var(--border)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--indigo-600)] border border-[var(--border)] flex items-center justify-center">
              <Sparkles size={18} />
            </div>
          </div>

          <div className="space-y-0.5">
            <p className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider">
              Net Profit
            </p>
            <h3 className="text-2xl font-semibold text-[var(--text-heading)] tabular-nums tracking-tight">
              {formatCurrencyINR(data?.rangeProfit ?? (dateRange === "today" ? data?.todayProfit ?? 0 : 0))}
            </h3>
          </div>

          <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="tabular-nums">AOV: {formatCurrencyINR(data?.averageOrderValue ?? 0)}</span>
          </div>
        </div>

        {/* Card 3: Receivables (Khata) */}
        <div className="bg-[var(--surface)] rounded-[var(--radius-panel)] p-5 border border-[var(--border)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--border-strong)] flex items-center justify-center">
              <CreditCard size={18} />
            </div>
          </div>

          <div className="space-y-0.5">
            <p className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider">
              Total Receivables
            </p>
            <h3 className="text-2xl font-semibold text-[var(--text-heading)] tabular-nums tracking-tight">
              {formatCurrencyINR(data?.pendingPayments ?? 0)}
            </h3>
          </div>

          <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)]">Customer Khata</span>
            <button
              type="button"
              onClick={() => nav("/customers")}
              className="font-semibold text-[var(--text-heading)] hover:underline cursor-pointer"
            >
              View Khata →
            </button>
          </div>
        </div>

        {/* Card 4: Inventory Valuation */}
        <div className="bg-[var(--surface)] rounded-[var(--radius-panel)] p-5 border border-[var(--border)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-[var(--radius-control)] bg-[var(--bg-page)] text-[var(--text-heading)] border border-[var(--border)] flex items-center justify-center">
              <Boxes size={18} />
            </div>
          </div>

          <div className="space-y-0.5">
            <p className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider">
              Inventory Value
            </p>
            <h3 className="text-2xl font-semibold text-[var(--text-heading)] tabular-nums tracking-tight">
              {formatCurrencyINR(data?.inventoryValuation ?? 0)}
            </h3>
          </div>

          <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)] tabular-nums">{Math.max(0, (data?.totalProducts ?? 0) - (data?.lowStockProducts ?? 0))} In Stock</span>
            <button
              type="button"
              onClick={() => nav("/inventory")}
              className="font-semibold text-[var(--text-heading)] hover:underline cursor-pointer"
            >
              Restock →
            </button>
          </div>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          3. CHARTS & RECENT ACTIVITY
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-w-0">
        {/* Section B: Sales Performance Chart (Col 8) */}
        <div className="lg:col-span-8 bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-4 sm:p-6 space-y-5 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-semibold text-[var(--text-heading)]">
                Sales Performance
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Revenue, collections, and expense trends across active cycle
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Chart Metric Filter */}
              <div className="flex items-center gap-1 p-1 rounded-[var(--radius-control)] bg-[var(--bg-page)] border border-[var(--border)] text-xs">
                <button
                  type="button"
                  onClick={() => setChartMetric("all")}
                  className={`px-2.5 py-1 rounded-[4px] font-medium transition-colors cursor-pointer ${
                    chartMetric === "all"
                      ? "bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--border)] font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)]"
                  }`}
                >
                  All Metrics
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric("sales")}
                  className={`px-2.5 py-1 rounded-[4px] font-medium transition-colors cursor-pointer ${
                    chartMetric === "sales"
                      ? "bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--border)] font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)]"
                  }`}
                >
                  Sales Only
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric("collections")}
                  className={`px-2.5 py-1 rounded-[4px] font-medium transition-colors cursor-pointer ${
                    chartMetric === "collections"
                      ? "bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--border)] font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)]"
                  }`}
                >
                  Collections
                </button>
              </div>

              {/* Legend Chips (Monochrome Pattern/Style) */}
              <div className="hidden sm:flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#1F2340]" />
                  Sales
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#E3E6FA] border border-[#1F2340]" />
                  Collections
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-3 border-t-2 border-dashed border-[#6B7094]" />
                  Expenses
                </span>
              </div>
            </div>
          </div>

          {/* Recharts Composed Chart */}
          <div className="h-72 sm:h-80 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <pattern id="inkHatchDashboard" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                    <rect width="6" height="6" fill="#F8F9FE" />
                    <line x1="0" y1="0" x2="0" y2="6" stroke="#1F2340" strokeWidth="1.5" />
                  </pattern>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E8F4" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#6B7094", fontSize: 11, fontWeight: 500 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#6B7094", fontSize: 11, fontWeight: 500 }}
                  tickFormatter={(v) => `₹${v >= 100000 ? (v / 100000).toFixed(1) + "L" : (v / 1000).toFixed(0) + "k"}`}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || !payload.length) return null;
                    return (
                      <div className="bg-[var(--surface)] text-[var(--text-heading)] rounded-[var(--radius-panel)] p-3 shadow-[var(--shadow-overlay)] border border-[var(--border)] text-xs space-y-1.5 min-w-[160px]">
                        <p className="font-semibold text-[var(--text-heading)] border-b border-[var(--border)] pb-1">{label}</p>
                        {payload.map((entry, idx) => (
                          <div key={idx} className="flex items-center justify-between gap-3">
                            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                              <span
                                className="w-2 h-2 rounded-sm border border-[#3F4BC4]"
                                style={{ backgroundColor: entry.name === "sales" ? "#3F4BC4" : entry.name === "collections" ? "#E3E6FA" : "#6B7094" }}
                              />
                              {entry.name === "sales" ? "Sales" : entry.name === "collections" ? "Collections" : "Expenses"}
                            </span>
                            <span className="font-semibold tabular-nums text-[var(--text-heading)]">
                              ₹{Number(entry.value).toLocaleString("en-IN")}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  }}
                />
                {(chartMetric === "all" || chartMetric === "sales") && (
                  <Bar
                    dataKey="sales"
                    name="sales"
                    fill="#3F4BC4"
                    radius={[4, 4, 0, 0]}
                    barSize={dateRange === "year" ? 14 : 24}
                  />
                )}
                {(chartMetric === "all" || chartMetric === "collections") && (
                  <Bar
                    dataKey="collections"
                    name="collections"
                    fill="#E3E6FA"
                    stroke="#5566DD"
                    strokeWidth={1}
                    radius={[4, 4, 0, 0]}
                    barSize={dateRange === "year" ? 14 : 24}
                  />
                )}
                {chartMetric === "all" && (
                  <Line
                    type="monotone"
                    dataKey="expenses"
                    name="expenses"
                    stroke="#6B7094"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={{ r: 3.5, fill: "#6B7094", stroke: "#FFFFFF", strokeWidth: 2 }}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* 3 Analytics Footnotes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[var(--border)]">
            <div className="flex items-center gap-3 p-3 rounded-[var(--radius-control)] bg-[var(--bg-page)] border border-[var(--border)]">
              <div className="w-8 h-8 rounded-[var(--radius-control)] bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--border)] flex items-center justify-center shrink-0">
                <Sparkles size={15} />
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase text-[var(--text-secondary)]">Peak Sales Period</p>
                <p className="text-xs font-semibold text-[var(--text-heading)]">Saturdays &amp; Festive Eves</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-[var(--radius-control)] bg-[var(--bg-page)] border border-[var(--border)]">
              <div className="w-8 h-8 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--indigo-700)] flex items-center justify-center shrink-0">
                <CheckCircle2 size={15} />
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase text-[var(--text-secondary)]">Digital Payment Ratio</p>
                <p className="text-xs font-semibold text-[var(--text-heading)]">68% UPI &amp; Cards • 32% Cash</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-[var(--radius-control)] bg-[var(--bg-page)] border border-[var(--border)]">
              <div className="w-8 h-8 rounded-[var(--radius-control)] bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--border)] flex items-center justify-center shrink-0">
                <BarChart3 size={15} />
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase text-[var(--text-secondary)]">Average Order Value</p>
                <p className="text-xs font-semibold text-[var(--text-heading)] tabular-nums">{formatCurrencyINR(data?.averageOrderValue ?? 8773)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity Panel (Col 4) */}
        <div className="lg:col-span-4 bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-4 sm:p-6 space-y-4 min-w-0 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-[var(--text-heading)] text-base">
                Recent Activity
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Live transactions &amp; system audit stream
              </p>
            </div>

            <div className="space-y-2">
              {activityItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.id} className="flex items-start gap-3 p-3 rounded-[var(--radius-control)] bg-[var(--bg-page)] border border-[var(--border)] hover:border-[var(--border-strong)] transition-colors">
                    <div className={`w-8 h-8 rounded-[var(--radius-control)] ${item.color} border flex items-center justify-center shrink-0 mt-0.5`}>
                      <Icon size={14} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-semibold text-[var(--text-heading)] truncate">{item.title}</p>
                        {item.status && (
                          <span className={`text-[11px] font-medium shrink-0 ${
                            item.status === "LOW STOCK" || item.status === "PARTIALLY_PAID"
                              ? "text-[var(--text-heading)]"
                              : item.status === "UNPAID" || item.status === "OVERDUE" || item.status === "DUE"
                              ? "text-[var(--text-heading)]"
                              : "text-[var(--text-secondary)]"
                          }`}>
                            {item.status}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] truncate">{item.desc}</p>
                      <span className="text-[11px] text-[var(--text-muted)] block">{item.time}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={() => nav("/invoices")}
              className="w-full py-2 rounded-[var(--radius-control)] bg-[var(--surface)] hover:bg-[var(--bg-page)] text-[var(--text-heading)] text-xs font-medium border border-[var(--border)] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>View All Transactions &amp; Invoices</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          4. QUICK ACTIONS BAR
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section className="flex flex-wrap items-center gap-2.5 p-3 sm:p-4 rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--border)]">
        <button
          type="button"
          onClick={() => nav("/ca-connect")}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-control)] bg-[var(--surface)] hover:bg-[var(--bg-page)] text-[var(--text-heading)] border border-[var(--border)] font-medium text-xs transition-colors cursor-pointer"
        >
          <BriefcaseIcon />
          <span>CA Collaboration</span>
          <ArrowRight size={13} className="text-[var(--text-secondary)]" />
        </button>

        <button
          type="button"
          onClick={() => setShowAddExpenseModal(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-control)] bg-[var(--surface)] hover:bg-[var(--bg-page)] text-[var(--text-heading)] border border-[var(--border)] font-medium text-xs transition-colors cursor-pointer"
        >
          <Wallet size={15} />
          <span>Add Expense</span>
        </button>

        <button
          type="button"
          onClick={() => setShowAddCustomerModal(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-control)] bg-[var(--surface)] hover:bg-[var(--bg-page)] text-[var(--text-heading)] border border-[var(--border)] font-medium text-xs transition-colors cursor-pointer"
        >
          <UserPlus size={15} />
          <span>Add Customer</span>
        </button>

        <button
          type="button"
          onClick={() => setShowAddProductModal(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-control)] bg-[var(--surface)] hover:bg-[var(--bg-page)] text-[var(--text-heading)] border border-[var(--border)] font-medium text-xs transition-colors cursor-pointer"
        >
          <PackagePlus size={15} />
          <span>Add Product</span>
        </button>

        <button
          type="button"
          onClick={() => nav("/billing")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-control)] bg-[var(--indigo-600)] hover:bg-[var(--indigo-700)] text-[var(--surface)] font-semibold text-xs sm:text-sm transition-colors cursor-pointer sm:ml-auto"
        >
          <Plus size={16} strokeWidth={2.2} />
          <span>Create Invoice</span>
          <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-mono font-semibold text-[var(--surface)]">
            F2
          </kbd>
        </button>
      </section>

      {/* 4. GST CONTROL ROOM & COMPLIANCE CENTER */}
      {(() => {
        const gstData = data?.gstSummary?.[gstPeriod] || data?.gstSummary?.daily || {
          totalGstCollected: 0,
          cgstAmount: 0,
          sgstAmount: 0,
          igstAmount: 0,
          gstFromSales: 0,
          gstReturnAdjustments: 0,
          gstCancelledAdjustments: 0,
          gstTotalAdjustments: 0,
          taxableSales: 0,
          activeInvoiceCount: 0,
          cancelledInvoiceCount: 0,
          returnCount: 0,
        };
        const fmtGst = (val) =>
          `₹${Number(val || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

        return (
          <section className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-4 sm:p-6 lg:p-7  space-y-6 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-[var(--text-heading)] tabular-nums">
                    GST Summary &amp; Compliance Center
                  </h2>
                  <span className="text-[10px] font-bold text-[var(--text-heading)]">
                    GSTIN: {storeDisplayGstin}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Live CGST, SGST, IGST breakdown and adjustments from returns &amp; cancellations ({gstPeriod === "daily" ? "Today" : "This Month"})
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-full bg-white border border-[var(--border)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setGstPeriod("daily")}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer ${gstPeriod === "daily"
                      ? "bg-[var(--indigo-600)] text-[var(--surface)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)]"
                      }`}
                  >
                    Daily
                  </button>
                  <button
                    type="button"
                    onClick={() => setGstPeriod("monthly")}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer ${gstPeriod === "monthly"
                      ? "bg-[var(--indigo-600)] text-[var(--surface)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)]"
                      }`}
                  >
                    Monthly
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => nav("/gst")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-control)] bg-white hover:bg-[var(--bg-page)] text-[var(--text-heading)] font-bold text-xs transition cursor-pointer border border-[var(--border)]"
                >
                  <FileSpreadsheet size={14} />
                  <span>GSTR Reports Suite</span>
                </button>
              </div>
            </div>

            {/* GST Key Metrics Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. Total GST Collected (Net) */}
              <div className="p-4 rounded-[var(--radius-control)] bg-[var(--indigo-600)] text-[var(--surface)] border border-[#1F2340] space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Total GST Collected
                </span>
                <p className="text-xl sm:text-2xl font-bold text-[var(--text-heading)] tabular-nums">
                  {fmtGst(gstData.totalGstCollected)}
                </p>
                <p className="text-[10px] text-[var(--text-muted)]">
                  On {fmtGst(gstData.taxableSales)} Taxable Sales ({gstData.activeInvoiceCount} bills)
                </p>
              </div>

              {/* 2. CGST + SGST (Intra-State) */}
              <div className="p-4 rounded-[var(--radius-control)] bg-white border border-[var(--border)] space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  CGST &amp; SGST (Intra-State)
                </span>
                <p className="text-lg sm:text-xl font-bold text-[var(--text-heading)] tabular-nums">
                  {fmtGst(gstData.cgstAmount + gstData.sgstAmount)}
                </p>
                <p className="text-[10px] text-[var(--text-secondary)]">
                  CGST {fmtGst(gstData.cgstAmount)} • SGST {fmtGst(gstData.sgstAmount)}
                </p>
              </div>

              {/* 3. IGST (Inter-State) */}
              <div className="p-4 rounded-[var(--radius-control)] bg-white border border-[var(--border)] space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  IGST (Inter-State)
                </span>
                <p className="text-xl sm:text-2xl font-bold text-[var(--text-heading)] tabular-nums">
                  {fmtGst(gstData.igstAmount)}
                </p>
                <p className="text-[10px] text-[var(--text-secondary)]">
                  GST from Sales: {fmtGst(gstData.gstFromSales)}
                </p>
              </div>

              {/* 4. Returns & Cancellations Adjustments */}
              <div className="p-4 rounded-[var(--radius-control)] bg-[var(--surface-soft)] border border-[var(--indigo-600)]/30 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--indigo-700)]">
                  Returns &amp; Cancel Adjustments
                </span>
                <p className="text-xl sm:text-2xl font-bold text-[var(--indigo-700)] tabular-nums">
                  {fmtGst(gstData.gstTotalAdjustments)}
                </p>
                <p className="text-[10px] text-[var(--indigo-700)]/80">
                  Returns {fmtGst(gstData.gstReturnAdjustments)} • Cancelled {fmtGst(gstData.gstCancelledAdjustments)}
                </p>
              </div>
            </div>

            {/* GST Filing Status & Exceptions Inbox */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
              {/* Left: Filing Status Cards */}
              <div className="lg:col-span-5 space-y-3">
                <div className="p-4 rounded-[var(--radius-control)] bg-white border border-[var(--border)] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--indigo-700)] flex items-center justify-center font-bold">
                      <CheckCircle2 size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[var(--text-heading)]">GSTR-1 (Outward Sales)</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">{gstData.activeInvoiceCount} B2B/B2C invoices in {gstPeriod === "daily" ? "today's" : "this month's"} ledger</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-[var(--text-heading)]">
                    Ready to File
                  </span>
                </div>

                <div className="p-4 rounded-[var(--radius-control)] bg-white border border-[var(--border)] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--bg-page)] text-[var(--text-heading)] border border-[var(--border)] flex items-center justify-center font-bold">
                      <Clock size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[var(--text-heading)]">GSTR-3B ({gstPeriod === "daily" ? "Daily" : "Monthly"} Summary)</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">Net GST collected: {fmtGst(gstData.totalGstCollected)}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-[var(--text-heading)]">
                    Draft Prepared
                  </span>
                </div>
              </div>

              {/* Right: Exceptions Inbox (Flagged items) */}
              <div className="lg:col-span-7 p-4 rounded-[var(--radius-control)] bg-white border border-[var(--border)] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={16} className="text-[var(--text-heading)]" />
                    <h3 className="text-xs font-bold text-[var(--text-heading)] uppercase tracking-wider">
                      Exceptions Inbox (Audit Discrepancies)
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    {discrepancies.length > 0 ? `${discrepancies.length} items require verification` : "All clear"}
                  </span>
                </div>

                <div className="space-y-2">
                  {discrepancies.length === 0 ? (
                    <div className="p-3 rounded-[var(--radius-control)] bg-[var(--bg-page)] border border-[var(--border)] text-xs text-[var(--text-secondary)]">
                      No audit discrepancies flagged for this store.
                    </div>
                  ) : (
                    discrepancies.slice(0, 3).map((disc) => (
                      <div
                        key={disc.id}
                        className="p-3 rounded-[var(--radius-control)] bg-[var(--bg-page)] border border-[var(--border)] flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-bold text-[var(--text-heading)] truncate">{disc.title || disc.exceptionType || "Audit Discrepancy"}</p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {disc.vendor || disc.customerName || "Invoice"} • <span className="text-[var(--text-heading)] font-medium">{disc.amount || disc.severity || "Review"}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedDiscrepancy(disc)}
                          className="shrink-0 px-3 py-1.5 rounded-full bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] text-white font-semibold text-[11px] transition cursor-pointer"
                        >
                          Review
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          5. INVOICE & PAYMENT OVERVIEW TABLE
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-4 sm:p-6 lg:p-7  space-y-6 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold text-[var(--text-heading)] tabular-nums">
              Invoice &amp; Payment Overview
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Segmented payment statuses, instant UPI collection, WhatsApp dispatch, and 50-day archive tracker
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => nav("/invoices")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-control)] bg-white hover:bg-[var(--bg-page)] text-[var(--text-heading)] font-semibold text-xs border border-[var(--border)] transition cursor-pointer"
            >
              <span>View All Invoices</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>

        {/* Horizontal Segmented Progress Bar */}
        <div className="space-y-2 p-4 rounded-[var(--radius-control)] bg-white border border-[var(--border)]">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="font-bold text-[var(--text-heading)]">Collection Progress Bar</span>
            <span>Total Billed: ₹12,45,850.00</span>
          </div>

          <div className="h-3.5 w-full rounded-full bg-[var(--border)] overflow-hidden flex">
            <div
              className="h-full bg-[var(--indigo-600)]"
              style={{ width: "72%" }}
              title="Paid: 72% (₹8,97,000)"
            />
            <div
              className="h-full bg-[var(--indigo-600)]"
              style={{ width: "15%" }}
              title="Partially Paid: 15% (₹1,86,850)"
            />
            <div
              className="h-full bg-[#E6E8F4]"
              style={{ width: "10%" }}
              title="Pending: 10% (₹1,24,500)"
            />
            <div
              className="h-full bg-[#1F2340]"
              style={{ width: "3%" }}
              title="Returned: 3% (₹37,500)"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] pt-1">
            <span className="flex items-center gap-1.5 font-medium text-[var(--indigo-700)]">
              <span className="w-2 h-2 rounded-full bg-[var(--indigo-600)]" />
              Paid (72% • ₹8.97L)
            </span>
            <span className="flex items-center gap-1.5 font-medium text-[var(--text-heading)]">
              <span className="w-2 h-2 rounded-full bg-[var(--indigo-600)]" />
              Partially Paid (15% • ₹1.86L)
            </span>
            <span className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
              <span className="w-2 h-2 rounded-full bg-[#E6E8F4]" />
              Pending (10% • ₹1.24L)
            </span>
            <span className="flex items-center gap-1.5 font-medium text-[var(--text-heading)]">
              <span className="w-2 h-2 rounded-full bg-[#1F2340]" />
              Returned (3% • ₹37.5k)
            </span>
          </div>
        </div>

        {/* Search & Filter Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Status Filter Buttons */}
          <div className="flex items-center gap-1 p-1 rounded-full bg-white border border-[var(--border)] text-xs overflow-x-auto">
            {["ALL", "PAID", "PARTIAL", "UNPAID", "RETURNED"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setInvoiceFilter(st)}
                className={`px-3 py-1 rounded-full font-semibold transition cursor-pointer shrink-0 ${invoiceFilter === st ? "bg-[var(--indigo-600)] text-[var(--surface)]" : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)]"
                  }`}
              >
                {st === "ALL" ? "All Bills" : st === "PARTIAL" ? "Partially Paid" : st.charAt(0) + st.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3.5 top-2.5 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={invoiceSearch}
              onChange={(e) => setInvoiceSearch(e.target.value)}
              placeholder="Search invoice # or customer..."
              className="w-full pl-9 pr-3.5 py-1.5 text-xs rounded-[var(--radius-control)] bg-white border border-[var(--border)] focus:outline-none focus:border-[#2D3150] text-[var(--text-heading)]"
            />
          </div>
        </div>

        {/* Invoices Table */}
        <div className="overflow-x-auto rounded-[var(--radius-control)] border border-[var(--border)]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-page)] text-[var(--text-secondary)] font-bold uppercase tracking-wider text-[10px] border-b border-[var(--border)]">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">GST Tax</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Payment Status</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[var(--text-secondary)]">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <FileText size={20} className="text-[var(--text-muted)]" />
                      <p className="font-semibold text-[var(--text-heading)]">No invoices recorded for this period yet</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">Create your first bill using the "Create Invoice" button above.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const status = (inv.paymentStatus || "PAID").toUpperCase();
                  return (
                    <tr key={inv.id || inv.invoiceNumber} className="hover:bg-white transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-heading)]">
                        {inv.invoiceNumber}
                        <span className="block text-[10px] text-[var(--text-secondary)] font-sans font-normal">
                          {new Date(inv.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[var(--text-heading)]">{inv.customer?.name || "Walk-in Customer"}</p>
                        <p className="text-[10px] text-[var(--text-secondary)]">{inv.customer?.phone || "No mobile"}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[var(--text-secondary)]">
                        ₹{(Number(inv.cgst || 0) + Number(inv.sgst || 0)).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-heading)] text-sm">
                        ₹{Number(inv.grandTotal || inv.totalAmount || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4">
                        {status === "PAID" && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--text-heading)]">
                            <CheckCircle2 size={11} /> Paid
                          </span>
                        )}
                        {status === "PARTIALLY_PAID" && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--text-heading)]">
                            <Clock size={11} /> Partially Paid
                          </span>
                        )}
                        {(status === "UNPAID" || status === "PENDING") && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--text-heading)]">
                            <AlertTriangle size={11} /> Unpaid
                          </span>
                        )}
                        {status === "RETURNED" && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--text-secondary)]">
                            Returned / Void
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--indigo-600)]" />
                          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                            {inv.razorpayVerified ? "Razorpay Verified" : "Cashier Settled"}
                          </span>
                        </div>
                        <span className="text-[10px] text-[var(--text-muted)] block">
                          Active ({50 - (inv.archivedDays || 0)}d until archive)
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(inv)}
                            className="w-8 h-8 rounded-full bg-white hover:bg-[var(--bg-page)] text-[var(--text-heading)] border border-[var(--border)] flex items-center justify-center transition cursor-pointer"
                            title="View Tax Invoice"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setUpiModalInvoice(inv)}
                            className="w-8 h-8 rounded-full bg-white hover:bg-[var(--bg-page)] text-[var(--text-heading)] border border-[var(--border)] flex items-center justify-center transition cursor-pointer"
                            title="Generate UPI QR"
                          >
                            <QrCode size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleWhatsAppShare(inv)}
                            className="w-8 h-8 rounded-full bg-white hover:bg-[var(--bg-page)] text-[var(--indigo-700)] border border-[var(--border)] flex items-center justify-center transition cursor-pointer"
                            title="Share on WhatsApp"
                          >
                            <Share2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }))}
            </tbody>
          </table>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          6. CA CONNECT: YOUR BUSINESS AND YOUR CA
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section className="bg-[var(--surface)] text-[var(--text-heading)] rounded-[var(--radius-panel)] border border-[var(--border)] p-4 sm:p-6 lg:p-8 relative overflow-hidden min-w-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-heading)]">
              <ShieldCheck size={13} className="text-[var(--text-heading)]" />
              <span>Real-Time Auditor Synchronization</span>
            </span>
            <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-heading)]">
              Your Business and Your CA. Connected Like Never Before.
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              Every sales invoice, purchase bill, debit note, and credit return is synchronized instantly with your Chartered Accountant’s workspace.
            </p>
            <div className="p-3.5 rounded-[var(--radius-control)] bg-[var(--bg-page)] border border-[var(--border)] text-xs text-[var(--text-heading)] space-y-1">
              <p className="font-semibold">CA Partner: R. Ramanathan &amp; Associates (FCA)</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Membership #1F2340 • Two-way communication &amp; return invoice live sync enabled
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            <div className="grid grid-cols-3 gap-2 text-center p-3.5 rounded-[var(--radius-panel)] bg-[var(--bg-page)] border border-[var(--border)]">
              <div>
                <span className="text-base font-semibold text-[var(--text-heading)] block tabular-nums">142</span>
                <span className="text-[11px] text-[var(--text-secondary)]">Invoices Synced</span>
              </div>
              <div className="border-x border-[var(--border)] px-2">
                <span className="text-base font-semibold text-[var(--text-heading)] block tabular-nums">38</span>
                <span className="text-[11px] text-[var(--text-secondary)]">Purchase Bills</span>
              </div>
              <div>
                <span className="text-base font-semibold text-[var(--text-heading)] block tabular-nums">100%</span>
                <span className="text-[11px] text-[var(--text-secondary)]">Audit Uptime</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => nav("/ca-connect")}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[var(--radius-control)] bg-[var(--indigo-600)] hover:bg-[var(--indigo-700)] text-[var(--surface)] font-semibold text-xs transition-colors cursor-pointer"
              >
                <span>Open CA Workspace</span>
                <ArrowRight size={13} />
              </button>
              <button
                type="button"
                onClick={() => nav("/ca-portal")}
                className="inline-flex items-center justify-center px-4 py-2 rounded-[var(--radius-control)] bg-[var(--surface)] hover:bg-[var(--bg-page)] text-[var(--text-heading)] font-medium text-xs border border-[var(--border)] transition-colors cursor-pointer"
                title="Auditor Portal View"
              >
                Auditor Portal
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          7. CASH FLOW & INVENTORY VALUATION
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 min-w-0">
        {/* Cash Flow & Expense Categories (Col 6) */}
        <div className="lg:col-span-6 bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-4 sm:p-6  space-y-5 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-[var(--text-heading)] tabular-nums text-base">
              Cash Flow Breakdown
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-[var(--radius-control)] bg-white border border-[var(--border)]">
            <div>
              <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase">Opening Balance</span>
              <p className="text-sm font-bold text-[var(--text-heading)] font-mono">₹2,45,000</p>
            </div>
            <div>
              <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase">Closing Balance</span>
              <p className="text-sm font-bold text-[var(--indigo-700)] font-mono">₹9,05,000</p>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Top Expense Allocations
            </p>

            <div className="space-y-2.5">
              {[
                { label: "Vendor Purchases", amount: "₹2,60,000", pct: 62, color: "bg-[var(--indigo-600)]" },
                { label: "Rent & Godown Lease", amount: "₹65,000", pct: 15, color: "bg-[var(--indigo-600)]" },
                { label: "Staff Salaries & Attendance", amount: "₹55,000", pct: 13, color: "bg-[#C9CDE8]" },
                { label: "Utilities & Logistics", amount: "₹40,000", pct: 10, color: "bg-[#E6E8F4]" },
              ].map((item, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-heading)]">{item.label}</span>
                    <span className="font-bold font-mono text-[var(--text-heading)]">{item.amount}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--border)] overflow-hidden">
                    <div className={`h-full ${item.color} rounded-full`} style={{ width: `${item.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => nav("/expenses")}
            className="w-full py-2.5 rounded-full bg-white hover:bg-[var(--bg-page)] text-[var(--text-heading)] text-xs font-semibold border border-[var(--border)] transition cursor-pointer"
          >
            Manage All Expenses →
          </button>
        </div>

        {/* Inventory & Warehouse Distribution (Col 6) */}
        <div className="lg:col-span-6 bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-4 sm:p-6  space-y-5 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-[var(--text-heading)] tabular-nums text-base">
              Inventory &amp; Warehouses
            </h3>
            <span className="text-[10px] font-bold text-[var(--text-heading)]">
              2 Godowns
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3.5 rounded-[var(--radius-control)] bg-white border border-[var(--border)]">
              <span className="text-xl font-bold text-[var(--indigo-700)] tabular-nums block">148</span>
              <span className="text-[10px] text-[var(--text-secondary)] font-medium">In Stock SKUs</span>
            </div>
            <div className="p-3.5 rounded-[var(--radius-control)] bg-white border border-[var(--border)]">
              <span className="text-xl font-bold text-[var(--text-heading)] tabular-nums block">8</span>
              <span className="text-[10px] text-[var(--text-secondary)] font-medium">Low Stock Alerts</span>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Stock Distribution by Godown
            </p>
            <div className="space-y-2">
              <div className="p-3 rounded-[var(--radius-control)] bg-white border border-[var(--border)] flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-[var(--text-heading)]">Central Godown (Madurai)</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">65% capacity • Bulk Cereals &amp; Oils</p>
                </div>
                <span className="font-mono font-bold text-[var(--text-heading)]">₹4.06 L</span>
              </div>
              <div className="p-3 rounded-[var(--radius-control)] bg-white border border-[var(--border)] flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-[var(--text-heading)]">Store Front Display Godown</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">35% capacity • Packaged Fast Moving</p>
                </div>
                <span className="font-mono font-bold text-[var(--text-heading)]">₹2.19 L</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => nav("/warehouses")}
            className="w-full py-2.5 rounded-full bg-white hover:bg-[var(--bg-page)] text-[var(--text-heading)] text-xs font-semibold border border-[var(--border)] transition cursor-pointer"
          >
            Warehouse Stock Movements →
          </button>
        </div>
      </section>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MODAL: QUICK ADD CUSTOMER
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <Modal
        isOpen={showAddCustomerModal}
        onClose={() => setShowAddCustomerModal(false)}
        title="Add New Customer"
        subtitle="Quickly register customer details for Khata ledger & billing"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowAddCustomerModal(false)}
              className="px-4 py-2 rounded-[var(--radius-control)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-page)] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateCustomer}
              className="px-5 py-2 rounded-[var(--radius-control)] bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] text-white font-bold text-xs transition cursor-pointer"
            >
              Save Customer
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateCustomer} className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-[var(--text-heading)]">Full Customer / Business Name *</label>
            <input
              type="text"
              required
              value={customerForm.name}
              onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
              placeholder="e.g. Anand Textiles"
              className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs focus:outline-none focus:border-[#2D3150]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="font-semibold text-[var(--text-heading)]">Phone Number</label>
              <input
                type="tel"
                value={customerForm.phone}
                onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                placeholder="9876543210"
                className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs focus:outline-none focus:border-[#2D3150]"
              />
            </div>
            <div>
              <label className="font-semibold text-[var(--text-heading)]">GSTIN (Optional)</label>
              <input
                type="text"
                value={customerForm.gstin}
                onChange={(e) => setCustomerForm({ ...customerForm, gstin: e.target.value.toUpperCase() })}
                placeholder="33ABCDE1234F1Z5"
                className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs font-mono uppercase focus:outline-none focus:border-[#2D3150]"
              />
            </div>
          </div>
          <div>
            <label className="font-semibold text-[var(--text-heading)]">Address / City</label>
            <input
              type="text"
              value={customerForm.address}
              onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
              placeholder="e.g. 42 Bazaar St, Madurai"
              className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs focus:outline-none focus:border-[#2D3150]"
            />
          </div>
        </form>
      </Modal>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MODAL: QUICK ADD PRODUCT
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <Modal
        isOpen={showAddProductModal}
        onClose={() => setShowAddProductModal(false)}
        title="Add New Product"
        subtitle="Item catalog with automated GST computation & stock level"
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowAddProductModal(false)}
              className="px-4 py-2 rounded-[var(--radius-control)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-page)] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateProduct}
              className="px-5 py-2 rounded-[var(--radius-control)] bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] text-white font-bold text-xs transition cursor-pointer"
            >
              Save Product
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateProduct} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-[var(--text-heading)]">Product Name *</label>
              <input
                type="text"
                required
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                placeholder="e.g. Basmati Rice 5kg"
                className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs focus:outline-none focus:border-[#2D3150]"
              />
            </div>
            <div>
              <label className="font-semibold text-[var(--text-heading)]">SKU / Barcode</label>
              <input
                type="text"
                value={productForm.code}
                onChange={(e) => setProductForm({ ...productForm, code: e.target.value })}
                placeholder="e.g. PRD-042"
                className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs font-mono focus:outline-none focus:border-[#2D3150]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-[var(--text-heading)]">Selling Price (₹) *</label>
              <input
                type="number"
                required
                value={productForm.sellingPrice}
                onChange={(e) => setProductForm({ ...productForm, sellingPrice: e.target.value })}
                placeholder="480.00"
                className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs font-mono font-bold focus:outline-none focus:border-[#2D3150]"
              />
            </div>
            <div>
              <label className="font-semibold text-[var(--text-heading)]">Purchase Price (₹)</label>
              <input
                type="number"
                value={productForm.purchasePrice}
                onChange={(e) => setProductForm({ ...productForm, purchasePrice: e.target.value })}
                placeholder="380.00"
                className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs font-mono focus:outline-none focus:border-[#2D3150]"
              />
            </div>
            <div>
              <label className="font-semibold text-[var(--text-heading)]">GST Rate</label>
              <select
                value={productForm.gstRate}
                onChange={(e) => setProductForm({ ...productForm, gstRate: Number(e.target.value) })}
                className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs font-semibold focus:outline-none focus:border-[#2D3150]"
              >
                <option value="0">0% (Exempt)</option>
                <option value="5">5% GST</option>
                <option value="12">12% GST</option>
                <option value="18">18% GST</option>
                <option value="28">28% GST</option>
              </select>
            </div>
          </div>

          {/* Pricing Method Pill Selector */}
          <div>
            <label className="font-semibold text-[var(--text-heading)] block mb-1">Tax Pricing Method</label>
            <div className="grid grid-cols-2 gap-2">
              <label
                className={`flex items-center gap-2 p-2 rounded-[var(--radius-control)] border cursor-pointer ${productForm.pricingMethod === "INCLUSIVE"
                  ? "bg-[var(--surface-soft)] border-[var(--indigo-600)] text-[var(--indigo-700)] font-bold"
                  : "bg-white border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
              >
                <input
                  type="radio"
                  name="pricingMethodModal"
                  checked={productForm.pricingMethod === "INCLUSIVE"}
                  onChange={() => setProductForm({ ...productForm, pricingMethod: "INCLUSIVE", isTaxInclusive: true })}
                />
                <span>Tax Inclusive (MRP)</span>
              </label>

              <label
                className={`flex items-center gap-2 p-2 rounded-[var(--radius-control)] border cursor-pointer ${productForm.pricingMethod === "EXCLUSIVE"
                  ? "bg-[var(--surface-soft)] border-[var(--indigo-600)] text-[var(--indigo-700)] font-bold"
                  : "bg-white border-[var(--border)] text-[var(--text-secondary)]"
                  }`}
              >
                <input
                  type="radio"
                  name="pricingMethodModal"
                  checked={productForm.pricingMethod === "EXCLUSIVE"}
                  onChange={() => setProductForm({ ...productForm, pricingMethod: "EXCLUSIVE", isTaxInclusive: false })}
                />
                <span>Tax Exclusive (+GST)</span>
              </label>
            </div>
          </div>

          {/* Tax Breakdown Preview Chip */}
          <div className="p-3.5 rounded-[var(--radius-control)] bg-white border border-[var(--border)] grid grid-cols-3 gap-2 text-center text-xs">
            <div>
              <span className="text-[10px] text-[var(--text-secondary)] block">Taxable Base</span>
              <span className="font-bold font-mono text-[var(--text-heading)]">
                {formatCurrencyINR(productPriceBreakdown.taxableValue)}
              </span>
            </div>
            <div className="border-x border-[var(--border)]">
              <span className="text-[10px] text-[var(--text-secondary)] block">GST ({productForm.gstRate}%)</span>
              <span className="font-bold font-mono text-[var(--text-heading)]">
                +{formatCurrencyINR(productPriceBreakdown.gstAmount)}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[var(--text-secondary)] block">Final MRP</span>
              <span className="font-bold font-mono text-[var(--indigo-700)]">
                {formatCurrencyINR(productPriceBreakdown.finalSellingPrice)}
              </span>
            </div>
          </div>
        </form>
      </Modal>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MODAL: QUICK ADD EXPENSE
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <Modal
        isOpen={showAddExpenseModal}
        onClose={() => setShowAddExpenseModal(false)}
        title="Record Expense"
        subtitle="Log business operating expenses for automated cash flow calculation"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowAddExpenseModal(false)}
              className="px-4 py-2 rounded-[var(--radius-control)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-page)] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateExpense}
              className="px-5 py-2 rounded-[var(--radius-control)] bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] text-white font-bold text-xs transition cursor-pointer"
            >
              Save Expense
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateExpense} className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-[var(--text-heading)]">Expense Title *</label>
            <input
              type="text"
              required
              value={expenseForm.title}
              onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
              placeholder="e.g. Shop Electricity Bill Nov 2026"
              className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs focus:outline-none focus:border-[#2D3150]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-[var(--text-heading)]">Amount (₹) *</label>
              <input
                type="number"
                required
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                placeholder="4500.00"
                className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs font-mono font-bold focus:outline-none focus:border-[#2D3150]"
              />
            </div>
            <div>
              <label className="font-semibold text-[var(--text-heading)]">Payment Mode</label>
              <select
                value={expenseForm.paymentMode}
                onChange={(e) => setExpenseForm({ ...expenseForm, paymentMode: e.target.value })}
                className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs font-semibold focus:outline-none focus:border-[#2D3150]"
              >
                <option value="UPI">UPI / QR</option>
                <option value="Cash">Cash Drawer</option>
                <option value="Bank">Bank Transfer</option>
                <option value="Card">Debit Card</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-semibold text-[var(--text-heading)]">Category</label>
            <select
              value={expenseForm.category}
              onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
              className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs font-semibold focus:outline-none focus:border-[#2D3150]"
            >
              <option value="Vendor Purchases">Vendor Purchases</option>
              <option value="Rent & Godown Lease">Rent &amp; Godown Lease</option>
              <option value="Staff Salaries & Attendance">Staff Salaries &amp; Attendance</option>
              <option value="Utilities & Electricity">Utilities &amp; Electricity</option>
              <option value="Logistics & Delivery">Logistics &amp; Delivery</option>
              <option value="Office & Miscellaneous">Office &amp; Miscellaneous</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-[var(--text-heading)]">Notes / Reference</label>
            <input
              type="text"
              value={expenseForm.notes}
              onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
              placeholder="e.g. Transaction Ref #99281"
              className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] text-xs focus:outline-none focus:border-[#2D3150]"
            />
          </div>
        </form>
      </Modal>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MODAL: REVIEW DISCREPANCY (CA AUDIT)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {selectedDiscrepancy && (
        <Modal
          isOpen={!!selectedDiscrepancy}
          onClose={() => setSelectedDiscrepancy(null)}
          title="Review Audit Discrepancy"
          subtitle="Exceptions flagged during automated GSTN 2B & CA reconciliation"
          maxWidth="max-w-md"
          footer={
            <>
              <button
                type="button"
                onClick={() => setSelectedDiscrepancy(null)}
                className="px-4 py-2 rounded-[var(--radius-control)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-page)] transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={resolvingDiscrepancy}
                onClick={() => handleResolveDiscrepancy(selectedDiscrepancy)}
                className="px-5 py-2 rounded-[var(--radius-control)] bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] text-[var(--text-heading)] font-bold text-xs transition cursor-pointer disabled:opacity-50"
              >
                {resolvingDiscrepancy ? "Resolving..." : "Accept CA Adjustment"}
              </button>
            </>
          }
        >
          <div className="space-y-3.5 text-xs">
            <div className="p-3.5 rounded-[var(--radius-control)] bg-[var(--bg-page)] border border-[var(--border)] space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-heading)]">
                Flagged Issue
              </span>
              <p className="font-bold text-[var(--text-heading)] text-sm">{selectedDiscrepancy.title}</p>
              <p className="text-[var(--text-secondary)]">{selectedDiscrepancy.note}</p>
            </div>

            <div className="space-y-1.5 p-3.5 rounded-[var(--radius-control)] bg-white border border-[var(--border)]">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Supplier / Counterparty:</span>
                <span className="font-bold text-[var(--text-heading)]">{selectedDiscrepancy.vendor}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Discrepancy Value:</span>
                <span className="font-mono font-bold text-[var(--text-heading)]">{selectedDiscrepancy.amount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">CA Audit Status:</span>
                <span className="font-semibold text-[var(--text-heading)]">Pending Business Approval</span>
              </div>
            </div>

            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Accepting will log an audit confirmation in your CA ledger and automatically adjust the GSTR-3B draft calculations.
            </p>
          </div>
        </Modal>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MODAL: TAX INVOICE PREVIEW MODAL
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {selectedInvoice && (
        <TaxInvoice
          invoice={selectedInvoice}
          shopSettings={shopSettings}
          isModal={true}
          onClose={() => setSelectedInvoice(null)}
        />
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MODAL: UPI QR PAYMENT MODAL
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {upiModalInvoice && (
        <UpiPaymentModal
          amount={Number(upiModalInvoice.grandTotal || upiModalInvoice.totalAmount || 0)}
          invoiceNumber={upiModalInvoice.invoiceNumber || "INV-001"}
          customerName={upiModalInvoice.customer?.name || "Customer"}
          upiId="bilzet@hdfcbank"
          shopName={storeDisplayName}
          onSuccess={() => {
            setUpiModalInvoice(null);
            refreshAllData();
          }}
          onClose={() => setUpiModalInvoice(null)}
        />
      )}
    </div>
  );
}

function BriefcaseIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--text-heading)]">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  );
}
