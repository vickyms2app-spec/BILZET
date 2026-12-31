import { useEffect, useState, useMemo } from "react";
import {
  reportsApi,
  settingsApi,
  salesApi,
  purchasesApi,
  expensesApi,
  customersApi,
  productsApi,
} from "../api";
import { apiError } from "../api/http";
import ApiErrorBanner from "../components/common/ApiErrorBanner";
import LiquidButton from "../components/ui/LiquidButton";
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Calendar,
  FileText,
  ArrowUpRight,
  ArrowLeft,
  FileSpreadsheet,
  Printer,
  CreditCard,
  Wallet,
  ShoppingBag,
  Percent,
  CheckCircle2,
  Clock,
  Filter,
  Download,
  AlertCircle,
  Building2,
  Phone,
  Mail,
  MapPin,
  Search,
  Boxes,
  Receipt,
  Scale,
  Sparkles,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Layers,
  ShieldCheck,
  AlertTriangle,
  RotateCcw,
  Check,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import Button from "../components/common/Button";
import { generateReportsPdf } from "../utils/reportPdfGenerator";

// Date presets definitions
const DATE_PRESETS = [
  { key: "TODAY", label: "Today" },
  { key: "YESTERDAY", label: "Yesterday" },
  { key: "THIS_WEEK", label: "This Week" },
  { key: "THIS_MONTH", label: "This Month" },
  { key: "THIS_YEAR", label: "This Year" },
  { key: "CUSTOM", label: "Custom Range" },
];

const REPORT_CATEGORIES = [
  {
    id: "sales",
    name: "Sales Reports",
    icon: ShoppingBag,
    description:
      "Revenue analysis, daily and monthly turnover, customer purchasing patterns, and product sales.",
    subReports: [
      { id: "daily", name: "Daily Sales", desc: "Day-to-day revenue and invoice volume breakdowns" },
      { id: "monthly", name: "Monthly Sales", desc: "Month-on-month revenue progress and trends" },
      { id: "customer", name: "Customer-wise Sales", desc: "Client turnover, purchase frequency, and Khata activity" },
      { id: "product", name: "Product-wise Sales", desc: "SKU sales volume, revenue rankings, and profitability" },
    ],
  },
  {
    id: "profit_loss",
    name: "Profit & Loss Reports",
    icon: TrendingUp,
    description:
      "Income statements, operating expenditures, gross profit, net profit, and margin yields.",
    subReports: [
      { id: "income", name: "Total Income", desc: "Gross collections, retail billing, and receipts" },
      { id: "expenses", name: "Operating Expenses", desc: "Rent, salaries, utilities, and store overheads" },
      { id: "gross_profit", name: "Gross Profit", desc: "Revenue minus direct product acquisition costs (COGS)" },
      { id: "net_profit", name: "Net Profit", desc: "Bottom-line earnings after all operational expenditures" },
      { id: "margin", name: "Profit Margin", desc: "Percentage margin yields across your business" },
    ],
  },
  {
    id: "financial",
    name: "Financial Reports",
    icon: Wallet,
    description:
      "Accounts receivable, accounts payable, outstanding dues, collections, and cash flow.",
    subReports: [
      { id: "receivables", name: "Accounts Receivable", desc: "Pending customer Khata balances and unpaid invoices" },
      { id: "payables", name: "Accounts Payable", desc: "Outstanding vendor purchase bills and credit terms" },
      { id: "outstanding", name: "Outstanding Payments", desc: "Overdue customer and supplier payment balances" },
      { id: "collections", name: "Collections", desc: "UPI, Cash, Card, and Bank settlement ledger" },
      { id: "cashflow", name: "Cash Flow", desc: "Inflow vs outflow timeline for the selected period" },
    ],
  },
  {
    id: "gst",
    name: "GST Reports",
    icon: Percent,
    description:
      "GST collected, Input Tax Credit (ITC), output tax slabs, GSTR-1, and GSTR-3B readiness.",
    subReports: [
      { id: "gst_collected", name: "GST Collected", desc: "Output CGST, SGST, and IGST collected across sales" },
      { id: "itc", name: "Input Tax Credit (ITC)", desc: "Input tax credits available from recorded purchases" },
      { id: "output_tax", name: "Output Tax", desc: "Tax liability segregated by GST rate slabs" },
      { id: "gstr1", name: "GSTR-1 Summary", desc: "Outward supply summary for GSTN portal filing" },
      { id: "gstr3b", name: "GSTR-3B Readiness", desc: "Self-assessed tax return summary with net liability" },
    ],
  },
  {
    id: "inventory",
    name: "Inventory Reports",
    icon: Boxes,
    description:
      "Live catalog valuation, low-stock and out-of-stock alerts, and product-wise stock levels.",
    subReports: [
      { id: "valuation", name: "Stock Valuation", desc: "Current stock value computed from catalog cost" },
      { id: "low_stock", name: "Low-Stock Products", desc: "Low-stock and out-of-stock items needing restock" },
      { id: "product_stock", name: "Product-wise Stock", desc: "Individual SKU quantities, units, and stock status" },
    ],
  },
  {
    id: "transactions",
    name: "Transaction Reports",
    icon: Receipt,
    description:
      "Audit trail of sales invoices, purchase bills, sales returns, cancelled invoices, and payments.",
    subReports: [
      { id: "invoices", name: "Invoice History", desc: "Complete log of tax invoices and POS receipts" },
      { id: "purchases", name: "Purchase History", desc: "Vendor invoices and inward purchase bills" },
      { id: "returns_history", name: "Sales Returns", desc: "Customer credit notes and returned item logs" },
      { id: "cancelled", name: "Cancelled Invoices", desc: "Voided or cancelled transactions with audit status" },
      { id: "payments", name: "Payment History", desc: "Settlement logs across UPI, Cash, Card, and Bank" },
    ],
  },
];

export default function Reports() {
  // Navigation / View State: null = Hub view; otherwise category ID
  const [activeCategory, setActiveCategory] = useState(null);
  const [activeSubReport, setActiveSubReport] = useState(null);

  // Search & Filter States
  const [categorySearchQuery, setCategorySearchQuery] = useState("");
  const [tableSearchQuery, setTableSearchQuery] = useState("");
  const [tableSortField, setTableSortField] = useState("date");
  const [tableSortAsc, setTableSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  // Date Range Presets
  const [selectedPreset, setSelectedPreset] = useState("THIS_MONTH");
  const [customStartDate, setCustomStartDate] = useState(
    new Date(new Date().setDate(new Date().getDate() - 29)).toISOString().split("T")[0]
  );
  const [customEndDate, setCustomEndDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  // Backend Data State
  const [salesReport, setSalesReport] = useState(null);
  const [profitReport, setProfitReport] = useState(null);
  const [gstReport, setGstReport] = useState(null);
  const [inventoryReport, setInventoryReport] = useState(null);
  const [purchasesList, setPurchasesList] = useState([]);
  const [expensesList, setExpensesList] = useState([]);
  const [customersList, setCustomersList] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [shopSettings, setShopSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  // Export State
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfFeedback, setPdfFeedback] = useState(null);

  // Date Range Calculations
  const dateRange = useMemo(() => {
    const now = new Date();

    if (selectedPreset === "TODAY") {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      return {
        start,
        end,
        label: "Today",
        displayPeriod: start.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
      };
    }

    if (selectedPreset === "YESTERDAY") {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const start = new Date(y.getFullYear(), y.getMonth(), y.getDate(), 0, 0, 0, 0);
      const end = new Date(y.getFullYear(), y.getMonth(), y.getDate(), 23, 59, 59, 999);
      return {
        start,
        end,
        label: "Yesterday",
        displayPeriod: start.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
      };
    }

    if (selectedPreset === "THIS_WEEK") {
      const day = now.getDay();
      const diff = (day === 0 ? -6 : 1) - day;
      const start = new Date(now);
      start.setDate(now.getDate() + diff);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      return {
        start,
        end,
        label: "This Week",
        displayPeriod: `${start.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        })} – ${end.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}`,
      };
    }

    if (selectedPreset === "THIS_MONTH") {
      const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      return {
        start,
        end,
        label: "This Month",
        displayPeriod: now.toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        }),
      };
    }

    if (selectedPreset === "THIS_YEAR") {
      const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      const end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
      return {
        start,
        end,
        label: "This Year",
        displayPeriod: `Year ${now.getFullYear()}`,
      };
    }

    // CUSTOM
    const s = customStartDate ? new Date(customStartDate) : new Date();
    s.setHours(0, 0, 0, 0);
    const e = customEndDate ? new Date(customEndDate) : new Date();
    e.setHours(23, 59, 59, 999);
    return {
      start: s,
      end: e,
      label: "Custom Date Range",
      displayPeriod: `${s.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })} – ${e.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}`,
    };
  }, [selectedPreset, customStartDate, customEndDate]);

  // Load backend analytics
  const [loadError, setLoadError] = useState(null);
  const fetchAnalytics = async () => {
    setLoading(true);
    setLoadError(null);
    const queryParams = {
      from: dateRange.start.toISOString(),
      to: dateRange.end.toISOString(),
    };

    try {
      const [
        salesRes,
        profitRes,
        gstRes,
        invRes,
        purchRes,
        expRes,
        custRes,
        prodRes,
        shopRes,
      ] = await Promise.allSettled([
        reportsApi.sales(queryParams),
        reportsApi.profit(queryParams),
        reportsApi.gst ? reportsApi.gst(queryParams) : Promise.resolve(null),
        reportsApi.inventory ? reportsApi.inventory() : Promise.resolve(null),
        purchasesApi.list ? purchasesApi.list({ limit: 100 }) : Promise.resolve({ purchases: [] }),
        expensesApi.list ? expensesApi.list({ limit: 100 }) : Promise.resolve({ expenses: [] }),
        customersApi.list ? customersApi.list({ limit: 100 }) : Promise.resolve({ customers: [] }),
        productsApi.list ? productsApi.list({ limit: 100 }) : Promise.resolve({ products: [] }),
        settingsApi.get(),
      ]);

      if (salesRes.status === "rejected" && profitRes.status === "rejected") {
        setLoadError(apiError(salesRes.reason || profitRes.reason));
      }
      if (salesRes.status === "fulfilled" && salesRes.value) setSalesReport(salesRes.value);
      if (profitRes.status === "fulfilled" && profitRes.value) setProfitReport(profitRes.value);
      if (gstRes.status === "fulfilled" && gstRes.value) setGstReport(gstRes.value);
      if (invRes.status === "fulfilled" && invRes.value) setInventoryReport(invRes.value);

      if (purchRes.status === "fulfilled") {
        const pList = purchRes.value?.purchases || purchRes.value?.data || [];
        setPurchasesList(Array.isArray(pList) ? pList : []);
      }
      if (expRes.status === "fulfilled") {
        const eList = expRes.value?.expenses || expRes.value?.data || [];
        setExpensesList(Array.isArray(eList) ? eList : []);
      }
      if (custRes.status === "fulfilled") {
        const cList = custRes.value?.customers || custRes.value?.data?.customers || custRes.value?.data || [];
        setCustomersList(Array.isArray(cList) ? cList : []);
      }
      if (prodRes.status === "fulfilled") {
        const prList = prodRes.value?.products || prodRes.value?.data?.products || prodRes.value?.data || [];
        setProductsList(Array.isArray(prList) ? prList : []);
      }
      if (shopRes.status === "fulfilled" && shopRes.value) {
        setShopSettings(shopRes.value?.settings || shopRes.value);
      }
    } catch (err) {
      setLoadError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  // Derived Financial Metrics (strictly from real API records; zero when empty)
  const rawSales = Array.isArray(salesReport?.sales)
    ? salesReport.sales
    : Array.isArray(salesReport?.data?.sales)
    ? salesReport.data.sales
    : [];
  const totalRevenue = Number(salesReport?.totalRevenue ?? salesReport?.totalSales ?? 0);
  const netSales = Number(salesReport?.netSales ?? totalRevenue);
  const totalInvoices = Number(
    salesReport?.totalInvoices ?? rawSales.length
  );
  const totalDiscounts = Number(salesReport?.totalDiscounts ?? 0);
  const totalTaxes = Number(salesReport?.totalGST ?? 0);
  const totalCollected = Number(
    salesReport?.totalCollected ??
      rawSales.reduce((acc, s) => acc + Number(s.paidAmount ?? s.amountPaid ?? (s.paymentStatus === "PAID" ? s.grandTotal || s.totalAmount || 0 : 0)), 0)
  );
  const totalPending = Number(salesReport?.totalPending ?? Math.max(0, totalRevenue - totalCollected));

  const totalCost = Number(profitReport?.totalCost ?? 0);
  const totalExpenses = expensesList.reduce((acc, e) => acc + Number(e.amount || 0), 0);
  const grossProfit = Math.max(0, totalRevenue - totalCost);
  const calculatedNetProfit = profitReport?.netProfit !== undefined
    ? Number(profitReport.netProfit)
    : totalRevenue > 0 || totalExpenses > 0
    ? grossProfit - totalExpenses
    : 0;
  const grossMargin = totalRevenue > 0
    ? Math.round((calculatedNetProfit / totalRevenue) * 100)
    : 0;

  const averageOrderValue = totalInvoices > 0 ? Math.round(totalRevenue / totalInvoices) : 0;

  // GST metrics
  const outputGst = totalTaxes;
  const itcAmount = Number(gstReport?.totalItc ?? 0);
  const netGstPayable = Math.max(0, outputGst - itcAmount);

  // Inventory metrics
  const totalCatalogSkus = productsList.length;
  const inventoryValuation = productsList.reduce(
    (acc, p) => acc + Number(p.stock || 0) * Number(p.purchasePrice || p.sellingPrice || 0),
    0
  );
  const lowStockCount = productsList.filter((p) => Number(p.stock || 0) <= Number(p.minStockAlert || 5)).length;

  // Filter Categories by Global Search Query
  const filteredCategories = useMemo(() => {
    if (!categorySearchQuery.trim()) return REPORT_CATEGORIES;
    const q = categorySearchQuery.toLowerCase();
    return REPORT_CATEGORIES.filter((cat) => {
      const matchCat = cat.name.toLowerCase().includes(q) || cat.description.toLowerCase().includes(q);
      const matchSub = cat.subReports.some(
        (sub) => sub.name.toLowerCase().includes(q) || sub.desc.toLowerCase().includes(q)
      );
      return matchCat || matchSub;
    });
  }, [categorySearchQuery]);

  // Active Category Object
  const currentCategoryObj = useMemo(() => {
    if (!activeCategory) return null;
    return REPORT_CATEGORIES.find((c) => c.id === activeCategory) || null;
  }, [activeCategory]);

  // Handle drill-down navigation
  const handleOpenCategory = (categoryId, subReportId = null) => {
    setActiveCategory(categoryId);
    const cat = REPORT_CATEGORIES.find((c) => c.id === categoryId);
    if (cat) {
      if (subReportId) {
        const found = cat.subReports.find((s) => s.id === subReportId);
        setActiveSubReport(found ? found.id : cat.subReports[0].id);
      } else {
        setActiveSubReport(cat.subReports[0].id);
      }
    }
    setTableSearchQuery("");
    setCurrentPage(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToHub = () => {
    setActiveCategory(null);
    setActiveSubReport(null);
    setTableSearchQuery("");
    setCurrentPage(1);
  };

  // Recharts Sales Trend Data (computed strictly from real sales & expenses)
  const trendData = useMemo(() => {
    if (Array.isArray(salesReport?.trendData) && salesReport.trendData.length > 0) {
      return salesReport.trendData;
    }
    if (rawSales.length === 0 && expensesList.length === 0) {
      return [];
    }
    const buckets = new Map();
    for (const s of rawSales) {
      const dt = s.createdAt ? new Date(s.createdAt) : null;
      const key = dt && !Number.isNaN(dt.getTime())
        ? dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
        : "Period";
      const cur = buckets.get(key) || { time: key, sales: 0, orders: 0, expenses: 0, profit: 0 };
      const amt = Number(s.grandTotal || s.totalAmount || 0);
      cur.sales += amt;
      cur.orders += 1;
      cur.profit = cur.sales - cur.expenses;
      buckets.set(key, cur);
    }
    for (const e of expensesList) {
      const dt = e.date || e.createdAt ? new Date(e.date || e.createdAt) : null;
      const key = dt && !Number.isNaN(dt.getTime())
        ? dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
        : "Period";
      const cur = buckets.get(key) || { time: key, sales: 0, orders: 0, expenses: 0, profit: 0 };
      cur.expenses += Number(e.amount || 0);
      cur.profit = cur.sales - cur.expenses;
      buckets.set(key, cur);
    }
    return Array.from(buckets.values());
  }, [salesReport, rawSales, expensesList]);

  // Category-specific KPI cards (strictly from real data)
  const categoryKpis = useMemo(() => {
    if (!activeCategory) return [];
    const realizationPct = totalRevenue > 0 ? Math.round((totalCollected / totalRevenue) * 100) : 0;

    switch (activeCategory) {
      case "sales":
        return [
          { label: "Total Sales Turnover", value: `₹${totalRevenue.toLocaleString("en-IN")}`, sub: `${totalInvoices} Invoices recorded`, change: totalInvoices > 0 ? "Live Synced" : "No sales yet", positive: true, icon: ShoppingBag },
          { label: "Realized Collections", value: `₹${totalCollected.toLocaleString("en-IN")}`, sub: `${realizationPct}% payment realization`, change: "Live Synced", positive: true, icon: CheckCircle2 },
          { label: "Average Order Value", value: `₹${averageOrderValue.toLocaleString("en-IN")}`, sub: "Per bill transaction", change: totalInvoices > 0 ? `${totalInvoices} bills` : "No data", positive: true, icon: BarChart3 },
          { label: "Total Tax Collected", value: `₹${totalTaxes.toLocaleString("en-IN")}`, sub: "CGST + SGST Output", change: "From saved invoices", positive: true, icon: Percent },
        ];
      case "profit_loss":
        return [
          { label: "Gross Business Income", value: `₹${totalRevenue.toLocaleString("en-IN")}`, sub: "Core retail & B2B turnover", change: totalInvoices > 0 ? "Live Synced" : "No sales yet", positive: true, icon: DollarSign },
          { label: "Total Expenditure & COGS", value: `₹${(totalCost + totalExpenses).toLocaleString("en-IN")}`, sub: "Vendor purchases + store costs", change: `${expensesList.length} expenses`, positive: true, icon: Wallet },
          { label: "Net Operating Profit", value: `₹${calculatedNetProfit.toLocaleString("en-IN")}`, sub: "Revenue minus COGS & expenses", change: `${grossMargin}% Net Margin`, positive: calculatedNetProfit >= 0, icon: TrendingUp },
          { label: "Operating Margin Ratio", value: `${grossMargin}%`, sub: "Calculated from period data", change: totalRevenue > 0 ? "Live Synced" : "No data", positive: true, icon: Sparkles },
        ];
      case "financial":
        return [
          { label: "Accounts Receivable (Khata)", value: `₹${totalPending.toLocaleString("en-IN")}`, sub: `Across ${customersList.length} customers`, change: totalPending > 0 ? "Pending balance" : "Settled", positive: totalPending === 0, icon: CreditCard },
          { label: "Purchases Cost (COGS)", value: `₹${totalCost.toLocaleString("en-IN")}`, sub: `${purchasesList.length} purchase bills`, change: "From saved bills", positive: true, icon: Building2 },
          { label: "Realized Liquid Inflow", value: `₹${totalCollected.toLocaleString("en-IN")}`, sub: "Collected invoice payments", change: "Live Synced", positive: true, icon: Wallet },
          { label: "Net Operating Balance", value: `₹${Math.max(0, totalCollected - totalExpenses).toLocaleString("en-IN")}`, sub: "Collections minus expenses", change: "Live Synced", positive: true, icon: ShieldCheck },
        ];
      case "gst":
        return [
          { label: "Total Output GST", value: `₹${outputGst.toLocaleString("en-IN")}`, sub: "Collected from outward sales", change: "From saved invoices", positive: true, icon: Scale },
          { label: "Input Tax Credit (ITC)", value: `₹${itcAmount.toLocaleString("en-IN")}`, sub: `From ${purchasesList.length} purchase bills`, change: "From GST report", positive: true, icon: ShieldCheck },
          { label: "Net GST Payable", value: `₹${netGstPayable.toLocaleString("en-IN")}`, sub: "Output GST minus eligible ITC", change: "Calculated", positive: netGstPayable === 0, icon: Percent },
          { label: "Statutory GSTR Status", value: totalInvoices > 0 ? "Ready to Review" : "No Data", sub: "Based on recorded bills", change: "Live Synced", positive: true, icon: CheckCircle2 },
        ];
      case "inventory":
        return [
          { label: "Total Catalog Valuation", value: `₹${inventoryValuation.toLocaleString("en-IN")}`, sub: "Current stock asset worth", change: "Live Synced", positive: true, icon: Boxes },
          { label: "Active In-Stock SKUs", value: `${Math.max(0, totalCatalogSkus - lowStockCount)} SKUs`, sub: `Out of ${totalCatalogSkus} catalog items`, change: "Live Synced", positive: true, icon: ShoppingBag },
          { label: "Low-Stock Alerts", value: `${lowStockCount} Products`, sub: "At or below alert threshold", change: lowStockCount > 0 ? "Needs restock" : "All healthy", positive: lowStockCount === 0, icon: AlertTriangle },
          { label: "Total Catalog Items", value: `${totalCatalogSkus}`, sub: "Registered products", change: "Live Synced", positive: true, icon: Clock },
        ];
      case "transactions":
        return [
          { label: "Total Tax Invoices", value: `${totalInvoices}`, sub: "Completed sales transactions", change: "Live Synced", positive: true, icon: Receipt },
          { label: "Purchase Bills Recorded", value: `${purchasesList.length}`, sub: "Inward stock deliveries", change: "Live Synced", positive: true, icon: ShoppingBag },
          { label: "Expenses Recorded", value: `${expensesList.length}`, sub: `₹${totalExpenses.toLocaleString("en-IN")} total`, change: "Live Synced", positive: true, icon: RotateCcw },
          { label: "Cancelled / Void Invoices", value: `${rawSales.filter((s) => String(s.status || "").toUpperCase() === "CANCELLED").length} Invoices`, sub: "From recorded sales", change: "Live Synced", positive: true, icon: CheckCircle2 },
        ];
      default:
        return [];
    }
  }, [
    activeCategory,
    totalRevenue,
    totalInvoices,
    totalCollected,
    totalTaxes,
    averageOrderValue,
    totalCost,
    totalExpenses,
    calculatedNetProfit,
    grossMargin,
    totalPending,
    customersList,
    outputGst,
    itcAmount,
    netGstPayable,
    inventoryValuation,
    totalCatalogSkus,
    lowStockCount,
    purchasesList,
    expensesList,
    rawSales,
  ]);

  // Category-specific Table Data (strictly from real API records, tailored per activeSubReport)
  const categoryTableData = useMemo(() => {
    if (!activeCategory) return [];
    const sub = activeSubReport;

    if (activeCategory === "sales") {
      if (sub === "daily" || sub === "monthly") {
        const grouped = new Map();
        rawSales.forEach((s) => {
          const dt = s.createdAt ? new Date(s.createdAt) : null;
          const label =
            dt && !Number.isNaN(dt.getTime())
              ? sub === "monthly"
                ? dt.toLocaleDateString("en-IN", { month: "short", year: "numeric" })
                : dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
              : "Period";
          const cur = grouped.get(label) || { count: 0, tax: 0, total: 0, paidCount: 0 };
          cur.count += 1;
          cur.tax += Number(s.taxTotal || 0);
          cur.total += Number(s.grandTotal || s.totalAmount || 0);
          if (String(s.paymentStatus || "").toUpperCase() === "PAID") cur.paidCount += 1;
          grouped.set(label, cur);
        });
        return Array.from(grouped.entries()).map(([label, d]) => ({
          id: `${sub}-${label}`,
          col1: label,
          col2: sub === "monthly" ? "Monthly Summary" : "Daily Summary",
          col3: `${d.count} ${d.count === 1 ? "Invoice" : "Invoices"}`,
          col4: `${d.paidCount}/${d.count} Paid`,
          col5: d.paidCount === d.count ? "PAID" : "PARTIAL",
          col6: d.tax,
          col7: d.total,
        }));
      }

      if (sub === "customer") {
        const grouped = new Map();
        rawSales.forEach((s) => {
          const custName = s.customer?.name || "Walk-in Customer";
          const custPhone = s.customer?.phone || "No phone";
          const key = s.customer?.id || custName;
          const cur = grouped.get(key) || { name: custName, phone: custPhone, count: 0, tax: 0, total: 0, due: 0 };
          const amt = Number(s.grandTotal || s.totalAmount || 0);
          const paid = Number(s.paidAmount ?? s.amountPaid ?? (s.paymentStatus === "PAID" ? amt : 0));
          cur.count += 1;
          cur.tax += Number(s.taxTotal || 0);
          cur.total += amt;
          cur.due += Math.max(0, amt - paid);
          grouped.set(key, cur);
        });
        return Array.from(grouped.entries()).map(([key, d]) => ({
          id: `cust-${key}`,
          col1: d.name,
          col2: d.phone,
          col3: `${d.count} ${d.count === 1 ? "Order" : "Orders"}`,
          col4: d.due > 0 ? `Due: ₹${d.due.toLocaleString("en-IN")}` : "Settled",
          col5: d.due > 0 ? "DUE" : "PAID",
          col6: d.tax,
          col7: d.total,
        }));
      }

      if (sub === "product") {
        const grouped = new Map();
        rawSales.forEach((s) => {
          const items = Array.isArray(s.items) ? s.items : [];
          items.forEach((it) => {
            const name = it.product?.name || it.productName || it.name || "Item";
            const key = it.productId || name;
            const qty = Number(it.quantity || 1);
            const lineTotal = Number(it.total || it.lineTotal || Number(it.price || it.unitPrice || 0) * qty);
            const lineTax = Number(it.taxAmount || it.gstAmount || 0);
            const cur = grouped.get(key) || { name, sku: it.product?.code || it.sku || "SKU", qty: 0, tax: 0, total: 0 };
            cur.qty += qty;
            cur.tax += lineTax;
            cur.total += lineTotal;
            grouped.set(key, cur);
          });
        });
        return Array.from(grouped.entries()).map(([key, d]) => ({
          id: `prod-${key}`,
          col1: d.name,
          col2: d.sku,
          col3: `${d.qty} Sold`,
          col4: `Avg ₹${d.qty > 0 ? Math.round(d.total / d.qty).toLocaleString("en-IN") : 0}`,
          col5: "SOLD",
          col6: d.tax,
          col7: d.total,
        }));
      }
    }

    if (activeCategory === "transactions") {
      if (sub === "purchases") {
        return purchasesList.map((p, idx) => ({
          id: p.id || `purch-${idx}`,
          col1: p.invoiceNumber || p.billNumber || `PUR-${idx + 1}`,
          col2: p.createdAt ? new Date(p.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
          col3: p.supplier?.name || p.supplierName || "Supplier",
          col4: p.paymentMethod || "Bank/Cash",
          col5: String(p.paymentStatus || p.status || "RECORDED").toUpperCase(),
          col6: Number(p.taxTotal || p.gstAmount || 0),
          col7: Number(p.grandTotal || p.totalAmount || 0),
        }));
      }
      if (sub === "cancelled") {
        return rawSales
          .filter((s) => String(s.status || "").toUpperCase() === "CANCELLED")
          .map((s) => ({
            id: s.id || s.invoiceNumber,
            col1: s.invoiceNumber,
            col2: new Date(s.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
            col3: s.customer?.name || "Walk-in Customer",
            col4: s.cancelReason || s.paymentMethod || "Cancelled",
            col5: "CANCELLED",
            col6: Number(s.taxTotal || 0),
            col7: Number(s.grandTotal || s.totalAmount || 0),
          }));
      }
      if (sub === "returns_history") {
        return rawSales
          .filter((s) => ["RETURNED", "REFUNDED"].includes(String(s.status || "").toUpperCase()) || s.isReturn)
          .map((s) => ({
            id: s.id || s.invoiceNumber,
            col1: s.invoiceNumber,
            col2: new Date(s.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
            col3: s.customer?.name || "Walk-in Customer",
            col4: s.paymentMethod || "Refund",
            col5: String(s.status || "RETURNED").toUpperCase(),
            col6: Number(s.taxTotal || 0),
            col7: Number(s.grandTotal || s.totalAmount || 0),
          }));
      }
      if (sub === "payments") {
        return rawSales
          .filter((s) => Number(s.paidAmount ?? s.amountPaid ?? (s.paymentStatus === "PAID" ? s.grandTotal || s.totalAmount || 0 : 0)) > 0)
          .map((s) => ({
            id: s.id || s.invoiceNumber,
            col1: s.invoiceNumber,
            col2: new Date(s.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
            col3: s.customer?.name || "Walk-in Customer",
            col4: s.paymentMethod || "UPI / Cash",
            col5: (s.paymentStatus || "PAID").toUpperCase(),
            col6: Number(s.taxTotal || 0),
            col7: Number(s.paidAmount ?? s.amountPaid ?? s.grandTotal ?? s.totalAmount ?? 0),
          }));
      }
      return rawSales.map((s) => ({
        id: s.id || s.invoiceNumber,
        col1: s.invoiceNumber,
        col2: new Date(s.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
        col3: s.customer?.name || "Walk-in Customer",
        col4: s.paymentMethod || "UPI / QR",
        col5: (s.paymentStatus || "PAID").toUpperCase(),
        col6: Number(s.taxTotal || 0),
        col7: Number(s.grandTotal || s.totalAmount || 0),
      }));
    }

    if (activeCategory === "profit_loss") {
      if (sub === "income") {
        return rawSales.map((s) => ({
          id: s.id || s.invoiceNumber,
          col1: s.invoiceNumber,
          col2: new Date(s.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
          col3: s.customer?.name || "Walk-in Customer",
          col4: "Sales Income",
          col5: (s.paymentStatus || "PAID").toUpperCase(),
          col6: Number(s.taxTotal || 0),
          col7: Number(s.grandTotal || s.totalAmount || 0),
        }));
      }
      if (sub === "expenses") {
        return expensesList.map((e, idx) => ({
          id: e.id || `exp-${idx}`,
          col1: e.title || e.category || "Business Expense",
          col2: e.date || e.createdAt ? new Date(e.date || e.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "Expense",
          col3: e.category || "Operating",
          col4: e.paymentMethod || "Cash/Bank",
          col5: "EXPENSE",
          col6: 0,
          col7: Number(e.amount || 0),
        }));
      }
      const rows = [];
      if (totalRevenue > 0) {
        rows.push({ id: "pl-rev", col1: "Sales Turnover", col2: "Revenue", col3: `${totalInvoices} Invoices`, col4: "Period Sales", col5: "ACTIVE", col6: totalTaxes, col7: totalRevenue });
      }
      if (totalCost > 0) {
        rows.push({ id: "pl-cogs", col1: "Cost of Goods Sold (COGS)", col2: "Cost of Goods", col3: "Purchases", col4: "Supplier Bills", col5: "EXPENSE", col6: 0, col7: totalCost });
      }
      if (totalRevenue > 0 || totalCost > 0) {
        rows.push({ id: "pl-gross", col1: "Gross Profit", col2: "Summary", col3: "Revenue - COGS", col4: "Margin Base", col5: "PROFIT", col6: 0, col7: grossProfit });
      }
      expensesList.forEach((e, idx) => {
        rows.push({
          id: e.id || `exp-${idx}`,
          col1: e.title || e.category || "Business Expense",
          col2: "Expense",
          col3: e.category || "Operating",
          col4: e.paymentMethod || "Cash/Bank",
          col5: "EXPENSE",
          col6: 0,
          col7: Number(e.amount || 0),
        });
      });
      if (totalRevenue > 0 || totalExpenses > 0) {
        rows.push({ id: "pl-net", col1: "Net Profit", col2: `${grossMargin}% Margin`, col3: "Bottom Line", col4: "After Expenses", col5: calculatedNetProfit >= 0 ? "PROFIT" : "LOSS", col6: 0, col7: calculatedNetProfit });
      }
      return rows;
    }

    if (activeCategory === "financial") {
      if (sub === "receivables" || sub === "outstanding") {
        return rawSales
          .filter((s) => String(s.paymentStatus || "").toUpperCase() !== "PAID")
          .map((s) => ({
            id: s.id || s.invoiceNumber,
            col1: s.customer?.name || "Walk-in Customer",
            col2: new Date(s.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
            col3: s.invoiceNumber,
            col4: s.paymentMethod || "Credit",
            col5: (s.paymentStatus || "UNPAID").toUpperCase(),
            col6: Number(s.taxTotal || 0),
            col7: Number(s.grandTotal || s.totalAmount || 0),
          }));
      }
      if (sub === "payables") {
        return purchasesList.map((p, idx) => ({
          id: p.id || `pay-${idx}`,
          col1: p.supplier?.name || p.supplierName || "Supplier",
          col2: p.createdAt ? new Date(p.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
          col3: p.invoiceNumber || p.billNumber || `PUR-${idx + 1}`,
          col4: p.paymentMethod || "Credit/Bank",
          col5: String(p.paymentStatus || p.status || "RECORDED").toUpperCase(),
          col6: Number(p.taxTotal || p.gstAmount || 0),
          col7: Number(p.grandTotal || p.totalAmount || 0),
        }));
      }
      if (sub === "cashflow") {
        const inflows = rawSales.map((s) => ({
          id: `in-${s.id || s.invoiceNumber}`,
          col1: s.invoiceNumber,
          col2: new Date(s.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
          col3: s.customer?.name || "Walk-in Customer",
          col4: s.paymentMethod || "Inflow",
          col5: "INFLOW",
          col6: Number(s.taxTotal || 0),
          col7: Number(s.paidAmount ?? s.amountPaid ?? (s.paymentStatus === "PAID" ? s.grandTotal || s.totalAmount || 0 : 0)),
        }));
        const outflows = expensesList.map((e, idx) => ({
          id: `out-${e.id || idx}`,
          col1: e.title || e.category || "Expense",
          col2: e.date || e.createdAt ? new Date(e.date || e.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
          col3: e.category || "Operating",
          col4: e.paymentMethod || "Outflow",
          col5: "OUTFLOW",
          col6: 0,
          col7: Number(e.amount || 0),
        }));
        return [...inflows, ...outflows];
      }
      return rawSales.map((s) => ({
        id: s.id || s.invoiceNumber,
        col1: s.customer?.name || "Walk-in Customer",
        col2: new Date(s.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
        col3: s.paymentMethod || "Payment",
        col4: s.invoiceNumber,
        col5: (s.paymentStatus || "PAID").toUpperCase(),
        col6: Number(s.taxTotal || 0),
        col7: Number(s.grandTotal || s.totalAmount || 0),
      }));
    }

    if (activeCategory === "gst") {
      if (sub === "itc") {
        return purchasesList.map((p, idx) => ({
          id: p.id || `itc-${idx}`,
          col1: p.invoiceNumber || p.billNumber || `PUR-${idx + 1}`,
          col2: "Input Tax Credit",
          col3: p.supplier?.gstin || p.supplier?.name || p.supplierName || "Supplier",
          col4: p.createdAt ? new Date(p.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
          col5: String(p.paymentStatus || "ELIGIBLE").toUpperCase(),
          col6: Number(p.taxTotal || p.gstAmount || 0),
          col7: Number(p.grandTotal || p.totalAmount || 0),
        }));
      }
      const slabs = Array.isArray(gstReport?.slabs) ? gstReport.slabs : [];
      if (slabs.length > 0 && (sub === "output_tax" || sub === "gstr3b")) {
        return slabs.map((slab, idx) => ({
          id: slab.rate ?? `gst-${idx}`,
          col1: `${slab.rate ?? 0}% GST Slab`,
          col2: "Outward Tax",
          col3: `Taxable: ₹${Number(slab.taxableAmount || 0).toLocaleString("en-IN")}`,
          col4: "CGST + SGST",
          col5: "RECORDED",
          col6: Number(slab.taxAmount || 0),
          col7: Number(slab.totalAmount || 0),
        }));
      }
      return rawSales.map((s) => ({
        id: s.id || s.invoiceNumber,
        col1: s.invoiceNumber,
        col2: "Outward GST",
        col3: s.customer?.gstin || s.customer?.name || "B2C",
        col4: new Date(s.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
        col5: (s.paymentStatus || "PAID").toUpperCase(),
        col6: Number(s.taxTotal || 0),
        col7: Number(s.grandTotal || s.totalAmount || 0),
      }));
    }

    if (activeCategory === "inventory") {
      const list =
        sub === "low_stock"
          ? productsList.filter((p) => Number(p.stock || 0) <= Number(p.minStockAlert || 5))
          : productsList;
      return list.map((p) => {
        const stockNum = Number(p.stock || 0);
        const cost = Number(p.purchasePrice || p.sellingPrice || 0);
        return {
          id: p.id || p.code,
          col1: p.name,
          col2: p.category?.name || p.category || "General",
          col3: p.code || p.sku || "SKU",
          col4: `${stockNum} ${p.unit || "units"}`,
          col5: stockNum === 0 ? "OUT OF STOCK" : stockNum <= Number(p.minStockAlert || 5) ? "LOW STOCK" : "IN STOCK",
          col6: cost,
          col7: stockNum * cost,
        };
      });
    }

    return [];
  }, [activeCategory, activeSubReport, rawSales, purchasesList, productsList, expensesList, gstReport, totalRevenue, totalInvoices, totalTaxes, totalCost, grossProfit, grossMargin, calculatedNetProfit, totalExpenses]);

  // Filtered & Sorted Table Rows
  const filteredTableRows = useMemo(() => {
    let list = [...categoryTableData];
    if (tableSearchQuery.trim()) {
      const q = tableSearchQuery.toLowerCase();
      list = list.filter(
        (r) =>
          String(r.col1 || "").toLowerCase().includes(q) ||
          String(r.col2 || "").toLowerCase().includes(q) ||
          String(r.col3 || "").toLowerCase().includes(q) ||
          String(r.col4 || "").toLowerCase().includes(q) ||
          String(r.col5 || "").toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      let valA = a[tableSortField] ?? a.col7;
      let valB = b[tableSortField] ?? b.col7;
      if (typeof valA === "string") valA = valA.toLowerCase();
      if (typeof valB === "string") valB = valB.toLowerCase();
      if (valA < valB) return tableSortAsc ? -1 : 1;
      if (valA > valB) return tableSortAsc ? 1 : -1;
      return 0;
    });

    return list;
  }, [categoryTableData, tableSearchQuery, tableSortField, tableSortAsc]);

  // Paginated Rows
  const totalPages = Math.max(1, Math.ceil(filteredTableRows.length / rowsPerPage));
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredTableRows.slice(start, start + rowsPerPage);
  }, [filteredTableRows, currentPage, rowsPerPage]);

  // Action: Export Excel (.CSV)
  const handleExportExcel = () => {
    const shopName = shopSettings?.shopName || "Business Store";
    const shopGstin = shopSettings?.gstin || "N/A";
    const categoryName = currentCategoryObj ? currentCategoryObj.name : "All Business Categories";

    const rows = [
      [`BILZET BUSINESS ANALYTICS & REPORTS - ${categoryName.toUpperCase()}`],
      [`Store Name: ${shopName}`, `GSTIN: ${shopGstin}`],
      [`Period: ${dateRange.label} (${dateRange.displayPeriod})`, `Export Date: ${new Date().toLocaleDateString("en-IN")}`],
      [],
      ["--- EXECUTIVE METRICS SUMMARY ---"],
      ["Metric", "Value"],
      ["Total Gross Revenue", `₹${totalRevenue.toLocaleString("en-IN")}`],
      ["Total Invoices Generated", totalInvoices],
      ["Average Order Value (AOV)", `₹${averageOrderValue.toLocaleString("en-IN")}`],
      ["Estimated Net Profit", `₹${calculatedNetProfit.toLocaleString("en-IN")}`],
      ["Estimated Profit Margin", `${grossMargin}%`],
      ["Total Taxes / GST Output", `₹${totalTaxes.toLocaleString("en-IN")}`],
      ["Input Tax Credit (ITC)", `₹${itcAmount.toLocaleString("en-IN")}`],
      ["Net GST Payable", `₹${netGstPayable.toLocaleString("en-IN")}`],
      ["Receivables (Pending)", `₹${totalPending.toLocaleString("en-IN")}`],
      ["Inventory Asset Valuation", `₹${inventoryValuation.toLocaleString("en-IN")}`],
      [],
      ["--- DETAILED AUDIT DATA TABLE ---"],
    ];

    if (activeCategory === "inventory") {
      rows.push(["Product Name", "Category", "SKU Code", "Available Stock", "Stock Status", "Unit Cost (₹)", "Valuation (₹)"]);
      filteredTableRows.forEach((r) => {
        rows.push([`"${r.col1}"`, `"${r.col2}"`, `"${r.col3}"`, `"${r.col4}"`, r.col5, r.col6, r.col7]);
      });
    } else {
      rows.push(["Reference / Name", "Date / Sub-Type", "Party / Category", "Method / Terms", "Status", "Tax / Unit Amt (₹)", "Total Amount (₹)"]);
      filteredTableRows.forEach((r) => {
        rows.push([`"${r.col1}"`, `"${r.col2}"`, `"${r.col3}"`, `"${r.col4}"`, r.col5, r.col6, r.col7]);
      });
    }

    const csvContent = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeCat = (currentCategoryObj?.id || "hub").toLowerCase();
    const safePeriod = dateRange.label.toLowerCase().replace(/[^a-z0-9]/g, "_");
    link.href = url;
    link.download = `BILZET_${safeCat}_report_${safePeriod}_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Action: Export PDF
  const handleExportPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    setPdfFeedback(null);

    try {
      const metrics = {
        totalRevenue,
        netSales,
        totalInvoices,
        totalDiscounts,
        totalTaxes,
        totalCollected,
        totalPending,
        calculatedNetProfit,
        grossMargin,
        averageOrderValue,
      };

      // Compute real payment method breakdown from rawSales
      const methodMap = new Map();
      rawSales.forEach((s) => {
        const method = s.paymentMethod || "Other";
        const cur = methodMap.get(method) || { name: method, count: 0, value: 0 };
        cur.count += 1;
        cur.value += Number(s.grandTotal || s.totalAmount || 0);
        methodMap.set(method, cur);
      });
      const paymentMethodData = Array.from(methodMap.values()).map((m) => ({
        ...m,
        percentage: totalRevenue > 0 ? Math.round((m.value / totalRevenue) * 100) : 0,
      }));

      // Compute real top products from rawSales items
      const prodMap = new Map();
      rawSales.forEach((s) => {
        (Array.isArray(s.items) ? s.items : []).forEach((it) => {
          const name = it.product?.name || it.productName || it.name || "Item";
          const cur = prodMap.get(name) || { name, quantity: 0, revenue: 0 };
          const qty = Number(it.quantity || 1);
          cur.quantity += qty;
          cur.revenue += Number(it.total || it.lineTotal || Number(it.price || it.unitPrice || 0) * qty);
          prodMap.set(name, cur);
        });
      });
      const topProducts = Array.from(prodMap.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      const activeSubObj = currentCategoryObj?.subReports.find((s) => s.id === activeSubReport) || null;
      const tableColumns = activeCategory === "inventory"
        ? ["Product Name", "Category", "SKU Code", "Available Stock", "Status", "Valuation (Rs.)"]
        : ["Reference / ID", "Date / Cycle", "Party / Details", "Method / Terms", "Status", "Total Amount (Rs.)"];

      const downloadedFilename = generateReportsPdf({
        shopSettings: shopSettings || {
          shopName: "Business Store",
          gstin: "",
          phone: "",
          email: "",
          address: "",
        },
        dateRange,
        selectedPreset,
        searchInvoiceQuery: tableSearchQuery,
        category: currentCategoryObj,
        subReport: activeSubObj,
        categoryKpis,
        tableColumns,
        tableRows: filteredTableRows,
        metrics,
        paymentMethodData,
        topProducts,
        transactions: rawSales.length > 0 ? rawSales : [],
      });

      setPdfFeedback({
        type: "success",
        message: `PDF exported successfully (${downloadedFilename}).`,
      });
      setTimeout(() => setPdfFeedback(null), 5000);
    } catch (err) {
      console.error("PDF generation failed:", err);
      setPdfFeedback({
        type: "error",
        message: "Unable to generate PDF. Please try again.",
      });
      setTimeout(() => setPdfFeedback(null), 5000);
    } finally {
      setExportingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="w-full max-w-full text-[var(--ink)] space-y-4 font-sans antialiased selection:bg-[var(--ink)] selection:text-[var(--ink-hover)] min-w-0 pb-4">
      <ApiErrorBanner error={loadError} onRetry={fetchAnalytics} />
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          PAGE HEADER: BREADCRUMBS, TITLE, ACTIONS & PRESETS
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <section className="bg-[var(--paper)] rounded-[var(--radius-panel)] border border-[var(--border)] p-4 sm:p-5 space-y-3 min-w-0">
        {/* Breadcrumb if inside category drill-down */}
        {activeCategory && (
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <LiquidButton variant="secondary"
              type="button"
              onClick={handleBackToHub}
              
            > <ArrowLeft size={13} /> <span>Back to Report Categories</span> </LiquidButton>
            <span>/</span>
            <span className="font-bold text-[var(--ink)]">{currentCategoryObj?.name}</span>
            {activeSubReport && (
              <>
                <span>/</span>
                <span className="text-[#111111] font-semibold">
                  {currentCategoryObj?.subReports.find((s) => s.id === activeSubReport)?.name}
                </span>
              </>
            )}
          </div>
        )}

        {/* Title, Subtitle and Top Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--ink)] tracking-tight tabular-nums">
              {activeCategory ? currentCategoryObj?.name : "Reports & Analytics"}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] font-medium max-w-2xl">
              {activeCategory
                ? currentCategoryObj?.description
                : "Explore business reports, financial statements, statutory GST schedules, and ledger audits."}
            </p>
          </div>

          {/* Action Buttons: Export Excel, Download PDF, Print (shown for active report) */}
          {activeCategory && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="success"
                size="sm"
                icon={FileSpreadsheet}
                onClick={handleExportExcel}
                title="Export formatted Excel (.csv)"
              >
                Export Excel
              </Button>

              <Button
                variant="danger"
                size="sm"
                icon={Download}
                loading={exportingPdf}
                disabled={exportingPdf}
                onClick={handleExportPdf}
                title="Download formal PDF report"
              >
                {exportingPdf ? "Generating..." : "Download PDF"}
              </Button>

              <Button
                variant="neutral"
                size="sm"
                icon={Printer}
                onClick={handlePrint}
                title="Print formal report"
              >
                Print
              </Button>
            </div>
          )}
        </div>

        {/* Date Filter Presets Row (shown inside active report) */}
        {activeCategory && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[var(--border)]">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)]">
              <Filter size={14} className="text-[var(--ink)]" />
              <span>Date Range:</span>
            </div>

            <div className="inline-flex p-1 rounded-full bg-white border border-[var(--border)] max-w-full overflow-x-auto scrollbar-none">
              {DATE_PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setSelectedPreset(preset.key)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    selectedPreset === preset.key
                      ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--ink)] hover:bg-[var(--paper)]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Custom Range Picker row if active */}
        {activeCategory && selectedPreset === "CUSTOM" && (
          <div className="pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[var(--text-secondary)] font-medium">From:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="px-3 py-1 text-xs bg-white border border-[var(--border)] rounded-full text-[var(--ink)] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[var(--text-secondary)] font-medium">To:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="px-3 py-1 text-xs bg-white border border-[var(--border)] rounded-full text-[var(--ink)] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <span className="text-[11px] text-[var(--text-secondary)] italic">
              Showing records from {dateRange.displayPeriod}
            </span>
          </div>
        )}
      </section>

      {/* PDF Export Feedback Alert */}
      {pdfFeedback && (
        <div
          className={`p-3.5 rounded-[var(--radius-control)] text-xs font-semibold flex items-center gap-2.5 border ${
            pdfFeedback.type === "success"
              ? "bg-[var(--slate-50)] text-[var(--ink-hover)] border-[var(--ink)]/30"
              : "bg-[var(--paper)] text-[var(--ink)] border-[#111111]/30"
          }`}
        >
          {pdfFeedback.type === "success" ? (
            <CheckCircle2 size={16} className="text-[var(--ink-hover)] shrink-0" />
          ) : (
            <AlertCircle size={16} className="text-[var(--ink)] shrink-0" />
          )}
          <span>{pdfFeedback.message}</span>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          VIEW 1: SIX CORE REPORT CATEGORIES (HUB VIEW)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {!activeCategory && (
        <section className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredCategories.map((cat) => {
              const Icon = cat.icon;
              const q = categorySearchQuery.trim().toLowerCase();
              const catMatches =
                !q ||
                cat.name.toLowerCase().includes(q) ||
                cat.description.toLowerCase().includes(q);
              const visibleSubReports = catMatches
                ? cat.subReports
                : cat.subReports.filter(
                    (sub) =>
                      sub.name.toLowerCase().includes(q) ||
                      sub.desc.toLowerCase().includes(q)
                  );
              return (
                <div
                  key={cat.id}
                  onClick={() => handleOpenCategory(cat.id)}
                  className="bg-[var(--paper)] rounded-[var(--radius-panel)] border border-[var(--border)] p-4 transition-all flex flex-col justify-between space-y-3 cursor-pointer group hover:border-[#111111]"
                >
                  <div className="space-y-2.5">
                    {/* Header: Icon & Category Name */}
                    <div className="flex items-start gap-2.5">
                      <div className="w-9 h-9 rounded-[var(--radius-control)] bg-white text-[var(--ink)] border border-[var(--border)] flex items-center justify-center shrink-0">
                        <Icon size={18} />
                      </div>
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-[var(--ink)] tabular-nums group-hover:text-[#111111] transition-colors flex items-center justify-between gap-2">
                          <span>{cat.name}</span>
                          <ArrowUpRight size={15} className="text-[var(--text-secondary)] shrink-0 group-hover:text-[#111111] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] leading-snug line-clamp-2">
                          {cat.description}
                        </p>
                      </div>
                    </div>

                    {/* Clean Report Links (no pill boxes) */}
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-0.5">
                      {visibleSubReports.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenCategory(cat.id, sub.id);
                          }}
                          className="text-left text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--brand-green-text)] hover:underline truncate cursor-pointer py-0.5"
                        >
                          {sub.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs font-bold text-[var(--ink)] group-hover:text-[#111111]">
                    <span>View Reports →</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          VIEW 2: DEDICATED CATEGORY DRILL-DOWN REPORT VIEW
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeCategory && (
        <section className="space-y-6">
          {/* 4 Category Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 min-w-0">
            {categoryKpis.map((kpi, idx) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={idx}
                  className="bg-[var(--paper)] rounded-[var(--radius-panel)] p-5 sm:p-6 border border-[var(--border)] transition-all space-y-4 relative overflow-hidden group"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-[var(--radius-control)] bg-white text-[var(--ink)] flex items-center justify-center font-bold border border-[var(--border)]">
                      <Icon size={20} />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                      {kpi.label}
                    </p>
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink)] tabular-nums tracking-tight">
                      {kpi.value}
                    </h3>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sub-Report Tabs Bar */}
          <div className="bg-[var(--paper)] rounded-[var(--radius-panel)] border border-[var(--border)] p-3 sm:p-4  flex items-center gap-2 overflow-x-auto scrollbar-none">
            {currentCategoryObj?.subReports.map((sub) => {
              const isSelected = activeSubReport === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setActiveSubReport(sub.id);
                    setCurrentPage(1);
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                      : "bg-white text-[var(--text-secondary)] hover:text-[var(--ink)] hover:bg-[var(--canvas)] border border-[var(--border)]"
                  }`}
                >
                  {sub.name}
                </button>
              );
            })}
          </div>

          {/* Interactive Category Chart */}
          <div className="bg-[var(--paper)] rounded-[var(--radius-panel)] border border-[var(--border)] p-4 sm:p-6 lg:p-7  space-y-6 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-[var(--ink)] tabular-nums">
                    {currentCategoryObj?.name} Analytics Visualization
                  </h2>
                  <span className="text-[10px] font-bold text-[var(--ink)]">
                    Live Synced
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Statistical trends and metrics for {dateRange.displayPeriod}
                </p>
              </div>
            </div>

            <div className="h-72 sm:h-80 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7EAE8" />
                  <XAxis
                    dataKey="time"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#737373", fontSize: 11, fontWeight: 500 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#737373", fontSize: 11, fontWeight: 500 }}
                    tickFormatter={(v) => `₹${v >= 100000 ? (v / 100000).toFixed(1) + "L" : (v / 1000).toFixed(0) + "k"}`}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload || !payload.length) return null;
                      return (
                        <div className="bg-[var(--paper)] text-[var(--ink)] rounded-[var(--radius-panel)] p-3 shadow-[var(--shadow-overlay)] border border-[var(--border)] text-xs space-y-1.5 min-w-[160px]">
                          <p className="font-semibold text-[var(--ink)] border-b border-[var(--border)] pb-1">{label}</p>
                          {payload.map((entry, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-3">
                              <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                                <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: entry.color }} />
                                {entry.name.charAt(0).toUpperCase() + entry.name.slice(1)}
                              </span>
                              <span className="font-semibold tabular-nums text-[var(--ink)]">
                                ₹{Number(entry.value).toLocaleString("en-IN")}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="sales"
                    name="sales"
                    fill="#138A59"
                    stroke="#138A59"
                    strokeWidth={1}
                    radius={[4, 4, 0, 0]}
                    barSize={24}
                  />
                  <Line
                    type="monotone"
                    dataKey="expenses"
                    name="expenses"
                    stroke="#737373"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={{ r: 3.5, fill: "#737373", stroke: "#FFFFFF", strokeWidth: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="profit"
                    name="profit"
                    stroke="#111111"
                    strokeWidth={2}
                    dot={{ r: 4, fill: "#111111", stroke: "#FFFFFF", strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Detailed Data Table */}
          <div className="bg-[var(--paper)] rounded-[var(--radius-panel)] border border-[var(--border)] p-4 sm:p-6 lg:p-7  space-y-5 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-bold text-[var(--ink)] tabular-nums">
                  Detailed Report Audit Table
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Displaying {filteredTableRows.length} audited line items for {dateRange.displayPeriod}
                </p>
              </div>

              {/* Table search filter */}
              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute left-3.5 top-2.5 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  value={tableSearchQuery}
                  onChange={(e) => {
                    setTableSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Filter records..."
                  className="w-full pl-9 pr-3.5 py-1.5 text-xs rounded-[var(--radius-control)] bg-white border border-[var(--border)] focus:outline-none focus:border-[#111111] text-[var(--ink)]"
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-[var(--radius-control)] border border-[var(--border)] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--canvas)] text-[var(--text-secondary)] font-bold uppercase tracking-wider text-[10px] border-b border-[var(--border)]">
                  <tr>
                    <th
                      className="py-3 px-4 cursor-pointer hover:text-[var(--ink)]"
                      onClick={() => {
                        setTableSortField("col1");
                        setTableSortAsc(!tableSortAsc);
                      }}
                    >
                      <div className="flex items-center gap-1">
                        <span>{activeCategory === "inventory" ? "Product Name" : "Reference / ID"}</span>
                        <ArrowUpDown size={11} />
                      </div>
                    </th>
                    <th className="py-3 px-4">
                      {activeCategory === "inventory" ? "Category" : "Date / Cycle"}
                    </th>
                    <th className="py-3 px-4">
                      {activeCategory === "inventory" ? "SKU Code" : "Party / Details"}
                    </th>
                    <th className="py-3 px-4">
                      {activeCategory === "inventory" ? "Available Stock" : "Method / Terms"}
                    </th>
                    <th className="py-3 px-4">Status</th>
                    <th
                      className="py-3 px-4 text-right cursor-pointer hover:text-[var(--ink)]"
                      onClick={() => {
                        setTableSortField("col7");
                        setTableSortAsc(!tableSortAsc);
                      }}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <span>{activeCategory === "inventory" ? "Valuation (₹)" : "Total Amount (₹)"}</span>
                        <ArrowUpDown size={11} />
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {paginatedRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-xs text-[var(--text-secondary)]">
                        <div className="flex flex-col items-center justify-center gap-1.5">
                          <FileText size={20} className="text-[var(--text-muted)]" />
                          <p className="font-semibold text-[var(--ink)]">No records match the active query</p>
                          <p className="text-[11px] text-[var(--text-secondary)]">Try adjusting your search filter or date range.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.map((row) => (
                      <tr key={row.id} className="hover:bg-[var(--canvas)] transition">
                        <td className="py-3.5 px-4 font-bold text-[var(--ink)]">
                          {row.col1}
                        </td>
                        <td className="py-3.5 px-4 text-[var(--text-secondary)]">{row.col2}</td>
                        <td className="py-3.5 px-4 font-medium text-[var(--ink)]">{row.col3}</td>
                        <td className="py-3.5 px-4 text-[var(--text-secondary)]">{row.col4}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold ${ row.col5 === "PAID" || row.col5 === "SETTLED" || row.col5 === "IN STOCK" || row.col5 === "RECONCILED" ? "text-[var(--ink)]" : row.col5 === "UNPAID" || row.col5 === "DUE" || row.col5 === "OVERDUE" || row.col5 === "LOW STOCK" ? "text-[var(--ink)]" : "text-[var(--ink)]" }`}
                          >
                            {row.col5}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-[var(--ink)] text-sm">
                          ₹{Number(row.col7 || 0).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs">
                <span className="text-[var(--text-secondary)]">
                  Showing {(currentPage - 1) * rowsPerPage + 1} to{" "}
                  {Math.min(currentPage * rowsPerPage, filteredTableRows.length)} of{" "}
                  {filteredTableRows.length} entries
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-full bg-white hover:bg-[var(--canvas)] border border-[var(--border)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="font-semibold text-[var(--ink)]">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-full bg-white hover:bg-[var(--canvas)] border border-[var(--border)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
