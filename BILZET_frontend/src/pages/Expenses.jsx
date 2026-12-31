import { useState, useEffect, useMemo } from "react";
import {
  Receipt,
  Plus,
  Search,
  Filter,
  Calendar,
  CreditCard,
  Trash2,
  Edit2,
  Eye,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
  FileText,
} from "lucide-react";
import LiquidButton from "../components/ui/LiquidButton";
import { expensesApi, settingsApi } from "../api";
import { useAuth } from "../store/auth";
import { apiError } from "../api/http";
import { generateExpensePdf } from "../utils/expensePdfGenerator";

const EXPENSE_CATEGORIES = [
  { id: "rent", label: "Rent & Lease" },
  { id: "electricity", label: "Electricity & Utilities" },
  { id: "salary", label: "Staff Salary & Wages" },
  { id: "transport", label: "Transport & Logistics" },
  { id: "maintenance", label: "Maintenance & Repairs" },
  { id: "marketing", label: "Marketing & Advertising" },
  { id: "inventory", label: "Stock & Inventory Supplies" },
  { id: "taxes", label: "Govt Taxes & Licenses" },
  { id: "other", label: "Other Operating Expenses" },
];

const PAYMENT_METHODS = [
  { id: "cash", label: "Cash" },
  { id: "upi", label: "UPI / QR Code" },
  { id: "card", label: "Debit / Credit Card" },
  { id: "bank_transfer", label: "Bank Transfer / NEFT" },
  { id: "credit", label: "Store Credit / Pay Later" },
];

function formatINR(amount) {
  const val = Number(amount || 0);
  return "₹" + val.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function Expenses() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("ALL");
  const [customFromDate, setCustomFromDate] = useState("");
  const [customToDate, setCustomToDate] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingExpense, setViewingExpense] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Store Configuration for branding
  const [shopSettings, setShopSettings] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("bilzet_active_store") || "null");
      return stored || { shopName: "BILZET Retail Store" };
    } catch (_) {
      return { shopName: "BILZET Retail Store" };
    }
  });

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    category: "rent",
    amount: "",
    paymentMethod: "cash",
    date: new Date().toISOString().split("T")[0],
    description: "",
  });

  const [formErrors, setFormErrors] = useState({});

  const canManage = useMemo(() => {
    const role = (user?.role || "").toUpperCase();
    return ["ADMIN", "MANAGER", "SUPER_ADMIN", "OWNER"].includes(role) || user?.isOwner;
  }, [user]);

  const loadExpenses = async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      else setRefreshing(true);
      setError("");

      const res = await expensesApi.list({ limit: 500 });
      const list =
        res?.data?.expenses ||
        res?.expenses ||
        (Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
      setExpenses(list);
    } catch (err) {
      console.error("Failed to load expenses:", err);
      setError(apiError(err) || "Failed to load expenses. Please check your connection.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadExpenses();

    // Fetch shop settings as metadata fallback
    settingsApi.get()
      .then((data) => {
        if (data) {
          setShopSettings((prev) => ({ ...prev, ...data }));
        }
      })
      .catch(() => {});

    // Listen for store switch
    const handleStoreChange = () => {
      try {
        const stored = JSON.parse(localStorage.getItem("bilzet_active_store") || "null");
        if (stored) setShopSettings(stored);
        loadExpenses(true);
      } catch (_) {}
    };

    window.addEventListener("bilzet:store-changed", handleStoreChange);
    return () => window.removeEventListener("bilzet:store-changed", handleStoreChange);
  }, []);

  const validateForm = () => {
    const errs = {};
    if (!formData.title.trim()) {
      errs.title = "Expense title or payee name is required.";
    }
    const amt = parseFloat(formData.amount);
    if (!formData.amount || isNaN(amt) || amt <= 0) {
      errs.amount = "Enter a valid expense amount greater than 0.";
    }
    if (!formData.category) {
      errs.category = "Please select an expense category.";
    }
    if (!formData.date) {
      errs.date = "Expense date is required.";
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleOpenAddModal = () => {
    setEditingExpense(null);
    setFormData({
      title: "",
      category: "rent",
      amount: "",
      paymentMethod: "cash",
      date: new Date().toISOString().split("T")[0],
      description: "",
    });
    setFormErrors({});
    setError("");
    setSuccessMsg("");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (exp) => {
    setEditingExpense(exp);
    setFormData({
      title: exp.title || "",
      category: exp.category || "rent",
      amount: String(exp.amount || ""),
      paymentMethod: exp.paymentMethod ? exp.paymentMethod.toLowerCase() : "cash",
      date: exp.date ? new Date(exp.date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
      description: exp.description || exp.note || "",
    });
    setFormErrors({});
    setError("");
    setSuccessMsg("");
    setIsModalOpen(true);
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!validateForm()) return;

    setSubmitting(true);
    setError("");
    setSuccessMsg("");

    try {
      const payload = {
        title: formData.title.trim(),
        category: formData.category,
        amount: parseFloat(formData.amount),
        paymentMethod: formData.paymentMethod,
        date: new Date(formData.date).toISOString(),
        description: formData.description.trim(),
        note: formData.description.trim(),
      };

      if (editingExpense) {
        const id = editingExpense.id || editingExpense._id;
        await expensesApi.update(id, payload);
        setSuccessMsg(`Expense "${formData.title}" updated successfully!`);
      } else {
        await expensesApi.create(payload);
        setSuccessMsg(`Expense "${formData.title}" of ${formatINR(formData.amount)} recorded successfully!`);
      }

      setIsModalOpen(false);
      setEditingExpense(null);
      setFormData({
        title: "",
        category: "rent",
        amount: "",
        paymentMethod: "cash",
        date: new Date().toISOString().split("T")[0],
        description: "",
      });
      setFormErrors({});

      // Reload list and notify dashboard
      await loadExpenses(true);
      window.dispatchEvent(new CustomEvent("bilzet:expense_updated"));
    } catch (err) {
      console.error("Error saving expense:", err);
      setError(apiError(err) || "Failed to save expense. Please verify all details.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const id = deleteTarget.id || deleteTarget._id;
    const title = deleteTarget.title;

    try {
      await expensesApi.remove(id);
      setExpenses((prev) => prev.filter((item) => (item.id || item._id) !== id));
      setSuccessMsg(`Expense "${title}" deleted successfully.`);
      setDeleteTarget(null);
      window.dispatchEvent(new CustomEvent("bilzet:expense_updated"));
    } catch (err) {
      setError(apiError(err) || "Failed to delete expense.");
    } finally {
      setDeleting(false);
    }
  };

  // Filtered expenses
  const filteredExpenses = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    const startOfWeek = new Date(now);
    const day = now.getDay();
    startOfWeek.setDate(now.getDate() + (day === 0 ? -6 : 1) - day);
    startOfWeek.setHours(0, 0, 0, 0);

    return expenses.filter((item) => {
      const matchesCategory =
        selectedCategory === "ALL" ||
        item.category?.toLowerCase() === selectedCategory.toLowerCase();

      const term = search.toLowerCase().trim();
      const matchesSearch =
        !term ||
        item.title?.toLowerCase().includes(term) ||
        item.category?.toLowerCase().includes(term) ||
        item.description?.toLowerCase().includes(term) ||
        item.note?.toLowerCase().includes(term) ||
        String(item.amount).includes(term);

      let matchesDate = true;
      const rawDate = item.date || item.createdAt;
      if (dateFilter !== "ALL" && rawDate) {
        const expDate = new Date(rawDate);
        const expDayStr = rawDate.split("T")[0];
        if (dateFilter === "TODAY") {
          matchesDate = expDayStr === todayStr;
        } else if (dateFilter === "THIS_WEEK") {
          matchesDate = !Number.isNaN(expDate.getTime()) && expDate >= startOfWeek;
        } else if (dateFilter === "THIS_MONTH") {
          matchesDate =
            !Number.isNaN(expDate.getTime()) &&
            expDate.getMonth() === now.getMonth() &&
            expDate.getFullYear() === now.getFullYear();
        } else if (dateFilter === "CUSTOM") {
          if (customFromDate) {
            const from = new Date(customFromDate);
            from.setHours(0, 0, 0, 0);
            if (expDate < from) matchesDate = false;
          }
          if (customToDate) {
            const to = new Date(customToDate);
            to.setHours(23, 59, 59, 999);
            if (expDate > to) matchesDate = false;
          }
        }
      }

      return matchesCategory && matchesSearch && matchesDate;
    });
  }, [expenses, selectedCategory, search, dateFilter, customFromDate, customToDate]);

  // Statistics
  const stats = useMemo(() => {
    const total = expenses.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
    const count = expenses.length;

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const thisMonthTotal = expenses.reduce((acc, curr) => {
      const d = new Date(curr.date || curr.createdAt);
      if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
        return acc + (Number(curr.amount) || 0);
      }
      return acc;
    }, 0);

    const todayStr = now.toISOString().split("T")[0];
    const todayTotal = expenses.reduce((acc, curr) => {
      const d = (curr.date || curr.createdAt || "").split("T")[0];
      if (d === todayStr) {
        return acc + (Number(curr.amount) || 0);
      }
      return acc;
    }, 0);

    return { total, count, thisMonthTotal, todayTotal };
  }, [expenses]);

  // PDF Export Action
  const handleExportPdf = () => {
    if (filteredExpenses.length === 0) {
      setError("No matching expenses available to export.");
      return;
    }

    setExportingPdf(true);
    setError("");

    try {
      const catObj = EXPENSE_CATEGORIES.find(
        (c) => c.id.toLowerCase() === selectedCategory.toLowerCase()
      );
      const categoryLabel = catObj ? catObj.label : "All Categories";

      const { fileName } = generateExpensePdf({
        expenses: filteredExpenses,
        shopSettings,
        selectedCategory,
        categoryLabel,
        searchQuery: search.trim(),
        autoDownload: true,
      });

      setSuccessMsg(`Expense report "${fileName}" downloaded successfully!`);
    } catch (err) {
      console.error("PDF Export error:", err);
      setError("Failed to generate PDF. Please try again.");
    } finally {
      setExportingPdf(false);
    }
  };

  const hasActiveFilters =
    search.trim() !== "" || selectedCategory !== "ALL" || dateFilter !== "ALL";

  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("ALL");
    setDateFilter("ALL");
    setCustomFromDate("");
    setCustomToDate("");
  };

  return (
    <div className="w-full space-y-4 pb-6 fade-up text-[var(--text-heading)]">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--surface)] px-5 py-4 rounded-[var(--radius-panel)] border border-[var(--border)]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-heading)] tracking-tight font-heading">
            Business Expenses
          </h1>
          <p className="text-xs text-[var(--text-secondary)] font-medium mt-0.5">
            Track business expenses, categorize payouts, and export expense reports.
          </p>
        </div>

        {/* Action Buttons: Export PDF & Add Expense */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          <LiquidButton
            variant="secondary"
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf || loading || filteredExpenses.length === 0}
            title="Download PDF report of current expenses"
          >
            {exportingPdf ? (
              <Loader2 size={13} className="animate-spin text-[var(--text-heading)]" />
            ) : (
              <Download size={13} className="text-[var(--text-secondary)]" />
            )}
            <span>Export PDF</span>
          </LiquidButton>

          {canManage && (
            <LiquidButton variant="primary" type="button" onClick={handleOpenAddModal}>
              <Plus size={14} strokeWidth={2.5} />
              <span>Add Expense</span>
            </LiquidButton>
          )}
        </div>
      </div>

      {/* â”€â”€ Status Messages â”€â”€ */}
      {error && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[#111111]/30 text-[var(--text-heading)] text-xs animate-in fade-in">
          <AlertCircle size={15} className="shrink-0 text-[var(--text-heading)]" />
          <span className="font-semibold flex-1">{error}</span>
          <button onClick={() => setError("")} className="text-[var(--text-heading)] hover:opacity-80 cursor-pointer mr-2">
            <X size={14} />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-[var(--radius-control)] bg-[var(--slate-50)] border border-[var(--ink)]/30 text-[var(--brand-green-hover)] text-xs animate-in fade-in">
          <CheckCircle2 size={15} className="shrink-0 text-[var(--brand-green-hover)]" />
          <span className="font-semibold flex-1">{successMsg}</span>
          <button onClick={() => setSuccessMsg("")} className="text-[var(--brand-green-hover)] hover:opacity-80 cursor-pointer mr-2">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Summary Metrics (4 Compact Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* 1. Total Expenses */}
        <div className="bg-[var(--surface)] p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[var(--text-secondary)] mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Expenses</span>
            <div className="w-7 h-7 rounded-full bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] flex items-center justify-center">
              <Receipt size={13} />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-[var(--text-heading)] font-mono tracking-tight tabular-nums">
            {formatINR(stats.total)}
          </div>
        </div>

        {/* 2. This Month */}
        <div className="bg-[var(--surface)] p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[var(--text-secondary)] mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">This Month</span>
            <div className="w-7 h-7 rounded-full bg-[var(--canvas)] text-[var(--text-heading)] flex items-center justify-center">
              <Calendar size={13} />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-[var(--text-heading)] font-mono tracking-tight tabular-nums">
            {formatINR(stats.thisMonthTotal)}
          </div>
        </div>

        {/* 3. Today's Expenses */}
        <div className="bg-[var(--surface)] p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[var(--text-secondary)] mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">Today's Expenses</span>
            <div className="w-7 h-7 rounded-full bg-[var(--canvas)] text-[var(--text-heading)] flex items-center justify-center">
              <CreditCard size={13} />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-[var(--text-heading)] font-mono tracking-tight tabular-nums">
            {formatINR(stats.todayTotal)}
          </div>
        </div>

        {/* 4. Total Entries */}
        <div className="bg-[var(--surface)] p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[var(--text-secondary)] mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Entries</span>
            <div className="w-7 h-7 rounded-full bg-[var(--canvas)] text-[var(--text-heading)] flex items-center justify-center">
              <FileText size={13} />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-[var(--text-heading)] font-mono tracking-tight tabular-nums">
            {stats.count}
          </div>
        </div>
      </div>

      {/* Table Card & Filters */}
      <div className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
        {/* Simple Filter Row */}
        <div className="p-3.5 border-b border-[var(--border)] space-y-2.5 bg-[var(--canvas)]">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              {/* Search by title or amount */}
              <div className="relative min-w-44 max-w-xs flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title or amount..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] outline-none focus:border-[var(--ink)] transition"
                />
              </div>

              {/* Category Dropdown */}
              <div className="flex items-center gap-1.5">
                <Filter size={13} className="text-[var(--text-secondary)] shrink-0" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-xs font-medium text-[var(--text-heading)] cursor-pointer outline-none focus:border-[var(--ink)] transition"
                >
                  <option value="ALL">All Categories</option>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date Range Filter */}
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-3 py-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-xs font-medium text-[var(--text-heading)] cursor-pointer outline-none focus:border-[var(--ink)] transition"
              >
                <option value="ALL">All Dates</option>
                <option value="TODAY">Today</option>
                <option value="THIS_WEEK">This Week</option>
                <option value="THIS_MONTH">This Month</option>
                <option value="CUSTOM">Custom Range</option>
              </select>

              {/* Clear Filter Action */}
              {hasActiveFilters && (
                <LiquidButton variant="secondary" type="button" onClick={clearFilters}>
                  <X size={12} />
                  <span>Clear</span>
                </LiquidButton>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)] font-medium">
                {filteredExpenses.length} of {expenses.length}
              </span>
              <LiquidButton
                variant="secondary"
                type="button"
                onClick={handleExportPdf}
                disabled={exportingPdf || loading || filteredExpenses.length === 0}
              >
                <Download size={12} />
                <span>Export PDF</span>
              </LiquidButton>
            </div>
          </div>

          {dateFilter === "CUSTOM" && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border)] text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--text-secondary)]">From:</span>
                <input
                  type="date"
                  value={customFromDate}
                  onChange={(e) => setCustomFromDate(e.target.value)}
                  className="px-2.5 py-1 bg-white border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-heading)] outline-none focus:border-[var(--ink)]"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--text-secondary)]">To:</span>
                <input
                  type="date"
                  value={customToDate}
                  onChange={(e) => setCustomToDate(e.target.value)}
                  className="px-2.5 py-1 bg-white border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-heading)] outline-none focus:border-[var(--ink)]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Expenses Table */}
        {loading ? (
          <div className="py-10 flex flex-col items-center justify-center text-[var(--text-secondary)] gap-2">
            <Loader2 size={20} className="animate-spin text-[var(--text-heading)]" />
            <p className="text-xs font-medium">Loading business expenses…</p>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="py-8 text-center text-[var(--text-secondary)] px-4">
            <p className="text-sm font-semibold text-[var(--text-heading)]">No expenses found</p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {hasActiveFilters
                ? "Try clearing your search, category, or date filters."
                : "Record an expense to start tracking your business spending."}
            </p>
            {hasActiveFilters ? (
              <LiquidButton variant="secondary" type="button" onClick={clearFilters} className="mt-3">
                Clear Filters
              </LiquidButton>
            ) : canManage ? (
              <LiquidButton variant="primary" type="button" onClick={handleOpenAddModal} className="mt-3">
                <Plus size={13} />
                <span>Add Expense</span>
              </LiquidButton>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--canvas)] border-b border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                  <th className="py-2.5 px-3.5">Expense Title</th>
                  <th className="py-2.5 px-3.5 text-right">Amount</th>
                  <th className="py-2.5 px-3.5">Category</th>
                  <th className="py-2.5 px-3.5">Date</th>
                  <th className="py-2.5 px-3.5">Payment Mode</th>
                  <th className="py-2.5 px-3.5">Notes</th>
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredExpenses.map((exp) => {
                  const id = exp.id || exp._id;
                  const dateStr = exp.date
                    ? new Date(exp.date).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "—";

                  const catObj = EXPENSE_CATEGORIES.find(
                    (c) => c.id.toLowerCase() === exp.category?.toLowerCase()
                  );
                  const catLabel = catObj?.label || exp.category || "General";
                  const notesText = exp.description || exp.note || "—";

                  return (
                    <tr key={id} className="hover:bg-[var(--canvas)]/70 transition">
                      <td className="py-2.5 px-3.5 font-semibold text-[var(--text-heading)]">
                        {exp.title}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-[var(--text-heading)] tabular-nums whitespace-nowrap">
                        {formatINR(exp.amount)}
                      </td>
                      <td className="py-2.5 px-3.5 text-[var(--text-secondary)]">
                        {catLabel}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                        {dateStr}
                      </td>
                      <td className="py-2.5 px-3.5 text-[var(--text-secondary)] capitalize">
                        {String(exp.paymentMethod || "Cash").replace(/_/g, " ")}
                      </td>
                      <td className="py-2.5 px-3.5 text-[var(--text-secondary)] max-w-[180px] truncate" title={notesText}>
                        {notesText}
                      </td>
                      <td className="py-2 px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingExpense(exp)}
                            className="p-1.5 rounded-md hover:bg-[var(--canvas)] text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition cursor-pointer"
                            title="View expense"
                          >
                            <Eye size={13} />
                          </button>
                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(exp)}
                                className="p-1.5 rounded-md hover:bg-[var(--canvas)] text-[var(--text-secondary)] hover:text-[var(--brand-green-text)] transition cursor-pointer"
                                title="Edit expense"
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(exp)}
                                className="p-1.5 rounded-md hover:bg-[var(--canvas)] text-[var(--text-secondary)] hover:text-[#DC2626] transition cursor-pointer"
                                title="Delete expense"
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* â”€â”€ CREATE / EDIT EXPENSE MODAL â”€â”€ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/75 backdrop-blur-xs animate-in fade-in">
          <div
            className="fixed inset-0"
            onClick={() => !submitting && setIsModalOpen(false)}
          />
          <div className="relative bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 sm:p-7 space-y-4 z-10 animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-[var(--border)]">
              <div>
                <h2 className="text-base font-bold text-[var(--text-heading)] leading-tight font-heading">
                  {editingExpense ? "Edit Expense" : "Add Expense"}
                </h2>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--slate-600)] hover:bg-[var(--canvas)] transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Error display inside modal */}
            {error && (
              <div className="p-3 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[#111111]/30 text-[var(--text-heading)] text-xs flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSaveExpense} className="space-y-4 text-xs">
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                  Expense Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Shop Rent October, Electricity Bill, Staff Salary"
                  className={`w-full px-4 py-2.5 bg-white border rounded-full text-[var(--text-heading)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--ink)] transition ${
                    formErrors.title ? "border-[#111111] bg-[var(--surface)]/20" : "border-[var(--border)]"
                  }`}
                />
                {formErrors.title && (
                  <p className="text-[11px] text-[var(--text-heading)] font-medium mt-1">{formErrors.title}</p>
                )}
              </div>

              {/* Category & Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-heading)] outline-none focus:border-[var(--ink)] transition cursor-pointer font-medium"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                    Amount (₹) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] font-medium">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      placeholder="0.00"
                      className={`w-full pl-8 pr-4 py-2.5 bg-white border rounded-full text-[var(--text-heading)] font-semibold outline-none focus:border-[var(--ink)] transition ${
                        formErrors.amount ? "border-[#111111] bg-[var(--surface)]/20" : "border-[var(--border)]"
                      }`}
                    />
                  </div>
                  {formErrors.amount && (
                    <p className="text-[11px] text-[var(--text-heading)] font-medium mt-1">{formErrors.amount}</p>
                  )}
                </div>
              </div>

              {/* Payment Method & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                    Payment Mode *
                  </label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-heading)] outline-none focus:border-[var(--ink)] transition cursor-pointer font-medium"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm.id} value={pm.id}>
                        {pm.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-heading)] outline-none focus:border-[var(--ink)] transition cursor-pointer font-medium"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Additional remarks, invoice number, or voucher reference…"
                  className="w-full px-4 py-2.5 bg-white border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-heading)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--ink)] transition font-medium"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-[var(--border)] flex items-center justify-end gap-2.5">
                <LiquidButton variant="secondary"
                  type="button"
                  disabled={submitting}
                  onClick={() => setIsModalOpen(false)}
                  
                > Cancel </LiquidButton>
                <LiquidButton variant="primary"
                  type="submit"
                  disabled={submitting}
                  className="disabled:opacity-50 disabled:cursor-not-allowed"
                > {submitting ? ( <> <Loader2 size={13} className="animate-spin " /> <span>Saving…</span> </> ) : ( <span>{editingExpense ? "Update Expense" : "Save Expense"}</span> )} </LiquidButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW EXPENSE MODAL */}
      {viewingExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/75 backdrop-blur-xs animate-in fade-in">
          <div className="fixed inset-0" onClick={() => setViewingExpense(null)} />
          <div className="relative bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] shadow-2xl max-w-md w-full p-6 space-y-4 z-10 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <h3 className="text-base font-bold text-[var(--text-heading)] font-heading">
                Expense Details
              </h3>
              <button
                type="button"
                onClick={() => setViewingExpense(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--canvas)] transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Expense Title</span>
                <span className="font-semibold text-[var(--text-heading)]">{viewingExpense.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Amount</span>
                <span className="font-mono font-bold text-[var(--text-heading)]">{formatINR(viewingExpense.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Category</span>
                <span className="font-medium text-[var(--text-heading)]">
                  {EXPENSE_CATEGORIES.find((c) => c.id.toLowerCase() === viewingExpense.category?.toLowerCase())?.label || viewingExpense.category}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Date</span>
                <span className="font-mono text-[var(--text-heading)]">
                  {viewingExpense.date ? new Date(viewingExpense.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Payment Mode</span>
                <span className="capitalize text-[var(--text-heading)]">
                  {String(viewingExpense.paymentMethod || "Cash").replace(/_/g, " ")}
                </span>
              </div>
              {(viewingExpense.description || viewingExpense.note) && (
                <div className="pt-2 border-t border-[var(--border)]">
                  <span className="text-[var(--text-secondary)] block mb-1">Notes</span>
                  <p className="text-[var(--text-heading)]">{viewingExpense.description || viewingExpense.note}</p>
                </div>
              )}
            </div>
            <div className="flex justify-end pt-2 border-t border-[var(--border)]">
              <LiquidButton variant="secondary" type="button" onClick={() => setViewingExpense(null)}>
                Close
              </LiquidButton>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/75 backdrop-blur-xs animate-in fade-in">
          <div
            className="fixed inset-0"
            onClick={() => !deleting && setDeleteTarget(null)}
          />
          <div className="relative bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] shadow-2xl max-w-sm w-full p-6 space-y-4 z-10 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--surface)] text-[var(--text-heading)] border border-[#111111]/30 flex items-center justify-center shrink-0">
                <Trash2 size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--text-heading)] font-heading">Delete Expense</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">This action cannot be undone.</p>
              </div>
            </div>

            <div className="p-3.5 bg-[var(--canvas)] rounded-[var(--radius-control)] border border-[var(--border)] text-xs space-y-1.5">
              <div className="font-semibold text-[var(--text-heading)]">{deleteTarget.title}</div>
              <div className="text-[var(--text-secondary)] flex items-center justify-between">
                <span>Amount: <strong className="text-[var(--text-heading)] font-mono">{formatINR(deleteTarget.amount)}</strong></span>
                <span>Date: {deleteTarget.date ? new Date(deleteTarget.date).toLocaleDateString("en-IN") : "—"}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <LiquidButton variant="secondary"
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                
              > Cancel </LiquidButton>
              <LiquidButton variant="danger"
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                
              > {deleting ? ( <> <Loader2 size={13} className="animate-spin" /> <span>Deleting…</span> </> ) : ( <span>Delete</span> )} </LiquidButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
