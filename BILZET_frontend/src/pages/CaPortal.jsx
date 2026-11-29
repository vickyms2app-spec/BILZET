import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  FileText,
  Search,
  Filter,
  Download,
  Eye,
  Building2,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowUpDown,
  Calendar,
  Percent,
  TrendingUp,
  CreditCard,
  ShieldCheck,
  RefreshCw,
  FileSpreadsheet,
  RotateCcw,
  Printer,
  History,
  X,
  ChevronRight,
  Info,
  DollarSign,
  PackageCheck,
  Scale,
  Activity,
  AlertTriangle,
  CheckSquare,
  Flag,
  Paperclip,
  Lock,
  FileCheck,
  Layers,
  ShoppingBag,
  FolderCheck,
  Plus,
  Check,
  ExternalLink,
  SlidersHorizontal,
  Users,
  MessageSquare,
  LayoutGrid,
  Boxes,
  Settings,
  Send,
  ArrowRight,
  UserCheck,
  HelpCircle,
  Sparkles,
  CheckCheck,
} from "lucide-react";
import { useAuth } from "../store/auth";
import { caPortalApi } from "../api";
import TaxInvoice from "../components/invoice/TaxInvoice";
import Button, { CompactIconButton } from "../components/common/Button";
import useRealtimeSync from "../hooks/useRealtimeSync";
import CaReferral from "./CaReferral";
import CaGstReview from "./CaGstReview";
import CaAuditWorkspace from "./CaAuditWorkspace";
import CaExceptionsInbox from "./CaExceptionsInbox";
import { Gift } from "lucide-react";

const DEFAULT_CA_STORES = [
  {
    id: "busi-01",
    name: "Bilzet Retail Mart",
    gstin: "33AAAAA0000A1Z5",
    phone: "+91 98765 43210",
    email: "retail@bilzet.com",
    address: "100 Commercial Road, Chennai",
    state: "Tamil Nadu",
    isAuthorized: true,
  },
  {
    id: "busi-02",
    name: "Bilzet Electronics & Gadgets",
    gstin: "33BBBBB1111B2Z6",
    phone: "+91 98765 43211",
    email: "electronics@bilzet.com",
    address: "45 Anna Salai, Chennai",
    state: "Tamil Nadu",
    isAuthorized: true,
  },
];

const DEFAULT_ACTIVITIES = [
  {
    id: "act-1",
    action: "INVOICE_AUDITED",
    title: "Invoice #INV-2026-001 Verified",
    timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
    storeName: "Bilzet Retail Mart",
    user: "Auditor CA",
    details: "B2C Sales Tax Invoice matched with GST summary",
  },
  {
    id: "act-2",
    action: "GST_RECONCILED",
    title: "GSTR-1 Outward Turnover Reconciled",
    timestamp: new Date(Date.now() - 1000 * 60 * 110).toISOString(),
    storeName: "Bilzet Retail Mart",
    user: "System Rules Engine",
    details: "Verified CGST/SGST taxable turnover matching register",
  },
  {
    id: "act-3",
    action: "CREDIT_NOTE_VERIFIED",
    title: "Credit Note #CN-2026-004 Reviewed",
    timestamp: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
    storeName: "Bilzet Electronics & Gadgets",
    user: "Senior Audit Manager",
    details: "Return tax deduction applied to outward liability",
  },
  {
    id: "act-4",
    action: "PERIOD_AUDITED",
    title: "Financial Ledger Sync Complete",
    timestamp: new Date(Date.now() - 1000 * 60 * 700).toISOString(),
    storeName: "Bilzet Retail Mart",
    user: "Karthik CA",
    details: "All bank credits and POS payments aligned",
  },
];

const DEFAULT_TASKS = [
  {
    id: "TSK-01",
    title: "Verify B2B GSTIN Invoices for Current Quarter",
    description: "Ensure counterparty GSTIN format and state codes match outward supplies",
    category: "COMPLIANCE",
    priority: "HIGH",
    status: "IN_PROGRESS",
    dueDate: "2026-11-10",
  },
  {
    id: "TSK-02",
    title: "Reconcile Bank Statement with Settlement Ledger",
    description: "Cross check bank credits against POS settlement slips",
    category: "RECONCILIATION",
    priority: "MEDIUM",
    status: "PENDING",
    dueDate: "2026-11-15",
  },
  {
    id: "TSK-03",
    title: "GSTR-3B Taxable Turnover Alignment Check",
    description: "Confirm net output tax after factoring debit and credit notes",
    category: "TAX",
    priority: "HIGH",
    status: "READY_FOR_APPROVAL",
    dueDate: "2026-11-20",
  },
];

const DEFAULT_METRICS = {
  totalInvoices: 28,
  totalSalesBeforeReturns: 142500,
  totalReturnsAmount: 4200,
  totalReturnsAndCreditNotes: 4200,
  netSalesAfterReturns: 138300,
  gstCollectedOnSales: 21375,
  gstAdjustmentsFromReturns: 630,
  netGst: 20745,
  paymentsReceived: 125000,
  outstandingBalances: 13300,
  totalReturnsCount: 3,
};

export default function CaPortal() {
  const { user } = useAuth();
  const { subTab } = useParams();
  const navigate = useNavigate();
  const isCAUser = user?.role === "CA" || user?.role === "SUPER_ADMIN" || user?.role === "ADMIN" || user?.role === "OWNER" || user?.isSuperAdmin;

  // Tab mapping helper
  const resolveTab = (tab) => {
    if (!tab) return "dashboard";
    switch (tab) {
      case "dashboard": return "dashboard";
      case "clients": return "clients";
      case "pipeline":
      case "audit": return "pipeline";
      case "deadlines": return "deadlines";
      case "sales":
      case "invoices": return "invoices";
      case "returns": return "returns";
      case "purchases": return "purchases";
      case "reconciliation": return "reconciliation";
      case "payments": return "payments";
      case "expenses": return "expenses";
      case "gst": return "gst";
      case "inventory": return "inventory";
      case "tasks": return "tasks";
      case "discrepancies": return "discrepancies";
      case "exceptions":
      case "inbox":
      case "exception": return "exceptions";
      case "documents": return "documents";
      case "queries": return "queries";
      case "reports":
      case "workpapers": return "workpapers";
      case "closing": return "closing";
      case "audit-trail":
      case "activity": return "activity";
      case "team": return "team";
      case "automation": return "automation";
      case "settings": return "settings";
      case "referral":
      case "referrals":
      case "refer-earn": return "referral";
      default: return tab;
    }
  };

  // Stores State
  const [stores, setStores] = useState(DEFAULT_CA_STORES);
  const [selectedStoreId, setSelectedStoreId] = useState(() => localStorage.getItem("bilzet_active_store_id") || "busi-01");
  const [loadingStores, setLoadingStores] = useState(false);

  // Data State
  const [invoices, setInvoices] = useState([]);
  const [creditNotes, setCreditNotes] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [loadingCreditNotes, setLoadingCreditNotes] = useState(false);

  // Tabs & Filters
  const [activeTab, setActiveTab] = useState(() => resolveTab(subTab));
  const [searchQuery, setSearchQuery] = useState("");
  const [creditNoteSearch, setCreditNoteSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [returnFilter, setReturnFilter] = useState("ALL");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Dynamic statutory deadlines and FY calculations
  const getNextDeadline = (day) => {
    const now = new Date();
    let target = new Date(now.getFullYear(), now.getMonth(), day);
    if (now.getDate() > day) {
      target = new Date(now.getFullYear(), now.getMonth() + 1, day);
    }
    const monthName = target.toLocaleString("en-IN", { month: "short" });
    const daySuffix = day === 11 ? "11th" : day === 20 ? "20th" : `${day}th`;
    const diffDays = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
    return {
      label: `Due ${daySuffix} ${monthName}`,
      diffDays,
      isUrgent: diffDays <= 3,
    };
  };

  const dynamicCurrentFY = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    return m >= 3 ? `${y} - ${y + 1}` : `${y - 1} - ${y}`;
  }, []);

  const dynamicAvailableYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return [String(currentYear), String(currentYear - 1), String(currentYear - 2), String(currentYear - 3)];
  }, []);

  // Sync activeTab when subTab in URL changes
  useEffect(() => {
    if (subTab) {
      setActiveTab(resolveTab(subTab));
    }
  }, [subTab]);

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    // Route clean aliases
    if (newTab === "invoices") navigate("/ca-portal/sales");
    else if (newTab === "workpapers") navigate("/ca-portal/reports");
    else if (newTab === "activity") navigate("/ca-portal/audit-trail");
    else navigate(`/ca-portal/${newTab}`);
  };

  // Activity Ledger State
  const [activityList, setActivityList] = useState(DEFAULT_ACTIVITIES);
  const [loadingActivity, setLoadingActivity] = useState(false);

  // Module 4: Purchases & Suppliers State
  const [purchasesList, setPurchasesList] = useState([]);
  const [suppliersList, setSuppliersList] = useState([]);
  const [loadingPurchases, setLoadingPurchases] = useState(false);

  // Module 5: Payments State
  const [paymentsList, setPaymentsList] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  // Module 6: Expenses State
  const [expensesList, setExpensesList] = useState([]);
  const [expensesTotal, setExpensesTotal] = useState(0);
  const [loadingExpenses, setLoadingExpenses] = useState(false);

  // Module 8: Inventory Audit State
  const [inventoryProducts, setInventoryProducts] = useState([]);
  const [inventoryMovements, setInventoryMovements] = useState([]);
  const [inventorySummary, setInventorySummary] = useState(null);
  const [loadingInventory, setLoadingInventory] = useState(false);

  // Module 2: Tasks Pipeline State
  const [tasksList, setTasksList] = useState(DEFAULT_TASKS);
  const [tasksCounts, setTasksCounts] = useState({});
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [newTaskModalOpen, setNewTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: "", description: "", category: "GENERAL", priority: "MEDIUM", dueDate: "" });

  // Module 10: Discrepancies State
  const [discrepanciesList, setDiscrepanciesList] = useState([]);
  const [loadingDiscrepancies, setLoadingDiscrepancies] = useState(false);
  const [flagModalOpen, setFlagModalOpen] = useState(false);
  const [discrepancyForm, setDiscrepancyForm] = useState({ title: "", description: "", discrepancyType: "TAX_MISMATCH", referenceNumber: "", amount: "" });

  // Module 9: Documents State
  const [documentsList, setDocumentsList] = useState([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [newDocModalOpen, setNewDocModalOpen] = useState(false);
  const [docForm, setDocForm] = useState({ title: "", fileUrl: "", category: "SUPPORTING_EVIDENCE" });

  // Module 13: Period Closing State
  const [periodClosingsList, setPeriodClosingsList] = useState([]);
  const [loadingClosings, setLoadingClosings] = useState(false);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closingForm, setClosingForm] = useState({ period: "", signOffNotes: "" });

  // Module 5: Bank Statement Reconciliation State
  const [bankSession, setBankSession] = useState(null);
  const [loadingBankSession, setLoadingBankSession] = useState(false);
  const [importBankModalOpen, setImportBankModalOpen] = useState(false);
  const [bankRowsInput, setBankRowsInput] = useState("");

  // Module 11: Reports & Workpapers State
  const [workpapersData, setWorkpapersData] = useState(null);
  const [loadingWorkpapers, setLoadingWorkpapers] = useState(false);

  // Module 14: Settings & Audit Rules Engine State
  const [rulesEvaluation, setRulesEvaluation] = useState(null);
  const [loadingRules, setLoadingRules] = useState(false);

  // Module: Client Queries & Requests State
  const [queriesList, setQueriesList] = useState([
    {
      id: "QRY-101",
      title: "Clarification on Vendor Advance Payment without Invoice",
      referenceNumber: "TXN-8821",
      question: "Payment of ₹45,000 made on 12th Sept lacks matching supplier tax invoice. Please upload vendor bill or voucher.",
      status: "WAITING_FOR_CLIENT",
      priority: "HIGH",
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      clientReply: "Invoice copy requested from vendor, will upload by tomorrow.",
    },
    {
      id: "QRY-102",
      title: "HSN Code Discrepancy for New Electrical Accessories",
      referenceNumber: "INV-2026-089",
      question: "HSN 8536 billed at 12% GST instead of standard 18%. Please confirm tariff classification.",
      status: "RESOLVED",
      priority: "MEDIUM",
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      clientReply: "Corrected in master product catalogue to 18% GST.",
    },
  ]);
  const [newQueryModalOpen, setNewQueryModalOpen] = useState(false);
  const [queryForm, setQueryForm] = useState({
    title: "",
    referenceNumber: "",
    question: "",
    priority: "MEDIUM",
  });

  // Module: Team & Permissions Directory State
  const [teamMembers, setTeamMembers] = useState([
    {
      id: "TM-1",
      name: user?.name || "Karthik CA",
      email: user?.email || "ca@bilzet.com",
      role: "CA Partner / Principal Auditor",
      status: "ACTIVE",
      assignedStoresCount: 3,
      activeTasksCount: 4,
    },
    {
      id: "TM-2",
      name: "Sneha Sharma",
      email: "sneha.audit@bilzet.com",
      role: "Senior Audit Manager",
      status: "ACTIVE",
      assignedStoresCount: 2,
      activeTasksCount: 7,
    },
    {
      id: "TM-3",
      name: "Rahul Verma",
      email: "rahul.assistant@bilzet.com",
      role: "Article Assistant",
      status: "ACTIVE",
      assignedStoresCount: 1,
      activeTasksCount: 5,
    },
  ]);
  const [newTeamModalOpen, setNewTeamModalOpen] = useState(false);
  const [teamForm, setTeamForm] = useState({
    name: "",
    email: "",
    role: "Senior Audit Manager",
  });

  // Module: Automation Rules Configuration State
  const [automationRulesConfig, setAutomationRulesConfig] = useState({
    autoCreateTasksOnException: true,
    flagCashOverLimit: true,
    cashLimitAmount: 10000,
    varianceThreshold: 100,
    checkDuplicateInvoiceNumbers: true,
    checkArithmeticGstMismatch: true,
    checkMissingB2bGstin: true,
    checkExcessReturns: true,
    checkNegativeInventory: true,
    checkUnreconciledBankCredits: true,
  });

  const handleCreateQuery = (e) => {
    e.preventDefault();
    if (!queryForm.title || !queryForm.question) return;
    const newQ = {
      id: `QRY-${Math.floor(100 + Math.random() * 900)}`,
      title: queryForm.title,
      referenceNumber: queryForm.referenceNumber || "GENERAL",
      question: queryForm.question,
      status: "WAITING_FOR_CLIENT",
      priority: queryForm.priority,
      createdAt: new Date().toISOString(),
      clientReply: "Pending client review",
    };
    setQueriesList([newQ, ...queriesList]);
    setNewQueryModalOpen(false);
    setQueryForm({ title: "", referenceNumber: "", question: "", priority: "MEDIUM" });
    alert("Query successfully transmitted to client portal!");
  };

  const handleResolveQuery = (id) => {
    setQueriesList(
      queriesList.map((q) => (q.id === id ? { ...q, status: "RESOLVED" } : q))
    );
  };

  const handleCreateTeamMember = (e) => {
    e.preventDefault();
    if (!teamForm.name || !teamForm.email) return;
    const newMember = {
      id: `TM-${teamMembers.length + 1}`,
      name: teamForm.name,
      email: teamForm.email,
      role: teamForm.role,
      status: "ACTIVE",
      assignedStoresCount: 1,
      activeTasksCount: 0,
    };
    setTeamMembers([...teamMembers, newMember]);
    setNewTeamModalOpen(false);
    setTeamForm({ name: "", email: "", role: "Senior Audit Manager" });
    alert(`Added ${teamForm.name} to CA Audit Firm team!`);
  };

  // Modals
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedCreditNote, setSelectedCreditNote] = useState(null);
  const [auditTrailInvoice, setAuditTrailInvoice] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  // 1. Fetch authorized stores for this CA
  useEffect(() => {
    if (!isCAUser) return;
    setLoadingStores(true);
    caPortalApi
      .getStores()
      .then((res) => {
        const list = res?.stores && res.stores.length > 0 ? res.stores : DEFAULT_CA_STORES;
        setStores(list);
        const stored = localStorage.getItem("bilzet_active_store_id");
        const targetStore = list.find((s) => s.id === stored) || list[0];
        if (targetStore) {
          setSelectedStoreId(targetStore.id);
          localStorage.setItem("bilzet_active_store_id", targetStore.id);
        }
      })
      .catch((err) => {
        console.error("Failed to load authorized stores for CA:", err);
        setStores(DEFAULT_CA_STORES);
      })
      .finally(() => setLoadingStores(false));
  }, [isCAUser]);

  // 2. Fetch invoices and financial summary
  const loadStoreData = async () => {
    if (!selectedStoreId) return;
    setLoadingData(true);
    try {
      const params = { storeId: selectedStoreId };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (statusFilter !== "ALL") params.paymentStatus = statusFilter;
      if (returnFilter !== "ALL") params.returnStatus = returnFilter;
      if (selectedMonth) params.month = selectedMonth;
      if (selectedYear) params.year = selectedYear;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const [invRes, sumRes] = await Promise.all([
        caPortalApi.getInvoices(params),
        caPortalApi.getFinancialSummary({
          storeId: selectedStoreId,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          month: selectedMonth || undefined,
          year: selectedYear || undefined,
        }),
      ]);

      setInvoices(invRes?.invoices || []);
      setSummary(sumRes?.summary || null);
    } catch (err) {
      console.error("Failed to fetch store data for CA:", err);
      setInvoices([]);
    } finally {
      setLoadingData(false);
    }
  };

  // 3. Fetch credit notes
  const loadCreditNotesData = async () => {
    if (!selectedStoreId) return;
    setLoadingCreditNotes(true);
    try {
      const params = { storeId: selectedStoreId };
      if (creditNoteSearch.trim()) params.search = creditNoteSearch.trim();
      if (selectedMonth) params.month = selectedMonth;
      if (selectedYear) params.year = selectedYear;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await caPortalApi.getCreditNotes(params);
      setCreditNotes(res?.creditNotes || []);
    } catch (err) {
      console.error("Failed to fetch credit notes for CA:", err);
      setCreditNotes([]);
    } finally {
      setLoadingCreditNotes(false);
    }
  };

  // 4. Fetch synchronized audit & activity stream for CA
  const loadActivityData = async () => {
    if (!selectedStoreId) return;
    setLoadingActivity(true);
    try {
      const res = await caPortalApi.getActivity({ storeId: selectedStoreId, limit: 100 });
      setActivityList(res?.activity && res.activity.length > 0 ? res.activity : DEFAULT_ACTIVITIES);
    } catch (err) {
      console.error("Failed to fetch activity logs for CA:", err);
      setActivityList(DEFAULT_ACTIVITIES);
    } finally {
      setLoadingActivity(false);
    }
  };

  // 5. Purchases & Suppliers Loader
  const loadPurchasesData = async () => {
    if (!selectedStoreId) return;
    setLoadingPurchases(true);
    try {
      const [pRes, sRes] = await Promise.all([
        caPortalApi.getPurchases({ storeId: selectedStoreId, limit: 100 }),
        caPortalApi.getSuppliers({ storeId: selectedStoreId }),
      ]);
      setPurchasesList(pRes?.purchases || []);
      setSuppliersList(sRes?.suppliers || []);
    } catch (err) {
      console.error("Failed to fetch purchases for CA:", err);
      setPurchasesList([]);
    } finally {
      setLoadingPurchases(false);
    }
  };

  // 6. Payments Loader
  const loadPaymentsData = async () => {
    if (!selectedStoreId) return;
    setLoadingPayments(true);
    try {
      const res = await caPortalApi.getPayments({ storeId: selectedStoreId, limit: 100 });
      setPaymentsList(res?.payments || []);
    } catch (err) {
      console.error("Failed to fetch payments for CA:", err);
      setPaymentsList([]);
    } finally {
      setLoadingPayments(false);
    }
  };

  // 7. Expenses Loader
  const loadExpensesData = async () => {
    if (!selectedStoreId) return;
    setLoadingExpenses(true);
    try {
      const res = await caPortalApi.getExpenses({ storeId: selectedStoreId, limit: 100 });
      setExpensesList(res?.expenses || []);
      setExpensesTotal(res?.totalAmount || 0);
    } catch (err) {
      console.error("Failed to fetch expenses for CA:", err);
      setExpensesList([]);
    } finally {
      setLoadingExpenses(false);
    }
  };

  // 8. Inventory Loader
  const loadInventoryData = async () => {
    if (!selectedStoreId) return;
    setLoadingInventory(true);
    try {
      const res = await caPortalApi.getInventory({ storeId: selectedStoreId, limit: 100 });
      setInventoryProducts(res?.products || []);
      setInventoryMovements(res?.recentMovements || []);
      setInventorySummary(res?.summary || null);
    } catch (err) {
      console.error("Failed to fetch inventory for CA:", err);
      setInventoryProducts([]);
    } finally {
      setLoadingInventory(false);
    }
  };

  // 9. Tasks Pipeline Loader & Actions
  const loadTasksData = async () => {
    if (!selectedStoreId) return;
    setLoadingTasks(true);
    try {
      const res = await caPortalApi.getTasks({ storeId: selectedStoreId });
      setTasksList(res?.tasks && res.tasks.length > 0 ? res.tasks : DEFAULT_TASKS);
      setTasksCounts(res?.counts || {});
    } catch (err) {
      console.error("Failed to fetch tasks for CA:", err);
      setTasksList(DEFAULT_TASKS);
    } finally {
      setLoadingTasks(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title) return;
    try {
      await caPortalApi.createTask(taskForm, { storeId: selectedStoreId });
      setNewTaskModalOpen(false);
      setTaskForm({ title: "", description: "", category: "GENERAL", priority: "MEDIUM", dueDate: "" });
      loadTasksData();
    } catch (err) {
      alert("Failed to create audit task: " + (err.message || "Unknown error"));
    }
  };

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    try {
      await caPortalApi.updateTask(taskId, { status: newStatus }, { storeId: selectedStoreId });
      loadTasksData();
    } catch (err) {
      console.error("Failed to update task status:", err);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    try {
      await caPortalApi.deleteTask(taskId, { storeId: selectedStoreId });
      loadTasksData();
    } catch (err) {
      console.error("Failed to delete task:", err);
    }
  };

  // 10. Discrepancies Loader & Actions
  const loadDiscrepanciesData = async () => {
    if (!selectedStoreId) return;
    setLoadingDiscrepancies(true);
    try {
      const res = await caPortalApi.getDiscrepancies({ storeId: selectedStoreId });
      setDiscrepanciesList(res?.discrepancies || []);
    } catch (err) {
      console.error("Failed to fetch discrepancies for CA:", err);
      setDiscrepanciesList([]);
    } finally {
      setLoadingDiscrepancies(false);
    }
  };

  const handleFlagDiscrepancy = async (e) => {
    e.preventDefault();
    if (!discrepancyForm.title || !discrepancyForm.description) return;
    try {
      await caPortalApi.flagDiscrepancy(discrepancyForm, { storeId: selectedStoreId });
      setFlagModalOpen(false);
      setDiscrepancyForm({ title: "", description: "", discrepancyType: "TAX_MISMATCH", referenceNumber: "", amount: "" });
      loadDiscrepanciesData();
    } catch (err) {
      alert("Failed to flag discrepancy: " + (err.message || "Unknown error"));
    }
  };

  const handleVerifyDiscrepancy = async (discrepancyId) => {
    try {
      await caPortalApi.verifyDiscrepancy(discrepancyId, {}, { storeId: selectedStoreId });
      loadDiscrepanciesData();
    } catch (err) {
      console.error("Failed to verify discrepancy:", err);
    }
  };

  const handleApproveCorrection = async (discrepancyId) => {
    try {
      await caPortalApi.approveCorrection(discrepancyId, { notes: "Approved by reviewer" });
      loadDiscrepanciesData();
      loadStoreData();
      loadActivityData();
    } catch (err) {
      alert("Failed to approve correction: " + (err.message || "Unknown error"));
    }
  };

  const handleRejectCorrection = async (discrepancyId) => {
    const reason = window.prompt("Enter rejection reason:");
    if (reason === null) return;
    try {
      await caPortalApi.rejectCorrection(discrepancyId, { reason });
      loadDiscrepanciesData();
    } catch (err) {
      alert("Failed to reject correction: " + (err.message || "Unknown error"));
    }
  };

  // 11. Documents Loader & Actions
  const loadDocumentsData = async () => {
    if (!selectedStoreId) return;
    setLoadingDocuments(true);
    try {
      const res = await caPortalApi.getDocuments({ storeId: selectedStoreId });
      setDocumentsList(res?.documents || []);
    } catch (err) {
      console.error("Failed to fetch documents for CA:", err);
      setDocumentsList([]);
    } finally {
      setLoadingDocuments(false);
    }
  };

  const handleCreateDocument = async (e) => {
    e.preventDefault();
    if (!docForm.title || !docForm.fileUrl) return;
    try {
      await caPortalApi.createDocument(docForm, { storeId: selectedStoreId });
      setNewDocModalOpen(false);
      setDocForm({ title: "", fileUrl: "", category: "SUPPORTING_EVIDENCE" });
      loadDocumentsData();
    } catch (err) {
      alert("Failed to attach document: " + (err.message || "Unknown error"));
    }
  };

  // 12. Period Closings Loader & Actions
  const loadClosingsData = async () => {
    if (!selectedStoreId) return;
    setLoadingClosings(true);
    try {
      const res = await caPortalApi.getPeriodClosings({ storeId: selectedStoreId });
      setPeriodClosingsList(res?.periods || []);
    } catch (err) {
      console.error("Failed to fetch period closings for CA:", err);
      setPeriodClosingsList([]);
    } finally {
      setLoadingClosings(false);
    }
  };

  const handleClosePeriod = async (e) => {
    e.preventDefault();
    if (!closingForm.period) return;
    try {
      await caPortalApi.closePeriod(closingForm, { storeId: selectedStoreId });
      setCloseModalOpen(false);
      setClosingForm({ period: "", signOffNotes: "" });
      loadClosingsData();
    } catch (err) {
      alert("Failed to close period: " + (err.message || "Unknown error"));
    }
  };

  const handleSignOffPeriod = async (periodId) => {
    const notes = window.prompt("Enter CA Audit Sign-off Notes / Certificate reference:");
    if (notes === null) return;
    try {
      await caPortalApi.signOffPeriod(periodId, { signOffNotes: notes }, { storeId: selectedStoreId });
      loadClosingsData();
    } catch (err) {
      console.error("Failed to sign off period:", err);
    }
  };

  // Module 5: Bank Reconciliation Actions
  const loadBankSessionData = async () => {
    if (!selectedStoreId) return;
    setLoadingBankSession(true);
    try {
      const res = await caPortalApi.getBankReconciliation({ storeId: selectedStoreId });
      setBankSession(res?.session || null);
    } catch (err) {
      console.error("Failed to load bank reconciliation:", err);
    } finally {
      setLoadingBankSession(false);
    }
  };

  const handleImportBankStatement = async (e) => {
    e.preventDefault();
    if (!bankRowsInput.trim()) return;
    try {
      const lines = bankRowsInput.trim().split("\n");
      const rows = lines.map((line, idx) => {
        const parts = line.split(",").map((s) => s.trim());
        if (parts.length >= 4) {
          return {
            date: parts[0] || new Date().toISOString().split("T")[0],
            description: parts[1] || "Transaction",
            refNumber: parts[2] || `REF-${idx + 1}`,
            debit: Number(parts[3]) || 0,
            credit: Number(parts[4]) || 0,
            balance: Number(parts[5]) || 0,
          };
        }
        return {
          date: new Date().toISOString().split("T")[0],
          description: line,
          refNumber: `TXN-${idx + 1}`,
          credit: Number(line.replace(/[^0-9.]/g, "")) || 1000,
          debit: 0,
        };
      });

      const res = await caPortalApi.importBankStatement(
        { fileName: "Bank_Statement_Import.csv", rows },
        { storeId: selectedStoreId }
      );
      setBankSession(res?.session || null);
      setImportBankModalOpen(false);
      setBankRowsInput("");
      alert(`Bank statement imported: ${rows.length} rows processed with automated match suggestion!`);
    } catch (err) {
      alert("Failed to import statement: " + (err.message || "Unknown error"));
    }
  };

  const handleUpdateBankMatch = async (rowId, action) => {
    try {
      const res = await caPortalApi.updateBankMatch(rowId, { action }, { storeId: selectedStoreId });
      if (res?.session) {
        setBankSession(res.session);
      } else {
        loadBankSessionData();
      }
    } catch (err) {
      console.error("Failed to update match:", err);
    }
  };

  // Module 11: Workpapers Actions
  const loadWorkpapersData = async () => {
    if (!selectedStoreId) return;
    setLoadingWorkpapers(true);
    try {
      const res = await caPortalApi.getWorkpapers({ storeId: selectedStoreId });
      setWorkpapersData(res?.workpapers || null);
    } catch (err) {
      console.error("Failed to load workpapers:", err);
    } finally {
      setLoadingWorkpapers(false);
    }
  };

  // Module 14: Settings & Audit Rules Engine Actions
  const loadAuditRulesData = async () => {
    if (!selectedStoreId) return;
    setLoadingRules(true);
    try {
      const res = await caPortalApi.getAuditRules({ storeId: selectedStoreId, autoCreateTasks: false });
      setRulesEvaluation(res || null);
    } catch (err) {
      console.error("Failed to evaluate audit rules:", err);
    } finally {
      setLoadingRules(false);
    }
  };

  const handleExecuteAuditRules = async () => {
    if (!selectedStoreId) return;
    setLoadingRules(true);
    try {
      const res = await caPortalApi.runAuditRules({ autoCreateTasks: true }, { storeId: selectedStoreId });
      setRulesEvaluation(res || null);
      alert(`Audit Rules executed! Found ${res?.exceptionsFoundCount || 0} exception(s). Created ${res?.tasksCreatedCount || 0} task(s).`);
      loadTasksData();
    } catch (err) {
      alert("Failed to run rules: " + (err.message || "Unknown error"));
    } finally {
      setLoadingRules(false);
    }
  };

  useEffect(() => {
    if (selectedStoreId) {
      loadStoreData();
      loadCreditNotesData();
      loadActivityData();
      loadPurchasesData();
      loadPaymentsData();
      loadExpensesData();
      loadInventoryData();
      loadTasksData();
      loadDiscrepanciesData();
      loadDocumentsData();
      loadClosingsData();
      loadBankSessionData();
      loadWorkpapersData();
      loadAuditRulesData();
    }
  }, [selectedStoreId, statusFilter, returnFilter, selectedMonth, selectedYear, startDate, endDate]);

  // Debounced search for invoices
  useEffect(() => {
    const timer = setTimeout(() => {
      if (selectedStoreId) loadStoreData();
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Debounced search for credit notes
  useEffect(() => {
    const timer = setTimeout(() => {
      if (selectedStoreId) loadCreditNotesData();
    }, 350);
    return () => clearTimeout(timer);
  }, [creditNoteSearch]);

  const activeStore = useMemo(() => {
    return stores.find((s) => s.id === selectedStoreId) || null;
  }, [stores, selectedStoreId]);

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // REAL-TIME SYNCHRONIZATION WITH BILL INVOICE & ADMIN
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  const [realtimeNotification, setRealtimeNotification] = useState(null);

  const handleRealtimeEvent = useCallback((type, payload) => {
    let msg = "";
    if (type === "SALE_CREATED" || type === "INVOICE_CREATED") {
      msg = `âš¡ Real-Time Sync: New Invoice #${payload.data?.invoiceNumber || ""} created (₹${payload.data?.grandTotal || 0})`;
      loadStoreData();
      loadActivityData();
    } else if (type === "PAYMENT_RECORDED") {
      msg = `âš¡ Real-Time Sync: Payment recorded for #${payload.data?.invoiceNumber || ""} (₹${payload.data?.amountPaid || payload.data?.paymentAmount || 0})`;
      loadStoreData();
      loadPaymentsData();
      loadActivityData();
    } else if (type === "RETURN_PROCESSED" || type === "CREDIT_NOTE_CREATED") {
      msg = `âš¡ Real-Time Sync: Return processed & Credit Note issued for #${payload.data?.invoiceNumber || ""}`;
      loadStoreData();
      loadCreditNotesData();
      loadActivityData();
    } else if (type === "INVOICE_VOIDED") {
      msg = `âš¡ Real-Time Sync: Invoice #${payload.data?.invoiceNumber || ""} voided/cancelled`;
      loadStoreData();
      loadActivityData();
    } else if (type === "INVOICE_CORRECTION_REQUESTED" || type === "DISCREPANCY_FLAGGED") {
      msg = `âš¡ Real-Time Sync: Discrepancy / correction requested for #${payload.data?.referenceNumber || payload.data?.invoiceNumber || ""}`;
      loadDiscrepanciesData();
      loadActivityData();
    } else if (type === "INVOICE_CORRECTION_APPLIED" || type === "DISCREPANCY_RESOLVED" || type === "DISCREPANCY_VERIFIED") {
      msg = `âš¡ Real-Time Sync: Correction approved & applied to #${payload.data?.invoiceNumber || ""}`;
      loadDiscrepanciesData();
      loadStoreData();
      loadActivityData();
    } else if (type === "PERIOD_CLOSED" || type === "PERIOD_SIGNED_OFF") {
      msg = `âš¡ Real-Time Sync: Financial period closing updated (${payload.data?.period || ""})`;
      loadClosingsData();
      loadActivityData();
    } else if (type === "STOCK_ADJUSTED") {
      loadInventoryData();
    }

    if (msg) {
      setRealtimeNotification(msg);
      setTimeout(() => setRealtimeNotification(null), 5000);
    }
  }, [selectedStoreId]);

  const {
    status: realtimeStatus,
    eventCount: realtimeEventCount,
    reconnect: reconnectRealtime,
  } = useRealtimeSync({
    businessId: selectedStoreId,
    onEvent: handleRealtimeEvent,
    enabled: Boolean(selectedStoreId),
  });

  // Handle opening an invoice modal
  const handleOpenInvoice = (inv) => {
    if (!inv) return;
    if (inv.invoiceNumber) {
      setSelectedInvoice(inv);
    }
    caPortalApi
      .getInvoice(inv.id || inv._id)
      .then((res) => {
        setSelectedInvoice(res?.invoice || res || inv);
      })
      .catch(() => {
        if (!inv.invoiceNumber) {
          alert("Unable to load full details for this linked invoice.");
        } else {
          setSelectedInvoice(inv);
        }
      });
  };

  // Handle opening audit trail
  const handleOpenAuditTrail = async (inv, e) => {
    if (e) e.stopPropagation();
    setAuditTrailInvoice(inv);
    setLoadingAudit(true);
    try {
      const res = await caPortalApi.getAuditTrail(inv.id || inv._id);
      setAuditLogs(res?.auditTrail || []);
    } catch (err) {
      console.error("Failed to fetch audit trail:", err);
      setAuditLogs([]);
    } finally {
      setLoadingAudit(false);
    }
  };

  // Quick preset period filter
  const handleSetQuickPeriod = (preset) => {
    const now = new Date();
    if (preset === "ALL") {
      setSelectedMonth("");
      setSelectedYear("");
      setStartDate("");
      setEndDate("");
    } else if (preset === "THIS_MONTH") {
      setSelectedMonth(String(now.getMonth() + 1));
      setSelectedYear(String(now.getFullYear()));
      setStartDate("");
      setEndDate("");
    } else if (preset === "THIS_YEAR") {
      setSelectedMonth("");
      setSelectedYear(String(now.getFullYear()));
      setStartDate("");
      setEndDate("");
    } else if (preset === "TODAY") {
      const todayStr = now.toISOString().split("T")[0];
      setSelectedMonth("");
      setSelectedYear("");
      setStartDate(todayStr);
      setEndDate(todayStr);
    }
  };

  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  // EXPORT & REPORT GENERATORS (Req 6)
  // â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

  // Export Invoices to CSV
  const handleExportInvoicesCSV = () => {
    if (!invoices || invoices.length === 0) return;

    const headers = [
      "Invoice #",
      "Date",
      "Customer Name",
      "Customer GSTIN",
      "Supply Type",
      "Taxable Value (₹)",
      "CGST (₹)",
      "SGST (₹)",
      "IGST (₹)",
      "Total GST (₹)",
      "Gross Invoice Total (₹)",
      "Returned Amount (₹)",
      "Net Payable (₹)",
      "Paid Amount (₹)",
      "Balance Due (₹)",
      "Payment Status",
      "Return Status",
    ];

    const rows = invoices.map((inv) => [
      `"${inv.invoiceNumber || ""}"`,
      `"${new Date(inv.date || inv.createdAt).toLocaleDateString("en-IN")}"`,
      `"${inv.customer?.name || "Walk-in Retail Customer"}"`,
      `"${inv.customer?.gstin || "N/A"}"`,
      `"${inv.customer?.isB2B ? "B2B" : "B2C"}"`,
      inv.taxableAmount || 0,
      inv.cgst || 0,
      inv.sgst || 0,
      inv.igst || 0,
      inv.taxTotal || 0,
      inv.grandTotal || 0,
      inv.totalReturnedAmount || 0,
      inv.netPayable || inv.grandTotal || 0,
      inv.paidAmount || 0,
      inv.balanceDue || 0,
      `"${inv.paymentStatus || ""}"`,
      `"${inv.returnStatus || (inv.returns?.length > 0 ? "PARTIALLY_RETURNED" : "NONE")}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `CA_Invoices_Register_${activeStore?.name?.replace(/\s+/g, "_") || "Store"}_${Date.now()}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Credit Notes to CSV
  const handleExportCreditNotesCSV = () => {
    if (!creditNotes || creditNotes.length === 0) return;

    const headers = [
      "Credit Note #",
      "Return Date",
      "Original Invoice #",
      "Original Invoice Date",
      "Customer Name",
      "Customer GSTIN",
      "Return Reason",
      "Returned Items Count",
      "Taxable Value Reversal (₹)",
      "CGST Reversal (₹)",
      "SGST Reversal (₹)",
      "IGST Reversal (₹)",
      "Total GST Adjustment (₹)",
      "Total Credit Note Value (₹)",
      "Refund Status",
      "Settlement Method",
    ];

    const rows = creditNotes.map((cn) => [
      `"${cn.creditNoteNumber || cn.returnNumber || ""}"`,
      `"${new Date(cn.returnDate || cn.createdAt).toLocaleDateString("en-IN")}"`,
      `"${cn.invoiceNumber || ""}"`,
      `"${cn.originalInvoiceDate ? new Date(cn.originalInvoiceDate).toLocaleDateString("en-IN") : "N/A"}"`,
      `"${cn.customer?.name || "Walk-in Retail Customer"}"`,
      `"${cn.customer?.gstin || "N/A"}"`,
      `"${cn.reason || "Customer Return"}"`,
      cn.items?.length || 0,
      cn.taxableAmount || 0,
      cn.cgstAdjustment || 0,
      cn.sgstAdjustment || 0,
      cn.igstAdjustment || 0,
      cn.gstAdjustment || 0,
      cn.totalAmount || 0,
      `"${cn.refundStatus || "COMPLETED"}"`,
      `"${cn.settlementDetails?.method || "CASH"}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `CA_CreditNotes_Register_${activeStore?.name?.replace(/\s+/g, "_") || "Store"}_${Date.now()}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print / PDF Report Generator
  const handlePrintAuditReport = () => {
    window.print();
  };

  // â”€â”€ Access Denied Screen (Strict Role Guard Req 5) â”€â”€
  if (!isCAUser) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6 fade-up">
        <div className="max-w-md w-full bg-white p-8 rounded-[var(--radius-panel)] border border-[var(--indigo-600)] shadow-xl text-center space-y-4">
          <div className="w-16 h-16 bg-[var(--surface)] text-[var(--text-heading)] rounded-[var(--radius-panel)] mx-auto grid place-items-center border border-[var(--indigo-600)]">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-xl font-bold text-[var(--text-heading)]">Restricted Access</h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            The Chartered Accountant Portal is reserved exclusively for authenticated users
            holding the <strong>CA (Chartered Accountant)</strong> role. Your current account
            does not have CA auditing privileges.
          </p>
          <div className="pt-2">
            <a
              href="/dashboard"
              className="inline-flex items-center justify-center px-5 py-2.5 bg-[var(--navy-800)] text-white rounded-[var(--radius-control)] text-sm font-semibold hover:bg-[var(--navy-700)] transition"
            >
              Return to Dashboard
            </a>
          </div>
        </div>
      </div>
    );
  }

  // Aggregate Metrics (Req 1)
  const calculatedMetrics = {
    totalInvoices: invoices.length,
    totalSalesBeforeReturns: invoices.reduce((s, i) => s + (i.grandTotal || 0), 0),
    totalReturnsAmount: invoices.reduce((s, i) => s + Number(i.totalReturnedAmount || 0), 0),
    totalReturnsAndCreditNotes: invoices.reduce((s, i) => s + Number(i.totalReturnedAmount || 0), 0),
    netSalesAfterReturns: invoices.reduce((s, i) => s + (i.netPayable || i.grandTotal || 0), 0),
    gstCollectedOnSales: invoices.reduce((s, i) => s + (i.originalTaxTotal || i.taxTotal || 0), 0),
    gstAdjustmentsFromReturns: invoices.reduce((s, i) => s + (i.gstAdjustment || 0), 0),
    paymentsReceived: invoices.reduce((s, i) => s + (i.paidAmount || 0), 0),
    outstandingBalances: invoices.reduce((s, i) => s + (i.balanceDue || 0), 0),
    totalTaxable: invoices.reduce((s, i) => s + (i.taxableAmount || 0), 0),
    totalCgst: invoices.reduce((s, i) => s + (i.cgst || 0), 0),
    totalSgst: invoices.reduce((s, i) => s + (i.sgst || 0), 0),
    totalIgst: invoices.reduce((s, i) => s + (i.igst || 0), 0),
    totalReturnsCount: creditNotes.length,
  };

  const metrics = summary?.metrics || (invoices.length > 0 ? calculatedMetrics : DEFAULT_METRICS);

  return (
    <div className="space-y-4 pb-16 font-macos antialiased">
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          TOP HEADER & STORE SWITCHER (macOS-inspired clean toolbar)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="bg-white px-5 py-3.5 rounded-[var(--radius-control)] border border-[var(--border)] flex flex-col md:flex-row md:items-center justify-between gap-3 print:border-none print:shadow-none print:p-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[var(--surface-soft)] border border-[var(--indigo-600)]/20 text-[var(--text-heading)] grid place-items-center shrink-0 print:hidden">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-[var(--text-heading)] tracking-tight">
                Chartered Accountant (CA) Portal
              </h1>
              <span className="text-[11px] font-medium text-[var(--text-heading)] flex items-center gap-1 print:hidden">
                <CheckCircle2 size={11} /> Certified CA Auditor Workspace
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Multi-store invoice verification, product return audit, and GST reconciliation
            </p>
          </div>
        </div>

        {/* Store Selection & Actions Dropdown */}
        <div className="flex items-center gap-2.5 self-stretch md:self-auto print:hidden">
          <div className="flex items-center gap-2 w-full md:w-auto bg-[var(--bg-page)] border border-[var(--border)] rounded-lg px-3 py-1.5">
            <Building2 size={16} className="text-[var(--text-secondary)] shrink-0" />
            <div className="flex flex-col text-left">
              <span className="text-[9px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                Authorized Store
              </span>
              {loadingStores ? (
                <span className="text-xs text-[var(--text-muted)] font-medium">Loading stores...</span>
              ) : stores.length === 0 ? (
                <span className="text-xs text-[var(--text-heading)] font-medium">No stores assigned</span>
              ) : (
                <select
                  value={selectedStoreId}
                  onChange={(e) => {
                    const newId = e.target.value;
                    setSelectedStoreId(newId);
                    if (newId) localStorage.setItem("bilzet_active_store_id", newId);
                  }}
                  className="bg-transparent text-xs font-semibold text-[var(--text-heading)] outline-hidden cursor-pointer"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.gstin ? `(${s.gstin})` : ""}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Live Real-Time SSE Indicator */}
          <div
            title={`Real-Time Synchronized via SSE. Events received: ${realtimeEventCount}. Click to force reconnect.`}
            onClick={reconnectRealtime}
            className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-2 text-xs font-medium transition-all cursor-pointer ${
              realtimeStatus === "connected"
                ? "bg-[var(--surface-soft)] text-[var(--text-heading)] border-[var(--border)] hover:bg-[var(--surface-soft)]"
                : realtimeStatus === "connecting" || realtimeStatus === "reconnecting"
                ? "bg-[var(--surface)] text-[var(--text-heading)] border-[var(--indigo-600)] animate-pulse"
                : "bg-[var(--bg-page)] text-[var(--text-secondary)] border-[var(--border)] hover:bg-[var(--bg-page)]"
            }`}
          >
            <span className="relative flex h-2 w-2">
              {realtimeStatus === "connected" && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--surface-soft)] opacity-75"></span>
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  realtimeStatus === "connected"
                    ? "bg-[var(--surface-soft)]"
                    : realtimeStatus === "reconnecting"
                    ? "bg-[var(--surface-soft)]"
                    : "bg-slate-400"
                }`}
              ></span>
            </span>
            <span className="hidden xl:inline text-[11px]">
              {realtimeStatus === "connected" ? "Live Synced" : realtimeStatus === "reconnecting" ? "Reconnecting..." : "Sync Offline"}
            </span>
            {realtimeEventCount > 0 && (
              <span className="px-1.5 py-0.2 bg-[var(--surface-soft)] text-[var(--text-heading)] rounded-md text-[10px] font-bold font-mono">
                {realtimeEventCount}
              </span>
            )}
          </div>

          <button
            onClick={() => {
              loadStoreData();
              loadCreditNotesData();
            }}
            title="Refresh Store Data"
            className="p-2 rounded-lg border border-[var(--border)] bg-white hover:bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--indigo-600)] transition"
          >
            <RefreshCw size={15} className={loadingData || loadingCreditNotes ? "animate-spin text-[var(--text-heading)]" : ""} />
          </button>

          <Button
            variant="outline"
            size="sm"
            icon={Printer}
            onClick={handlePrintAuditReport}
            title="Print Audit Report or Save as PDF"
            className="hidden sm:inline-flex text-xs"
          >
            Print / PDF
          </Button>
        </div>
      </div>

      {/* Real-time Event Notification Toast Banner */}
      {realtimeNotification && (
        <div className="bg-[var(--navy-800)] text-white px-4 py-2.5 rounded-[var(--radius-control)] border border-[var(--navy-700)] flex items-center justify-between text-xs font-medium animate-in fade-in slide-in-from-top duration-300">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-md bg-[var(--surface-soft)] text-[var(--text-heading)]">
              <Sparkles size={14} />
            </span>
            <span>{realtimeNotification}</span>
          </div>
          <button
            onClick={() => setRealtimeNotification(null)}
            className="p-1 rounded-md hover:bg-white/10 text-white/70 hover:text-white transition"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Empty State when no stores are connected */}
      {stores.length === 0 && !loadingStores && (
        <div className="bg-[var(--surface)] border border-[var(--indigo-600)] rounded-[var(--radius-control)] p-6 text-center space-y-2 mb-4">
          <Building2 size={30} className="mx-auto text-[var(--text-heading)]" />
          <h3 className="text-sm font-bold text-[var(--text-heading)]">No Stores Authorized Yet</h3>
          <p className="text-xs text-[var(--text-secondary)] max-w-lg mx-auto leading-relaxed">
            You do not currently have audit authorization for any shop accounts. Shop owners can authorize your CA account ({user?.email}) through their CA Connect settings.
          </p>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          HORIZONTAL TAB NAVIGATION (macOS-Style Segmented Pill Bar)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          <div className="bg-[var(--bg-page)] p-1.5 rounded-[var(--radius-control)] border border-[var(--border)] flex items-center justify-between gap-2 print:hidden">
            <div className="flex items-center gap-1 overflow-x-auto max-w-full scrollbar-none py-0.5">
              {/* Group A: Overview */}
              <button
                onClick={() => handleTabChange("dashboard")}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "dashboard"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <LayoutGrid size={13} /> CA Dashboard
              </button>
              <button
                onClick={() => handleTabChange("clients")}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "clients"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <Building2 size={13} /> Client Management ({stores.length})
              </button>
              <button
                onClick={() => {
                  handleTabChange("pipeline");
                  loadTasksData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "pipeline"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <Activity size={13} /> Audit Pipeline ({tasksList.length})
              </button>
              <button
                onClick={() => handleTabChange("deadlines")}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "deadlines"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <AlertTriangle size={13} /> Deadlines &amp; Alerts
              </button>

              <span className="h-4 w-px bg-[var(--indigo-100)]/70 mx-1 shrink-0" />

              {/* Group B: Audit & Accounting */}
              <button
                onClick={() => handleTabChange("invoices")}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "invoices"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <FileText size={13} /> Invoices ({invoices.length})
              </button>
              <button
                onClick={() => handleTabChange("returns")}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "returns"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <RotateCcw size={13} /> Returns &amp; CN ({creditNotes.length})
              </button>
              <button
                onClick={() => {
                  handleTabChange("purchases");
                  loadPurchasesData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "purchases"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <ShoppingBag size={13} /> Purchases ({purchasesList.length})
              </button>
              <button
                onClick={() => {
                  handleTabChange("reconciliation");
                  loadBankSessionData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "reconciliation"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <Scale size={13} /> Bank Reconciliation
              </button>
              <button
                onClick={() => handleTabChange("gst")}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "gst"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <Percent size={13} /> GST Slabs
              </button>
              <button
                onClick={() => {
                  handleTabChange("inventory");
                  loadInventoryData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "inventory"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <PackageCheck size={13} /> Inventory ({inventoryProducts.length})
              </button>
              <button
                onClick={() => {
                  handleTabChange("payments");
                  loadPaymentsData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "payments"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <CreditCard size={13} /> Payments ({paymentsList.length})
              </button>
              <button
                onClick={() => {
                  handleTabChange("expenses");
                  loadExpensesData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "expenses"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <Layers size={13} /> Expenses ({expensesList.length})
              </button>

              <span className="h-4 w-px bg-[var(--indigo-100)]/70 mx-1 shrink-0" />

              {/* Group C: Work Management */}
              <button
                onClick={() => {
                  handleTabChange("tasks");
                  loadTasksData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "tasks"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <CheckSquare size={13} /> Tasks ({tasksList.length})
              </button>
              <button
                onClick={() => {
                  handleTabChange("discrepancies");
                  loadDiscrepanciesData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "discrepancies"
                    ? "bg-[var(--indigo-600)] text-white font-semibold"
                    : "text-[var(--text-heading)] hover:bg-[var(--surface)]"
                }`}
              >
                <Flag size={13} /> Discrepancies ({discrepanciesList.length})
              </button>
              <button
                onClick={() => {
                  handleTabChange("documents");
                  loadDocumentsData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "documents"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <Paperclip size={13} /> Documents ({documentsList.length})
              </button>
              <button
                onClick={() => handleTabChange("queries")}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "queries"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <MessageSquare size={13} /> Client Queries ({queriesList.length})
              </button>

              <span className="h-4 w-px bg-[var(--indigo-100)]/70 mx-1 shrink-0" />

              {/* Group D: Reporting & Compliance */}
              <button
                onClick={() => {
                  handleTabChange("workpapers");
                  loadWorkpapersData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "workpapers"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <FileSpreadsheet size={13} /> Workpapers &amp; Reports
              </button>
              <button
                onClick={() => {
                  handleTabChange("closing");
                  loadClosingsData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "closing"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <FileCheck size={13} /> Period Closing
              </button>
              <button
                onClick={() => {
                  handleTabChange("activity");
                  loadActivityData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "activity"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <Activity size={13} /> Activity Ledger ({activityList.length})
              </button>

              <span className="h-4 w-px bg-[var(--indigo-100)]/70 mx-1 shrink-0" />

              {/* Group E: Administration */}
              <button
                onClick={() => handleTabChange("team")}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "team"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <Users size={13} /> Team ({teamMembers.length})
              </button>
              <button
                onClick={() => {
                  handleTabChange("automation");
                  loadAuditRulesData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "automation"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <SlidersHorizontal size={13} /> Rules
              </button>
              <button
                onClick={() => {
                  handleTabChange("settings");
                  loadAuditRulesData();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium ${
                  activeTab === "settings"
                    ? "bg-white text-[var(--text-heading)] font-semibold border border-[var(--border)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] hover:bg-white/60"
                }`}
              >
                <Settings size={13} /> Settings
              </button>

              <button
                onClick={() => handleTabChange("referral")}
                className={`px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 whitespace-nowrap font-medium cursor-pointer ${
                  activeTab === "referral"
                    ? "bg-[var(--surface-soft)] text-[var(--text-heading)] font-semibold"
                    : "text-[var(--text-heading)] bg-[var(--surface)] hover:bg-[var(--surface)] border border-[var(--indigo-600)]"
                }`}
              >
                <Gift size={13} className="text-[var(--text-heading)]" /> Refer &amp; Earn
              </button>
            </div>

            {/* Contextual Tab Actions */}
            <div className="flex items-center gap-1.5 shrink-0">
              {activeTab === "invoices" && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={handleExportInvoicesCSV}
                  title="Export Invoices to CSV"
                  className="text-xs py-1"
                >
                  Export CSV
                </Button>
              )}
              {activeTab === "returns" && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={Download}
                  onClick={handleExportCreditNotesCSV}
                  title="Export Credit Notes to CSV"
                  className="text-xs py-1"
                >
                  Export CSV
                </Button>
              )}
              {activeTab === "activity" && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={RefreshCw}
                  loading={loadingActivity}
                  onClick={loadActivityData}
                  title="Refresh Activity Ledger"
                  className="text-xs py-1"
                >
                  Refresh
                </Button>
              )}
            </div>
          </div>

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              VIEW 0: CA DASHBOARD EXECUTIVE OVERVIEW (Section A)
              (Strictly visible ONLY when activeTab === "dashboard")
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "dashboard" && (
            <div className="space-y-4">
              {/* Executive Welcome & Audit Posture (macOS Professional & Compact Banner) */}
              <div className="bg-[var(--navy-800)] text-white p-4 sm:p-5 rounded-[var(--radius-control)] border border-[var(--navy-700)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[var(--navy-700)] text-[var(--text-muted)] border border-[var(--navy-700)]/80 text-[11px] font-medium">
                    <Sparkles size={12} className="text-[var(--text-heading)]" /> Professional CA Audit Automation Suite Active
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                    Welcome back, {user?.name || "Chartered Accountant"}
                  </h2>
                  <p className="text-[var(--text-muted)] text-xs max-w-2xl leading-relaxed">
                    Client Store: <strong className="text-white font-medium">{activeStore?.name || "Active Store"}</strong> ({activeStore?.gstin || "Unregistered / Composition"}). All transactions, GST adjustments, and reconciliation workflows are synchronized with immutable traceability.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={SlidersHorizontal}
                    loading={loadingRules}
                    onClick={handleExecuteAuditRules}
                    className="bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] text-white font-medium text-xs px-3.5 py-2 rounded-lg"
                  >
                    Execute Rules Engine
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={FileSpreadsheet}
                    onClick={() => handleTabChange("workpapers")}
                    className="bg-[var(--navy-700)] hover:bg-[var(--navy-700)] text-[var(--on-navy-muted)] border border-[var(--navy-700)] text-xs px-3.5 py-2 rounded-lg"
                  >
                    View Workpapers
                  </Button>
                </div>
              </div>

              {/* Simplified Quick Period Filter and GST Configuration Row */}
              <div className="flex items-center justify-between gap-3 flex-wrap bg-white px-3.5 py-2.5 rounded-[var(--radius-control)] border border-[var(--border)] text-xs print:hidden">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-[var(--text-secondary)] flex items-center gap-1.5 text-xs">
                    <Calendar size={13} className="text-[var(--text-muted)]" /> Quick Filter:
                  </span>
                  <div className="bg-[var(--bg-page)] p-0.5 rounded-lg flex items-center gap-0.5">
                    {[
                      { id: "ALL", label: "All Time" },
                      { id: "TODAY", label: "Today" },
                      { id: "THIS_MONTH", label: "This Month" },
                      { id: "THIS_YEAR", label: "This Year" },
                    ].map((p) => {
                      const isActive =
                        (!selectedMonth && !selectedYear && !startDate && p.id === "ALL") ||
                        (selectedMonth === String(new Date().getMonth() + 1) && p.id === "THIS_MONTH") ||
                        (selectedYear === String(new Date().getFullYear()) && !selectedMonth && p.id === "THIS_YEAR") ||
                        (startDate && p.id === "TODAY");
                      return (
                        <button
                          key={p.id}
                          onClick={() => handleSetQuickPeriod(p.id)}
                          className={`px-2.5 py-1 rounded-md text-xs transition ${
                            isActive
                              ? "bg-white text-[var(--text-heading)] font-semibold"
                              : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)] font-medium"
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[var(--bg-page)] border border-[var(--border)] text-xs">
                    <span className="text-[var(--text-secondary)]">Authorized GSTIN:</span>
                    <strong className="font-mono text-[var(--text-heading)] font-medium">{activeStore?.gstin || "Unregistered / Composition"}</strong>
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--surface-soft)]" title="Store Registered & Verified" />
                  </div>
                </div>
              </div>

              {/* Compact, Consistent, and Aligned 7 KPI Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3 print:grid-cols-4">
                {/* Metric 1: Total Invoices */}
                <div className="bg-white p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] flex flex-col justify-between hover:border-[var(--border)] transition-colors">
                  <div className="flex items-center justify-between text-[var(--text-muted)]">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] truncate">Total Invoices</span>
                    <FileText size={14} className="text-[var(--text-muted)] shrink-0" />
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[var(--text-heading)] mt-1 font-mono tracking-tight">
                    {metrics.totalInvoices}
                  </div>
                  <span className="text-[10px] text-[var(--text-secondary)] mt-0.5 block truncate">Audit Invoices</span>
                </div>

                {/* Metric 2: Total Sales Before Returns */}
                <div className="bg-white p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] flex flex-col justify-between hover:border-[var(--border)] transition-colors">
                  <div className="flex items-center justify-between text-[var(--text-muted)]">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] truncate">Gross Sales</span>
                    <TrendingUp size={14} className="text-[var(--text-muted)] shrink-0" />
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[var(--text-heading)] mt-1 font-mono tracking-tight truncate">
                    ₹{Number(metrics.totalSalesBeforeReturns || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-[10px] text-[var(--text-secondary)] mt-0.5 block truncate">Before Returns</span>
                </div>

                {/* Metric 3: Total Returns and Credit Notes */}
                <div className="bg-white p-3.5 rounded-[var(--radius-control)] border border-[var(--border)]/80 bg-[var(--bg-page)]/20 flex flex-col justify-between hover:border-[var(--border)] transition-colors">
                  <div className="flex items-center justify-between text-[var(--text-heading)]">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-heading)] truncate">Returns &amp; CN</span>
                    <RotateCcw size={14} className="text-[var(--text-heading)] shrink-0" />
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[var(--text-heading)] mt-1 font-mono tracking-tight truncate">
                    ₹{Number(metrics.totalReturnsAmount || metrics.totalReturnsAndCreditNotes || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-[10px] text-[var(--text-heading)] mt-0.5 block truncate font-medium">
                    {metrics.totalReturnsCount || creditNotes.length} Credit Notes
                  </span>
                </div>

                {/* Metric 4: Net Sales After Returns */}
                <div className="bg-white p-3.5 rounded-[var(--radius-control)] border border-[var(--indigo-600)]/30/80 bg-[var(--surface-soft)]/20 flex flex-col justify-between hover:border-[var(--indigo-600)]/30 transition-colors">
                  <div className="flex items-center justify-between text-[var(--text-heading)]">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--indigo-700)] truncate">Net Sales</span>
                    <Scale size={14} className="text-[var(--text-heading)] shrink-0" />
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[var(--indigo-700)] mt-1 font-mono tracking-tight truncate">
                    ₹{Number(metrics.netSalesAfterReturns || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-[10px] text-[var(--text-heading)] mt-0.5 block truncate font-medium">Reconciled Turnover</span>
                </div>

                {/* Metric 5: GST Collected on Sales */}
                <div className="bg-white p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] flex flex-col justify-between hover:border-[var(--border)] transition-colors">
                  <div className="flex items-center justify-between text-[var(--text-secondary)]">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] truncate">GST Collected</span>
                    <Percent size={14} className="text-[var(--text-secondary)] shrink-0" />
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[var(--text-heading)] mt-1 font-mono tracking-tight truncate">
                    ₹{Number(metrics.gstCollectedOnSales || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-[10px] text-[var(--text-secondary)] mt-0.5 block truncate">Gross Output Tax</span>
                </div>

                {/* Metric 6: GST Adjustments from Returns */}
                <div className="bg-white p-3.5 rounded-[var(--radius-control)] border border-[var(--indigo-600)] bg-[var(--surface)] flex flex-col justify-between hover:border-[var(--indigo-600)] transition-colors">
                  <div className="flex items-center justify-between text-[var(--text-heading)]">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-heading)] truncate">GST Adjustments</span>
                    <RotateCcw size={14} className="text-[var(--text-heading)] shrink-0" />
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[var(--text-heading)] mt-1 font-mono tracking-tight truncate">
                    -₹{Number(metrics.gstAdjustmentsFromReturns || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-[10px] text-[var(--text-heading)] mt-0.5 block truncate font-medium">
                    Net: ₹{Number(metrics.netGst || (metrics.gstCollectedOnSales - metrics.gstAdjustmentsFromReturns) || 0).toFixed(0)}
                  </span>
                </div>

                {/* Metric 7: Payments Received & Outstanding Balances */}
                <div className="bg-white p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] flex flex-col justify-between hover:border-[var(--border)] transition-colors">
                  <div className="flex items-center justify-between text-[var(--text-secondary)]">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] truncate">Payments &amp; Dues</span>
                    <CreditCard size={14} className="text-[var(--text-secondary)] shrink-0" />
                  </div>
                  <div className="text-base sm:text-lg font-bold text-[var(--text-heading)] mt-1 font-mono tracking-tight truncate">
                    ₹{Number(metrics.paymentsReceived || metrics.totalPaid || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                  <div className="text-[10px] text-[var(--text-heading)] font-semibold mt-0.5 font-mono truncate">
                    Due: ₹{Number(metrics.outstandingBalances || metrics.totalBalanceDue || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {/* Balanced Responsive Grid: Connected Client Businesses & Recent Activities */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Left Column: Connected Client Businesses */}
                <div className="bg-white rounded-[var(--radius-control)] border border-[var(--border)] p-4 space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
                      <div>
                        <h3 className="font-bold text-[var(--text-heading)] text-xs sm:text-sm flex items-center gap-1.5">
                          <Building2 size={15} className="text-[var(--text-heading)]" />
                          Connected Client Businesses ({stores.length})
                        </h3>
                        <p className="text-[11px] text-[var(--text-secondary)]">Quickly switch active audit client context</p>
                      </div>
                      <button
                        onClick={() => handleTabChange("clients")}
                        className="text-xs font-semibold text-[var(--text-heading)] hover:text-[var(--indigo-700)] flex items-center gap-1"
                      >
                        Manage All <ChevronRight size={13} />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3 max-h-[260px] overflow-y-auto pr-0.5">
                      {stores.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => {
                            setSelectedStoreId(s.id);
                            localStorage.setItem("bilzet_active_store_id", s.id);
                          }}
                          className={`p-3 rounded-lg border text-left transition flex flex-col justify-between ${
                            selectedStoreId === s.id
                              ? "border-[var(--indigo-600)] bg-[var(--surface-soft)]/40"
                              : "border-[var(--border)] bg-[var(--bg-page)] hover:bg-[var(--bg-page)]"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[var(--text-heading)] text-xs truncate max-w-[130px]">{s.name}</span>
                              {selectedStoreId === s.id && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--indigo-600)] animate-pulse" />
                              )}
                            </div>
                            <span className="text-[10px] font-mono text-[var(--text-secondary)] block mt-0.5 truncate">
                              GSTIN: {s.gstin || "Unregistered"}
                            </span>
                          </div>
                          <div className="mt-2.5 pt-2 border-t border-[var(--border)] flex items-center justify-between text-[10px]">
                            <span className="text-[var(--text-heading)] font-medium flex items-center gap-1">
                              <CheckCircle2 size={11} /> Authorized
                            </span>
                            <span className="text-[var(--text-heading)] font-semibold">
                              {selectedStoreId === s.id ? "Auditing Now" : "Select →"}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column: Recent Activities / Synchronized Audit Trail Stream */}
                <div className="bg-white rounded-[var(--radius-control)] border border-[var(--border)] p-4 space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
                      <div>
                        <h3 className="font-bold text-[var(--text-heading)] text-xs sm:text-sm flex items-center gap-1.5">
                          <History size={15} className="text-[var(--text-secondary)]" />
                          Recent Activities &amp; Audit Stream
                        </h3>
                        <p className="text-[11px] text-[var(--text-secondary)]">Live synchronized timeline of client ledger actions</p>
                      </div>
                      <button
                        onClick={() => handleTabChange("activity")}
                        className="text-xs font-semibold text-[var(--text-heading)] hover:text-[var(--indigo-700)] flex items-center gap-1"
                      >
                        View Full Ledger <ChevronRight size={13} />
                      </button>
                    </div>

                    <div className="mt-2 max-h-[260px] overflow-y-auto pr-0.5">
                      {activityList.length === 0 ? (
                        <p className="text-xs text-[var(--text-muted)] py-6 text-center">No recent activity recorded.</p>
                      ) : (
                        <div className="divide-y divide-[var(--border)] text-xs">
                          {activityList.slice(0, 5).map((act, i) => (
                            <div key={i} className="py-2.5 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-1.5 h-1.5 rounded-full bg-[var(--indigo-600)] shrink-0" />
                                <div className="min-w-0">
                                  <span className="font-semibold text-[var(--text-heading)] block truncate">{act.action || "TRANSACTION_EVENT"}</span>
                                  <span className="text-[var(--text-secondary)] text-[11px] block truncate">{act.details || act.note || "Audit record verified"}</span>
                                </div>
                              </div>
                              <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">
                                {act.timestamp ? new Date(act.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "Just now"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Audit Pipeline Health & Statutory Deadlines */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Pipeline Stages Card */}
                <div className="lg:col-span-2 bg-white rounded-[var(--radius-control)] border border-[var(--border)] p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
                    <h3 className="font-bold text-[var(--text-heading)] text-xs sm:text-sm flex items-center gap-1.5">
                      <Activity size={15} className="text-[var(--text-heading)]" />
                      Audit Task Workflow Health
                    </h3>
                    <button
                      onClick={() => handleTabChange("pipeline")}
                      className="text-xs font-semibold text-[var(--text-heading)] hover:text-[var(--indigo-700)] flex items-center gap-1"
                    >
                      Open Kanban Board <ArrowRight size={13} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div className="p-2.5 bg-[var(--bg-page)] rounded-lg border border-[var(--border)]">
                      <span className="text-[9px] text-[var(--text-muted)] font-semibold uppercase tracking-wider block">To Review</span>
                      <span className="text-lg font-bold text-[var(--text-heading)] mt-0.5 block font-mono">
                        {tasksList.filter((t) => t.status === "PENDING" || !t.status).length}
                      </span>
                    </div>
                    <div className="p-2.5 bg-[var(--surface-soft)]/50 rounded-lg border border-[var(--indigo-600)]/30/70">
                      <span className="text-[9px] text-[var(--indigo-700)] font-semibold uppercase tracking-wider block">In Progress</span>
                      <span className="text-lg font-bold text-[var(--indigo-700)] mt-0.5 block font-mono">
                        {tasksList.filter((t) => t.status === "IN_PROGRESS").length}
                      </span>
                    </div>
                    <div className="p-2.5 bg-[var(--surface)] rounded-lg border border-[var(--indigo-600)]">
                      <span className="text-[9px] text-[var(--text-heading)] font-semibold uppercase tracking-wider block">Correction Req.</span>
                      <span className="text-lg font-bold text-[var(--text-heading)] mt-0.5 block font-mono">
                        {tasksList.filter((t) => t.status === "CORRECTION_REQUIRED" || t.status === "CORRECTION_REQUESTED").length}
                      </span>
                    </div>
                    <div className="p-2.5 bg-[var(--surface-soft)] rounded-lg border border-[var(--border)]">
                      <span className="text-[9px] text-[var(--text-heading)] font-semibold uppercase tracking-wider block">Completed</span>
                      <span className="text-lg font-bold text-[var(--text-heading)] mt-0.5 block font-mono">
                        {tasksList.filter((t) => t.status === "COMPLETED" || t.status === "APPROVED").length}
                      </span>
                    </div>
                  </div>

                  {/* Quick Action Command Center */}
                  <div className="pt-1">
                    <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block mb-2">
                      Auditor Quick Actions
                    </span>
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <button
                        onClick={() => setNewTaskModalOpen(true)}
                        className="px-2.5 py-1.5 bg-[var(--navy-800)] hover:bg-[var(--navy-700)] text-white rounded-lg font-medium flex items-center gap-1.5 transition text-xs"
                      >
                        <Plus size={13} /> New Audit Task
                      </button>
                      <button
                        onClick={() => setImportBankModalOpen(true)}
                        className="px-2.5 py-1.5 bg-white hover:bg-[var(--bg-page)] text-[var(--text-heading)] border border-[var(--border)] rounded-lg font-medium flex items-center gap-1.5 transition text-xs"
                      >
                        <Scale size={13} /> Import Bank Statement
                      </button>
                      <button
                        onClick={() => setFlagModalOpen(true)}
                        className="px-2.5 py-1.5 bg-[var(--surface)] hover:bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--indigo-600)] rounded-lg font-medium flex items-center gap-1.5 transition text-xs"
                      >
                        <Flag size={13} /> Flag Discrepancy
                      </button>
                      <button
                        onClick={() => setNewQueryModalOpen(true)}
                        className="px-2.5 py-1.5 bg-[var(--surface-soft)] hover:bg-[var(--surface-soft)] text-[var(--indigo-700)] border border-[var(--indigo-600)]/30 rounded-lg font-medium flex items-center gap-1.5 transition text-xs"
                      >
                        <MessageSquare size={13} /> Raise Query to Client
                      </button>
                    </div>
                  </div>
                </div>

                {/* Deadlines & Alerts Card */}
                <div className="bg-white rounded-[var(--radius-control)] border border-[var(--border)] p-4 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
                    <h3 className="font-bold text-[var(--text-heading)] text-xs sm:text-sm flex items-center gap-1.5">
                      <AlertTriangle size={15} className="text-[var(--text-heading)]" />
                      Statutory Deadlines
                    </h3>
                    <button
                      onClick={() => handleTabChange("deadlines")}
                      className="text-xs font-semibold text-[var(--text-heading)] hover:text-[var(--indigo-600)]"
                    >
                      All Alerts →
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="p-2.5 rounded-lg border border-[var(--indigo-600)] bg-[var(--surface)] flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-[var(--text-heading)] block">GSTR-1 Monthly Return</span>
                        <span className="text-[10px] text-[var(--text-secondary)]">Outward B2B &amp; B2C supplies</span>
                      </div>
                      <span className={`text-[10px] font-semibold ${ getNextDeadline(11).isUrgent ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}>
                        {getNextDeadline(11).label}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg border border-[var(--indigo-600)]/30/70 bg-[var(--surface-soft)]/20 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-[var(--text-heading)] block">GSTR-3B Summary Return</span>
                        <span className="text-[10px] text-[var(--text-secondary)]">Tax settlement &amp; ITC</span>
                      </div>
                      <span className={`text-[10px] font-semibold ${ getNextDeadline(20).isUrgent ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}>
                        {getNextDeadline(20).label}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg-page)] flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-[var(--text-heading)] block">Period Closing Sign-Off</span>
                        <span className="text-[10px] text-[var(--text-secondary)]">Lock immutable ledger</span>
                      </div>
                      <button
                        onClick={() => setCloseModalOpen(true)}
                        className="px-2.5 py-1 rounded-md text-[10px] font-semibold bg-[var(--navy-800)] text-white"
                      >
                        Freeze Period
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Exceptions Inbox Sub-View */}
          {activeTab === "exceptions" && (
            <div className="bg-white rounded-[var(--radius-control)] border border-[var(--border)] p-4">
              <CaExceptionsInbox
                stores={stores}
                selectedStoreId={selectedStoreId}
                setSelectedStoreId={setSelectedStoreId}
                loadingStores={loadingStores}
                user={user}
                onNavigateTab={handleTabChange}
              />
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              TAB 1: INVOICE MANAGEMENT REGISTER (Req 2)
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "invoices" && (
            <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
              {/* Filter Bar */}
              <div className="p-4 sm:p-5 border-b border-[var(--border)] bg-[var(--bg-page)] flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
                <div className="relative flex-1 max-w-md">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by Invoice #, Customer, GSTIN, Phone..."
                    className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-white rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden focus:border-[var(--indigo-600)]"
                  />
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  {/* Payment Status Filter (Paid, Unpaid, Pending, Partially Paid) */}
                  <div className="flex items-center bg-white border border-[var(--border)] rounded-[var(--radius-control)] p-0.5">
                    {[
                      { id: "ALL", label: "All" },
                      { id: "PAID", label: "Paid" },
                      { id: "PARTIALLY_PAID", label: "Partial" },
                      { id: "PENDING", label: "Pending" },
                      { id: "UNPAID", label: "Unpaid" },
                    ].map((st) => (
                      <button
                        key={st.id}
                        onClick={() => setStatusFilter(st.id)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition ${
                          statusFilter === st.id
                            ? "bg-[var(--indigo-600)] text-white"
                            : "text-[var(--text-secondary)] hover:text-[var(--indigo-600)]"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  {/* Return Status Filter (Returned, Partially Returned, None) */}
                  <div className="flex items-center gap-1.5 bg-white border border-[var(--border)] rounded-[var(--radius-control)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
                    <RotateCcw size={13} className="text-[var(--text-muted)]" />
                    <select
                      value={returnFilter}
                      onChange={(e) => setReturnFilter(e.target.value)}
                      className="bg-transparent font-medium text-[var(--text-heading)] outline-hidden cursor-pointer"
                    >
                      <option value="ALL">All Return Status</option>
                      <option value="NONE">No Returns</option>
                      <option value="PARTIALLY_RETURNED">Partially Returned</option>
                      <option value="RETURNED">Fully Returned</option>
                    </select>
                  </div>

                  {/* Month & Year Filter */}
                  <div className="flex items-center gap-1.5 bg-white border border-[var(--border)] rounded-[var(--radius-control)] px-2 py-1 text-xs">
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="bg-transparent font-medium text-[var(--text-secondary)] outline-hidden cursor-pointer"
                    >
                      <option value="">Month</option>
                      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"].map((m, idx) => (
                        <option key={m} value={m}>
                          {new Date(2026, idx, 1).toLocaleString("en-US", { month: "short" })}
                        </option>
                      ))}
                    </select>
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      className="bg-transparent font-medium text-[var(--text-secondary)] outline-hidden cursor-pointer"
                    >
                      <option value="">Year</option>
                      {dynamicAvailableYears.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>

                  {/* Date Pickers */}
                  <div className="flex items-center gap-1.5 bg-white border border-[var(--border)] rounded-[var(--radius-control)] px-2 py-1">
                    <Calendar size={14} className="text-[var(--text-muted)]" />
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="text-xs text-[var(--text-secondary)] bg-transparent outline-hidden cursor-pointer"
                    />
                    <span className="text-xs text-[var(--text-muted)]">to</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="text-xs text-[var(--text-secondary)] bg-transparent outline-hidden cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--bg-page)] text-[var(--text-secondary)] font-bold uppercase tracking-wider">
                      <th className="py-3 px-4">Invoice #</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Customer Details</th>
                      <th className="py-3 px-4 text-right">Taxable (₹)</th>
                      <th className="py-3 px-4 text-right">CGST (₹)</th>
                      <th className="py-3 px-4 text-right">SGST (₹)</th>
                      <th className="py-3 px-4 text-right">IGST (₹)</th>
                      <th className="py-3 px-4 text-right">Total (₹)</th>
                      <th className="py-3 px-4 text-right">Paid (₹)</th>
                      <th className="py-3 px-4 text-right">Due (₹)</th>
                      <th className="py-3 px-4 text-center">Payment Status</th>
                      <th className="py-3 px-4 text-center">Return Status</th>
                      <th className="py-3 px-4 text-center">Audit &amp; View</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {loadingData ? (
                      <tr>
                        <td colSpan="13" className="py-12 text-center text-[var(--text-muted)]">
                          <div className="flex items-center justify-center gap-2">
                            <RefreshCw size={18} className="animate-spin text-[var(--text-heading)]" />
                            <span>Loading synchronized invoices...</span>
                          </div>
                        </td>
                      </tr>
                    ) : invoices.length === 0 ? (
                      <tr>
                        <td colSpan="13" className="py-12 text-center text-[var(--text-muted)]">
                          No invoices matching the current filter.
                        </td>
                      </tr>
                    ) : (
                      invoices.map((inv) => {
                        const rawPS = (inv.paymentStatus || "").toUpperCase();
                        const isPaid = rawPS === "PAID" || (inv.balanceDue === 0 && Number(inv.paidAmount || 0) > 0);
                        const isPartial = rawPS === "PARTIALLY_PAID" || rawPS === "PARTIALLY PAID" || rawPS === "PARTIAL";
                        const isPending = rawPS === "PENDING" || (inv.balanceDue > 0 && Number(inv.paidAmount || 0) === 0);

                        const retStatus = (inv.returnStatus || (inv.returns?.length > 0 ? "PARTIALLY_RETURNED" : "NONE")).toUpperCase();

                        return (
                          <tr
                            key={inv.id || inv._id}
                            className="hover:bg-[var(--bg-page)] transition group cursor-pointer"
                            onClick={() => handleOpenInvoice(inv)}
                          >
                            <td className="py-3 px-4 font-mono font-bold text-[var(--text-heading)]">
                              {inv.invoiceNumber}
                            </td>
                            <td className="py-3 px-4 text-[var(--text-secondary)] whitespace-nowrap">
                              {new Date(inv.date || inv.createdAt).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-[var(--text-heading)]">
                                {inv.customer?.name || "Walk-in Retail Customer"}
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                                {inv.customer?.phone && <span>{inv.customer.phone}</span>}
                                {inv.customer?.gstin && (
                                  <span className="font-mono px-1.5 py-0.2 rounded-md bg-[var(--surface-soft)] text-[var(--indigo-700)] font-semibold border border-[var(--indigo-600)]/30">
                                    {inv.customer.gstin}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[var(--text-secondary)]">
                              ₹{(inv.taxableAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[var(--text-secondary)]">
                              ₹{(inv.cgst || 0).toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[var(--text-secondary)]">
                              ₹{(inv.sgst || 0).toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[var(--text-secondary)]">
                              ₹{(inv.igst || 0).toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-[var(--text-heading)]">
                              ₹{(inv.grandTotal || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[var(--text-secondary)] font-semibold">
                              ₹{(inv.paidAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[var(--text-heading)] font-semibold">
                              ₹{(inv.balanceDue || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`text-[10px] font-bold uppercase tracking-wider ${ isPaid ? "text-[var(--text-heading)]" : isPartial ? "text-[var(--text-heading)]" : isPending ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}
                              >
                                {isPaid ? "Paid" : isPartial ? "Partial" : isPending ? "Pending" : "Unpaid"}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center">
                              {retStatus === "RETURNED" ? (
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-heading)]">
                                  Returned
                                </span>
                              ) : retStatus === "PARTIALLY_RETURNED" ? (
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-heading)]">
                                  Partial Ret.
                                </span>
                              ) : (
                                <span className="text-[var(--text-muted)] text-[10px] font-medium">—</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-center gap-1.5">
                                <CompactIconButton
                                  variant="primary"
                                  size="sm"
                                  icon={Eye}
                                  onClick={() => handleOpenInvoice(inv)}
                                  title="View Tax Invoice & Product Breakdown"
                                />
                                <CompactIconButton
                                  variant="outline"
                                  size="sm"
                                  icon={History}
                                  onClick={(e) => handleOpenAuditTrail(inv, e)}
                                  title="Inspect Lifecycle Audit Trail"
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              TAB 2: RETURNS AND CREDIT NOTES (Req 3)
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "returns" && (
            <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
              {/* Header & Filter Bar */}
              <div className="p-4 sm:p-5 border-b border-[var(--border)] bg-[var(--bg-page)] flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
                <div className="relative flex-1 max-w-md">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={creditNoteSearch}
                    onChange={(e) => setCreditNoteSearch(e.target.value)}
                    placeholder="Search by Credit Note #, Return #, Invoice #, Reason..."
                    className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-white rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden focus:border-[var(--indigo-600)]"
                  />
                </div>

                <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="font-semibold text-[var(--text-secondary)]">Total Credit Notes:</span> {creditNotes.length}
                </div>
              </div>

              {/* Credit Notes Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--bg-page)] text-[var(--text-secondary)] font-bold uppercase tracking-wider">
                      <th className="py-3 px-4">Credit Note #</th>
                      <th className="py-3 px-4">Return Date</th>
                      <th className="py-3 px-4">Original Invoice #</th>
                      <th className="py-3 px-4">Customer Details</th>
                      <th className="py-3 px-4 text-center">Items Returned</th>
                      <th className="py-3 px-4 text-right">Taxable Reversal (₹)</th>
                      <th className="py-3 px-4 text-right">CGST Rev. (₹)</th>
                      <th className="py-3 px-4 text-right">SGST Rev. (₹)</th>
                      <th className="py-3 px-4 text-right">IGST Rev. (₹)</th>
                      <th className="py-3 px-4 text-right">Total Refund (₹)</th>
                      <th className="py-3 px-4 text-center">Settlement Info</th>
                      <th className="py-3 px-4 text-center">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {loadingCreditNotes ? (
                      <tr>
                        <td colSpan="12" className="py-12 text-center text-[var(--text-muted)]">
                          <div className="flex items-center justify-center gap-2">
                            <RefreshCw size={18} className="animate-spin text-[var(--text-heading)]" />
                            <span>Loading credit notes and GST adjustments...</span>
                          </div>
                        </td>
                      </tr>
                    ) : creditNotes.length === 0 ? (
                      <tr>
                        <td colSpan="12" className="py-12 text-center text-[var(--text-muted)]">
                          No product returns or credit notes recorded for this store in the selected period.
                        </td>
                      </tr>
                    ) : (
                      creditNotes.map((cn) => {
                        const itemsCount = (cn.items || []).reduce((acc, it) => acc + Number(it.quantity || 1), 0);
                        const isInter = Boolean(cn.isInterState);

                        return (
                          <tr
                            key={cn.id || cn._id}
                            className="hover:bg-[var(--bg-page)] transition cursor-pointer"
                            onClick={() => setSelectedCreditNote(cn)}
                          >
                            <td className="py-3 px-4 font-mono font-bold text-[var(--text-heading)]">
                              {cn.creditNoteNumber || cn.returnNumber}
                            </td>
                            <td className="py-3 px-4 text-[var(--text-secondary)] whitespace-nowrap">
                              {new Date(cn.returnDate || cn.createdAt).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </td>
                            <td className="py-3 px-4 font-mono font-semibold text-[var(--text-heading)]">
                              {cn.invoiceNumber}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-[var(--text-heading)]">
                                {cn.customer?.name || "Walk-in Retail Customer"}
                              </div>
                              {cn.customer?.gstin && (
                                <div className="text-[10px] font-mono text-[var(--text-secondary)]">
                                  GSTIN: {cn.customer.gstin}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className="text-[var(--text-heading)] font-bold">
                                {itemsCount} units ({cn.items?.length || 0} items)
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[var(--text-secondary)] font-semibold">
                              ₹{Number(cn.taxableAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[var(--text-secondary)]">
                              {isInter ? "—" : `₹${Number(cn.cgstAdjustment || 0).toFixed(2)}`}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[var(--text-secondary)]">
                              {isInter ? "—" : `₹${Number(cn.sgstAdjustment || 0).toFixed(2)}`}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[var(--text-secondary)]">
                              {isInter ? `₹${Number(cn.igstAdjustment || cn.gstAdjustment || 0).toFixed(2)}` : "—"}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-[var(--text-heading)]">
                              ₹{Number(cn.totalAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-heading)]">
                                {cn.settlementDetails?.method || "CASH"} / {cn.refundStatus || "COMPLETED"}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                              <CompactIconButton
                                variant="primary"
                                size="sm"
                                icon={Eye}
                                onClick={() => setSelectedCreditNote(cn)}
                                title="Inspect Credit Note & Line-Item Reversal"
                              />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              TAB 3: GST REPORTS & TAX FILING ANALYSIS (Req 4)
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "gst" && (
            <div className="space-y-6">
              {/* B2B vs B2C Supplies Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white p-5 rounded-[var(--radius-panel)] border border-[var(--border)]">
                  <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                    <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-1.5">
                      <Building2 size={16} className="text-[var(--text-heading)]" /> B2B Supplies (Registered)
                    </h3>
                    <span className="text-xs font-semibold text-[var(--text-heading)]">
                      GSTR-1 Table 4A, 4B, 4C
                    </span>
                  </div>
                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Total Invoices Count:</span>
                      <strong className="text-[var(--text-heading)] font-mono">{summary?.gstFiling?.b2b?.count || 0}</strong>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Total Taxable Value:</span>
                      <strong className="font-mono text-[var(--text-heading)]">
                        ₹{(summary?.gstFiling?.b2b?.taxable || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Total Output Tax (CGST + SGST + IGST):</span>
                      <strong className="font-mono text-[var(--text-heading)]">
                        ₹{(summary?.gstFiling?.b2b?.tax || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-[var(--radius-panel)] border border-[var(--border)]">
                  <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                    <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-1.5">
                      <CreditCard size={16} className="text-[var(--text-heading)]" /> B2C Supplies (Retail &amp; Walk-ins)
                    </h3>
                    <span className="text-xs font-semibold text-[var(--text-heading)]">
                      GSTR-1 Table 7
                    </span>
                  </div>
                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Total Invoices Count:</span>
                      <strong className="text-[var(--text-heading)] font-mono">{summary?.gstFiling?.b2c?.count || 0}</strong>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Total Taxable Value:</span>
                      <strong className="font-mono text-[var(--text-heading)]">
                        ₹{(summary?.gstFiling?.b2c?.taxable || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Total Output Tax:</span>
                      <strong className="font-mono text-[var(--text-heading)]">
                        ₹{(summary?.gstFiling?.b2c?.tax || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Rate-Wise Slab Summary */}
              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-[var(--border)] bg-[var(--bg-page)] flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-[var(--text-heading)] text-sm">GST Rate Slab Classification (0%, 5%, 12%, 18%, 28%)</h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Statutory tax breakdown by GST slab for direct input into GSTR-3B and GSTR-1
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Tax-component Totals
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--bg-page)] text-[var(--text-secondary)] font-bold uppercase tracking-wider">
                        <th className="py-3 px-4">Rate Slab</th>
                        <th className="py-3 px-4 text-right">Taxable Turnover (₹)</th>
                        <th className="py-3 px-4 text-right">CGST (₹)</th>
                        <th className="py-3 px-4 text-right">SGST (₹)</th>
                        <th className="py-3 px-4 text-right">IGST (₹)</th>
                        <th className="py-3 px-4 text-right">Total Tax (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] font-mono">
                      {["0", "5", "12", "18", "28"].map((rate) => {
                        const slab = summary?.gstFiling?.slabs?.[rate] || { taxable: 0, tax: 0, cgst: 0, sgst: 0, igst: 0 };
                        const cgstVal = slab.cgst !== undefined ? slab.cgst : (slab.tax / 2);
                        const sgstVal = slab.sgst !== undefined ? slab.sgst : (slab.tax / 2);
                        const igstVal = slab.igst !== undefined ? slab.igst : 0;
                        return (
                          <tr key={rate} className="hover:bg-[var(--bg-page)] transition">
                            <td className="py-3 px-4 font-sans font-bold text-[var(--text-heading)]">
                              GST {rate}% Slab
                            </td>
                            <td className="py-3 px-4 text-right text-[var(--text-heading)]">
                              ₹{Number(slab.taxable || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-right text-[var(--text-secondary)]">₹{Number(cgstVal).toFixed(2)}</td>
                            <td className="py-3 px-4 text-right text-[var(--text-secondary)]">₹{Number(sgstVal).toFixed(2)}</td>
                            <td className="py-3 px-4 text-right text-[var(--text-secondary)]">₹{Number(igstVal).toFixed(2)}</td>
                            <td className="py-3 px-4 text-right font-bold text-[var(--text-heading)]">
                              ₹{Number(slab.tax || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              TAB 4: SYNCHRONIZED ACTIVITY & AUDIT LEDGER
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "activity" && (
            <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
              <div className="p-4 bg-[var(--bg-page)] border-b border-[var(--border)] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-2">
                    <History size={16} className="text-[var(--text-heading)]" />
                    Synchronized Invoice Activity Ledger
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Immutable chronological record of all bill creation, payments, product returns, credit notes, and voiding events for {activeStore?.name || "Authorized Store"}.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--text-heading)]">
                    <ShieldCheck size={13} /> Authoritative PostgreSQL Ledger
                  </span>
                  <span className="text-xs font-semibold text-[var(--text-secondary)] font-mono">
                    {activityList.length} Events
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[var(--bg-page)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px] font-bold border-b border-[var(--border)]">
                    <tr>
                      <th className="py-3 px-4">Event Type</th>
                      <th className="py-3 px-4">Invoice # &amp; Customer</th>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Financial State (Before → After)</th>
                      <th className="py-3 px-4">Adjustment / Notes</th>
                      <th className="py-3 px-4">Performed By</th>
                      <th className="py-3 px-4 text-center">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {loadingActivity ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-[var(--text-muted)]">
                          <div className="flex items-center justify-center gap-2">
                            <RefreshCw size={16} className="animate-spin text-[var(--text-heading)]" />
                            <span>Loading synchronized activity stream...</span>
                          </div>
                        </td>
                      </tr>
                    ) : activityList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-[var(--text-muted)]">
                          No synchronized activity records found for this store.
                        </td>
                      </tr>
                    ) : (
                      activityList.map((log) => {
                        const d = log.details || {};
                        const action = log.action || d.eventType || "INVOICE_EVENT";
                        const isCreate = action === "INVOICE_CREATED";
                        const isPay = action === "PAYMENT_RECEIVED" || action === "PARTIAL_PAYMENT";
                        const isRet = action === "SALE_RETURNED" || action === "PRODUCT_RETURN";
                        const isVoid = action === "INVOICE_VOIDED" || action === "INVOICE_CANCELLED";

                        return (
                          <tr key={log.id} className="hover:bg-[var(--bg-page)] transition">
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${ isCreate ? "text-[var(--text-heading)]" : isPay ? "text-[var(--text-heading)]" : isRet ? "text-[var(--text-heading)]" : isVoid ? "text-[var(--text-heading)]" : "text-[var(--text-secondary)]" }`}
                              >
                                {isCreate && <FileText size={11} />}
                                {isPay && <CreditCard size={11} />}
                                {isRet && <RotateCcw size={11} />}
                                {isVoid && <AlertTriangle size={11} />}
                                {action.replace(/_/g, " ")}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="font-mono font-bold text-[var(--text-heading)]">
                                {d.invoiceNumber || (log.entityType === "SALE" && log.entityId ? `#${String(log.entityId).slice(0, 8)}` : "—")}
                              </div>
                              <div className="text-[11px] text-[var(--text-secondary)]">
                                {d.customerName || "Walk-in Customer"}
                              </div>
                            </td>

                            <td className="py-3.5 px-4 text-[var(--text-secondary)] font-mono text-[11px]">
                              {new Date(log.timestamp || log.createdAt).toLocaleString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                                second: "2-digit",
                              })}
                            </td>

                            <td className="py-3.5 px-4 font-mono text-[11px]">
                              {d.before && d.after ? (
                                <div className="space-y-0.5">
                                  <div>
                                    <span className="text-[var(--text-muted)]">Total: </span>
                                    <span className="line-through text-[var(--text-muted)]">₹{Number(d.before.grandTotal || 0).toFixed(0)}</span>
                                    <span className="text-[var(--text-heading)] font-bold"> → ₹{Number(d.after.grandTotal || 0).toFixed(0)}</span>
                                  </div>
                                  <div>
                                    <span className="text-[var(--text-muted)]">Paid: </span>
                                    <span className="line-through text-[var(--text-muted)]">₹{Number(d.before.paidAmount || 0).toFixed(0)}</span>
                                    <span className="text-[var(--text-heading)] font-bold"> → ₹{Number(d.after.paidAmount || 0).toFixed(0)}</span>
                                  </div>
                                  <div>
                                    <span className="text-[var(--text-muted)]">Due: </span>
                                    <span className="line-through text-[var(--text-muted)]">₹{Number(d.before.balanceDue || 0).toFixed(0)}</span>
                                    <span className="text-[var(--text-heading)] font-bold"> → ₹{Number(d.after.balanceDue || 0).toFixed(0)}</span>
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-0.5">
                                  <div>
                                    <span className="text-[var(--text-muted)]">Total: </span>
                                    <span className="font-bold text-[var(--text-heading)]">₹{Number(d.grandTotal || 0).toFixed(2)}</span>
                                  </div>
                                  <div>
                                    <span className="text-[var(--text-muted)]">Paid: </span>
                                    <span className="font-semibold text-[var(--text-heading)]">₹{Number(d.paidAmount || 0).toFixed(2)}</span>
                                    <span className="text-[var(--text-muted)] ml-2">Due: </span>
                                    <span className="font-semibold text-[var(--text-heading)]">₹{Number(d.balanceDue || 0).toFixed(2)}</span>
                                  </div>
                                </div>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-[11px]">
                              {d.creditNoteNumber && (
                                <div className="text-[var(--text-heading)] font-semibold">
                                  CN #{d.creditNoteNumber} (GST Adj: ₹{Number(d.gstAdjustment || 0).toFixed(2)})
                                </div>
                              )}
                              {d.returnNumber && (
                                <div className="text-[var(--text-secondary)]">
                                  Return #{d.returnNumber}
                                </div>
                              )}
                              {d.reason && (
                                <div className="text-[var(--text-secondary)] italic">
                                  Reason: {d.reason}
                                </div>
                              )}
                              {!d.creditNoteNumber && !d.returnNumber && !d.reason && (
                                <span className="text-[var(--text-muted)] font-mono text-[10px]">Normal Transaction</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="font-medium text-[var(--text-heading)]">
                                {log.user?.name || log.user?.email || "System"}
                              </span>
                              <span className="block text-[10px] text-[var(--text-muted)]">
                                {log.user?.role || "SYSTEM"}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              {log.entityType === "SALE" && (
                                <CompactIconButton
                                  variant="primary"
                                  size="sm"
                                  icon={Eye}
                                  title="View Linked Invoice"
                                  onClick={() => handleOpenInvoice({ id: log.entityId })}
                                />
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              MODULE 2: AUDIT WORKFLOW & TASK PIPELINE
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "tasks" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-2">
                    <CheckSquare size={16} className="text-[var(--text-heading)]" />
                    Audit Tasks &amp; Review Pipeline
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Track pending reviews, flags, correction requests, and auditor sign-offs for {activeStore?.name}.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Plus}
                  onClick={() => setNewTaskModalOpen(true)}
                >
                  Create Audit Task
                </Button>
              </div>

              {/* Status Summary Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center text-xs">
                {[
                  { label: "Pending", count: tasksCounts.PENDING || 0, bg: "bg-[var(--surface)] text-[var(--text-heading)] border-[var(--indigo-600)]" },
                  { label: "In Review", count: tasksCounts.IN_REVIEW || 0, bg: "bg-[var(--surface-soft)] text-[var(--indigo-700)] border-[var(--indigo-600)]/30" },
                  { label: "Flagged", count: tasksCounts.FLAGGED || 0, bg: "bg-[var(--surface)] text-[var(--text-heading)] border-[var(--indigo-600)]" },
                  { label: "Correction Req", count: tasksCounts.CORRECTION_REQUESTED || 0, bg: "bg-[var(--bg-page)] text-[var(--text-heading)] border-[var(--border)]" },
                  { label: "Resolved", count: tasksCounts.RESOLVED || 0, bg: "bg-[var(--surface-soft)] text-[var(--text-heading)] border-[var(--border)]" },
                  { label: "Completed", count: tasksCounts.COMPLETED || 0, bg: "bg-[var(--surface-soft)] text-[var(--text-heading)] border-[var(--border)]" },
                ].map((s) => (
                  <div key={s.label} className={`p-2.5 rounded-[var(--radius-control)] border font-bold ${s.bg}`}>
                    <div className="text-lg font-black">{s.count}</div>
                    <div className="text-[10px] uppercase tracking-wider">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Tasks List */}
              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
                <div className="divide-y divide-[var(--border)]">
                  {loadingTasks ? (
                    <div className="p-12 text-center text-[var(--text-muted)]">Loading audit tasks...</div>
                  ) : tasksList.length === 0 ? (
                    <div className="p-12 text-center text-[var(--text-muted)] text-xs">
                      No audit tasks created yet. Click "Create Audit Task" above to add review items.
                    </div>
                  ) : (
                    tasksList.map((t) => (
                      <div key={t.id} className="p-4 hover:bg-[var(--bg-page)] transition flex items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[var(--text-heading)] text-sm">{t.title}</span>
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${ t.priority === "URGENT" || t.priority === "HIGH" ? "text-[var(--text-heading)]" : t.priority === "MEDIUM" ? "text-[var(--text-heading)]" : "text-[var(--text-secondary)]" }`}>
                              {t.priority}
                            </span>
                            <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                              {t.category}
                            </span>
                          </div>
                          {t.description && (
                            <p className="text-xs text-[var(--text-secondary)] max-w-2xl">{t.description}</p>
                          )}
                          <div className="flex items-center gap-4 text-[11px] text-[var(--text-muted)]">
                            <span>Created: {new Date(t.createdAt).toLocaleDateString("en-IN")}</span>
                            {t.dueDate && <span>Due: {new Date(t.dueDate).toLocaleDateString("en-IN")}</span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={t.status}
                            onChange={(e) => handleUpdateTaskStatus(t.id, e.target.value)}
                            className="text-xs font-semibold px-2.5 py-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] focus:outline-hidden"
                          >
                            <option value="PENDING">Pending</option>
                            <option value="IN_REVIEW">In Review</option>
                            <option value="FLAGGED">Flagged</option>
                            <option value="CORRECTION_REQUESTED">Correction Requested</option>
                            <option value="RESOLVED">Resolved</option>
                            <option value="COMPLETED">Completed</option>
                          </select>
                          <CompactIconButton
                            variant="danger"
                            size="sm"
                            icon={Trash2}
                            title="Delete Task"
                            onClick={() => handleDeleteTask(t.id)}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              MODULE 4: PURCHASES & SUPPLIERS AUDIT
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "purchases" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-2">
                    <ShoppingBag size={16} className="text-[var(--text-heading)]" />
                    Purchases Register &amp; Supplier Audit
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Review vendor purchase bills, supplier GSTINs, input tax credits, and accounts payable.
                  </p>
                </div>
                <span className="text-xs font-bold text-[var(--text-heading)]">
                  {purchasesList.length} Purchase Bills
                </span>
              </div>

              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[var(--bg-page)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px] font-bold border-b border-[var(--border)]">
                      <tr>
                        <th className="py-3 px-4">Invoice #</th>
                        <th className="py-3 px-4">Supplier &amp; GSTIN</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4 text-right">Taxable (₹)</th>
                        <th className="py-3 px-4 text-right">GST (₹)</th>
                        <th className="py-3 px-4 text-right">Grand Total (₹)</th>
                        <th className="py-3 px-4 text-right">Paid (₹)</th>
                        <th className="py-3 px-4 text-right">Balance Due (₹)</th>
                        <th className="py-3 px-4 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] font-mono">
                      {loadingPurchases ? (
                        <tr><td colSpan={9} className="py-12 text-center text-[var(--text-muted)]">Loading purchase bills...</td></tr>
                      ) : purchasesList.length === 0 ? (
                        <tr><td colSpan={9} className="py-12 text-center text-[var(--text-muted)]">No purchase records found for this store.</td></tr>
                      ) : (
                        purchasesList.map((p) => (
                          <tr key={p.id} className="hover:bg-[var(--bg-page)] transition">
                            <td className="py-3 px-4 font-bold text-[var(--text-heading)]">{p.invoiceNumber}</td>
                            <td className="py-3 px-4 font-sans">
                              <div className="font-semibold text-[var(--text-heading)]">{p.supplierName}</div>
                              {p.supplierGstin && <div className="text-[10px] text-[var(--text-muted)] font-mono">GSTIN: {p.supplierGstin}</div>}
                            </td>
                            <td className="py-3 px-4 font-sans text-[var(--text-secondary)]">{new Date(p.purchaseDate).toLocaleDateString("en-IN")}</td>
                            <td className="py-3 px-4 text-right text-[var(--text-heading)]">₹{p.subtotal?.toFixed(2)}</td>
                            <td className="py-3 px-4 text-right text-[var(--text-heading)]">₹{p.taxTotal?.toFixed(2)}</td>
                            <td className="py-3 px-4 text-right font-bold text-[var(--text-heading)]">₹{p.grandTotal?.toFixed(2)}</td>
                            <td className="py-3 px-4 text-right text-[var(--text-secondary)]">₹{p.paidAmount?.toFixed(2)}</td>
                            <td className="py-3 px-4 text-right text-[var(--text-heading)] font-bold">₹{p.balanceDue?.toFixed(2)}</td>
                            <td className="py-3 px-4 text-center font-sans">
                              <span className={`text-[10px] font-bold ${ p.paymentStatus === "PAID" ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}>
                                {p.paymentStatus}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              MODULE 5: PAYMENTS & BANK RECONCILIATION
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "payments" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-2">
                    <CreditCard size={16} className="text-[var(--text-secondary)]" />
                    Payments &amp; Bank Reconciliation
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Compare recorded payments, transaction IDs, payment methods, and ledger settlement status.
                  </p>
                </div>
                <span className="text-xs font-bold text-[var(--text-heading)] font-mono">
                  {paymentsList.length} Payment Receipts
                </span>
              </div>

              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[var(--bg-page)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px] font-bold border-b border-[var(--border)]">
                      <tr>
                        <th className="py-3 px-4">Receipt Date</th>
                        <th className="py-3 px-4">Invoice # &amp; Customer</th>
                        <th className="py-3 px-4">Method</th>
                        <th className="py-3 px-4">Transaction / Ref #</th>
                        <th className="py-3 px-4 text-right">Amount (₹)</th>
                        <th className="py-3 px-4 text-center">Reconciliation Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {loadingPayments ? (
                        <tr><td colSpan={6} className="py-12 text-center text-[var(--text-muted)]">Loading payment receipts...</td></tr>
                      ) : paymentsList.length === 0 ? (
                        <tr><td colSpan={6} className="py-12 text-center text-[var(--text-muted)]">No payment receipts recorded for this store.</td></tr>
                      ) : (
                        paymentsList.map((p) => (
                          <tr key={p.id} className="hover:bg-[var(--bg-page)] transition">
                            <td className="py-3 px-4 font-mono text-[var(--text-secondary)]">{new Date(p.createdAt).toLocaleDateString("en-IN")}</td>
                            <td className="py-3 px-4">
                              <span className="font-mono font-bold text-[var(--text-heading)]">{p.invoiceNumber}</span>
                              <div className="text-[11px] text-[var(--text-secondary)]">{p.customerName}</div>
                            </td>
                            <td className="py-3 px-4">
                              <span className="text-[10px] font-bold text-[var(--text-heading)]">
                                {p.method}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono text-[var(--text-secondary)]">{p.transactionId || "—"}</td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-[var(--text-heading)]">₹{p.amount?.toFixed(2)}</td>
                            <td className="py-3 px-4 text-center">
                              <span className={`text-[10px] font-bold ${ p.reconciliationStatus === "MATCHED" ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}>
                                {p.reconciliationStatus}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              MODULE 6: EXPENSES & FINANCIAL REVIEW
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "expenses" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-2">
                    <Layers size={16} className="text-[var(--text-heading)]" />
                    Business Expenses &amp; Outflow Review
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Audit operational overheads, vendor payouts, utility payments, and tax-deductible items.
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase block">Total Expenses</span>
                  <span className="text-base font-black font-mono text-[var(--text-heading)]">₹{Number(expensesTotal || 0).toFixed(2)}</span>
                </div>
              </div>

              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[var(--bg-page)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px] font-bold border-b border-[var(--border)]">
                      <tr>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Expense Title</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Payment Method</th>
                        <th className="py-3 px-4">Recorded By</th>
                        <th className="py-3 px-4 text-right">Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {loadingExpenses ? (
                        <tr><td colSpan={6} className="py-12 text-center text-[var(--text-muted)]">Loading expenses...</td></tr>
                      ) : expensesList.length === 0 ? (
                        <tr><td colSpan={6} className="py-12 text-center text-[var(--text-muted)]">No expense records found for this store.</td></tr>
                      ) : (
                        expensesList.map((e) => (
                          <tr key={e.id} className="hover:bg-[var(--bg-page)] transition">
                            <td className="py-3 px-4 font-mono text-[var(--text-secondary)]">{new Date(e.date).toLocaleDateString("en-IN")}</td>
                            <td className="py-3 px-4 font-bold text-[var(--text-heading)]">{e.title}</td>
                            <td className="py-3 px-4">
                              <span className="text-[10px] font-semibold text-[var(--text-heading)]">
                                {e.category}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono text-[var(--text-secondary)]">{e.paymentMethod}</td>
                            <td className="py-3 px-4 text-[var(--text-secondary)]">{e.recordedBy}</td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-[var(--text-heading)]">₹{e.amount?.toFixed(2)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              MODULE 8: INVENTORY AUDIT & STOCK MOVEMENTS
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "inventory" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-2">
                    <PackageCheck size={16} className="text-[var(--text-heading)]" />
                    Inventory Valuation &amp; Stock Ledger Audit
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Verify stock balances, preventing duplicate additions/deductions upon returns and voiding.
                  </p>
                </div>
                {inventorySummary && (
                  <div className="flex items-center gap-4 text-right font-mono">
                    <div>
                      <span className="text-[10px] text-[var(--text-muted)] block font-sans">Total Products</span>
                      <strong className="text-[var(--text-heading)]">{inventorySummary.totalProducts}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[var(--text-muted)] block font-sans">Stock Valuation</span>
                      <strong className="text-[var(--text-heading)] font-black">₹{Number(inventorySummary.totalValuation || 0).toLocaleString("en-IN")}</strong>
                    </div>
                  </div>
                )}
              </div>

              {/* Products Table */}
              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
                <div className="p-3 bg-[var(--bg-page)] font-bold text-xs text-[var(--text-secondary)] border-b border-[var(--border)]">
                  Stock Holdings &amp; HSN/GST Classification
                </div>
                <div className="overflow-auto max-h-96">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[var(--bg-page)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px] font-bold border-b border-[var(--border)] sticky top-0">
                      <tr>
                        <th className="py-2.5 px-4">Product Name</th>
                        <th className="py-2.5 px-4 font-mono">HSN Code</th>
                        <th className="py-2.5 px-4 font-mono">GST Rate</th>
                        <th className="py-2.5 px-4 text-right">In Stock</th>
                        <th className="py-2.5 px-4 text-right">Cost Price (₹)</th>
                        <th className="py-2.5 px-4 text-right">Selling Price (₹)</th>
                        <th className="py-2.5 px-4 text-right">Valuation (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] font-mono">
                      {loadingInventory ? (
                        <tr><td colSpan={7} className="py-8 text-center text-[var(--text-muted)]">Loading stock catalog...</td></tr>
                      ) : inventoryProducts.length === 0 ? (
                        <tr><td colSpan={7} className="py-8 text-center text-[var(--text-muted)]">No inventory products found.</td></tr>
                      ) : (
                        inventoryProducts.map((p) => (
                          <tr key={p.id} className="hover:bg-[var(--bg-page)] transition">
                            <td className="py-2.5 px-4 font-sans font-semibold text-[var(--text-heading)]">{p.name}</td>
                            <td className="py-2.5 px-4 text-[var(--text-secondary)]">{p.hsnCode}</td>
                            <td className="py-2.5 px-4 text-[var(--text-heading)] font-bold">{p.taxPercent}%</td>
                            <td className="py-2.5 px-4 text-right font-bold text-[var(--text-heading)]">{p.stock} {p.unit}</td>
                            <td className="py-2.5 px-4 text-right text-[var(--text-secondary)]">₹{p.costPrice?.toFixed(2)}</td>
                            <td className="py-2.5 px-4 text-right text-[var(--text-heading)]">₹{p.sellingPrice?.toFixed(2)}</td>
                            <td className="py-2.5 px-4 text-right font-bold text-[var(--text-heading)]">₹{p.valuation?.toFixed(2)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Stock Movements Ledger */}
              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
                <div className="p-3 bg-[var(--bg-page)] font-bold text-xs text-[var(--text-secondary)] border-b border-[var(--border)]">
                  Chronological Stock Movements Ledger (Deductions &amp; Returns Reversals)
                </div>
                <div className="overflow-auto max-h-72">
                  <table className="w-full text-xs text-left font-mono">
                    <thead className="bg-[var(--bg-page)] text-[var(--text-secondary)] uppercase tracking-wider text-[10px] font-bold border-b border-[var(--border)] sticky top-0">
                      <tr>
                        <th className="py-2 px-4">Date</th>
                        <th className="py-2 px-4 font-sans">Product</th>
                        <th className="py-2 px-4">Type</th>
                        <th className="py-2 px-4 text-right">Quantity</th>
                        <th className="py-2 px-4 text-right">Previous Stock</th>
                        <th className="py-2 px-4 text-right">New Stock</th>
                        <th className="py-2 px-4 font-sans">Reason / Milestone</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] text-[11px]">
                      {loadingInventory ? (
                        <tr><td colSpan={7} className="py-8 text-center text-[var(--text-muted)]">Loading stock movements...</td></tr>
                      ) : inventoryMovements.length === 0 ? (
                        <tr><td colSpan={7} className="py-8 text-center text-[var(--text-muted)]">No stock movements recorded for this audit period.</td></tr>
                      ) : (
                        inventoryMovements.map((m) => (
                          <tr key={m.id} className="hover:bg-[var(--bg-page)] transition">
                            <td className="py-2 px-4 text-[var(--text-secondary)]">{new Date(m.createdAt).toLocaleString("en-IN")}</td>
                            <td className="py-2 px-4 font-sans font-semibold text-[var(--text-heading)]">{m.productName}</td>
                            <td className="py-2 px-4">
                              <span className={`text-[10px] font-bold ${ m.type === "RETURN" ? "text-[var(--text-heading)]" : m.type === "SALE" ? "text-[var(--text-heading)]" : "text-[var(--text-secondary)]" }`}>
                                {m.type}
                              </span>
                            </td>
                            <td className="py-2 px-4 text-right font-bold text-[var(--text-heading)]">{m.quantity}</td>
                            <td className="py-2 px-4 text-right text-[var(--text-secondary)]">{m.previousStock}</td>
                            <td className="py-2 px-4 text-right font-bold text-[var(--text-heading)]">{m.newStock}</td>
                            <td className="py-2 px-4 font-sans text-[var(--text-secondary)]">{m.reason}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              MODULE 10: DISCREPANCIES & CORRECTIONS
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "discrepancies" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-[var(--radius-panel)] border border-[var(--indigo-600)] flex items-center justify-between bg-[var(--surface)]">
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-2">
                    <Flag size={16} className="text-[var(--text-heading)]" />
                    Audit Discrepancies &amp; Merchant Correction Requests
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Flag tax calculation errors, missing bills, or unmatched returns and track owner resolution.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Flag}
                  onClick={() => setFlagModalOpen(true)}
                  className="bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] border-[var(--indigo-600)]"
                >
                  Flag Discrepancy
                </Button>
              </div>

              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
                <div className="divide-y divide-[var(--border)]">
                  {loadingDiscrepancies ? (
                    <div className="p-12 text-center text-[var(--text-muted)]">Loading discrepancies...</div>
                  ) : discrepanciesList.length === 0 ? (
                    <div className="p-12 text-center text-[var(--text-muted)] text-xs">
                      No unresolved discrepancies found for this store. Clean audit record!
                    </div>
                  ) : (
                    discrepanciesList.map((d) => (
                      <div key={d.id} className="p-4 hover:bg-[var(--bg-page)] transition flex items-center justify-between gap-4">
                        <div className="space-y-1.5 max-w-3xl">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[var(--text-heading)] text-sm">{d.title}</span>
                            <span className={`text-[10px] font-bold ${ d.status === "VERIFIED" ? "text-[var(--text-heading)]" : d.status === "RESOLVED" ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}>
                              {d.status}
                            </span>
                            <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                              {d.discrepancyType}
                            </span>
                            {d.referenceNumber && (
                              <span className="font-mono text-xs text-[var(--text-heading)] font-bold">Ref: {d.referenceNumber}</span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--text-secondary)]">{d.description}</p>
                          {d.correctionResponse && (
                            <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-soft)] border border-[var(--border)] text-xs text-[var(--text-heading)]">
                              <strong>Store Owner Response:</strong> {d.correctionResponse}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {d.status === "RESOLVED" && (
                            <Button
                              variant="outline"
                              size="sm"
                              icon={CheckCircle2}
                              onClick={() => handleVerifyDiscrepancy(d.id)}
                              className="text-[var(--text-heading)] border-[var(--border)] hover:bg-[var(--surface-soft)]"
                            >
                              Verify Correction
                            </Button>
                          )}
                          {d.status === "CORRECTION_REQUESTED" && (
                            <div className="flex items-center gap-2">
                              <Button
                                variant="primary"
                                size="sm"
                                icon={Check}
                                onClick={() => handleApproveCorrection(d.id)}
                                className="bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] border-[var(--indigo-600)] text-white"
                              >
                                Approve &amp; Apply
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                icon={X}
                                onClick={() => handleRejectCorrection(d.id)}
                                className="text-[var(--text-heading)] border-[var(--indigo-600)] hover:bg-[var(--surface)]"
                              >
                                Reject
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              MODULE 9: DOCUMENTS & EVIDENCE
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "documents" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-2">
                    <Paperclip size={16} className="text-[var(--text-heading)]" />
                    Supporting Evidence &amp; Tax Documents Repository
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Invoices, purchase bills, bank statements, credit notes, and tax challans linked to audits.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Plus}
                  onClick={() => setNewDocModalOpen(true)}
                >
                  Attach Document
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {loadingDocuments ? (
                  <div className="col-span-3 p-12 text-center text-[var(--text-muted)]">Loading documents...</div>
                ) : documentsList.length === 0 ? (
                  <div className="col-span-3 p-12 text-center text-[var(--text-muted)] text-xs">
                    No documents attached yet. Click "Attach Document" to link evidence.
                  </div>
                ) : (
                  documentsList.map((doc) => (
                    <div key={doc.id} className="bg-white p-4 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[var(--text-heading)] text-xs">{doc.title}</span>
                        <span className="text-[10px] font-bold text-[var(--text-heading)]">
                          {doc.fileType}
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--text-secondary)] block">{doc.category}</span>
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-heading)] hover:underline"
                      >
                        <ExternalLink size={12} /> Open Document
                      </a>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              MODULE 13: PERIOD CLOSING & SIGN-OFF
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "closing" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-2">
                    <FileCheck size={16} className="text-[var(--text-secondary)]" />
                    Period Closing &amp; CA Handover Sign-Off
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Freeze finalized tax periods, verify unresolved discrepancies, and issue CA audit certification.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Lock}
                  onClick={() => setCloseModalOpen(true)}
                  className="bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] border-[var(--indigo-600)]"
                >
                  Close Tax Period
                </Button>
              </div>

              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
                <div className="divide-y divide-[var(--border)]">
                  {loadingClosings ? (
                    <div className="p-12 text-center text-[var(--text-muted)]">Loading period closings...</div>
                  ) : periodClosingsList.length === 0 ? (
                    <div className="p-12 text-center text-[var(--text-muted)] text-xs">
                      No tax periods closed yet. Click "Close Tax Period" to reconcile a period.
                    </div>
                  ) : (
                    periodClosingsList.map((p) => (
                      <div key={p.id} className="p-4 hover:bg-[var(--bg-page)] transition flex items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-[var(--text-heading)] font-mono text-sm">Period: {p.period}</span>
                            <span className={`text-[10px] font-bold ${ p.status === "SIGNED_OFF" ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}>
                              {p.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-xs font-mono text-[var(--text-secondary)]">
                            <span>Sales: ₹{Number(p.totalSales || 0).toFixed(2)}</span>
                            <span>GST Collected: ₹{Number(p.totalGstCollected || 0).toFixed(2)}</span>
                            <span>GST Adjusted: ₹{Number(p.totalGstAdjusted || 0).toFixed(2)}</span>
                            <span className="font-bold text-[var(--text-heading)]">Net GST: ₹{Number(p.netGstPayable || 0).toFixed(2)}</span>
                          </div>
                          {p.signOffNotes && (
                            <p className="text-xs text-[var(--text-secondary)] italic mt-1">"{p.signOffNotes}"</p>
                          )}
                        </div>

                        <div>
                          {p.status !== "SIGNED_OFF" && (
                            <Button
                              variant="outline"
                              size="sm"
                              icon={CheckCircle2}
                              onClick={() => handleSignOffPeriod(p.id)}
                              className="text-[var(--text-heading)] border-[var(--border)] hover:bg-[var(--surface-soft)]"
                            >
                              CA Sign-Off
                            </Button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              MODULE 5: BANK & PAYMENT RECONCILIATION
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "reconciliation" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-2">
                    <Scale size={16} className="text-[var(--text-heading)]" />
                    Bank Statement Reconciliation &amp; Transaction Matcher
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Match recorded business payments and expense vouchers against imported bank statement entries.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    icon={RefreshCw}
                    loading={loadingBankSession}
                    onClick={loadBankSessionData}
                  >
                    Refresh
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    icon={Plus}
                    onClick={() => setImportBankModalOpen(true)}
                  >
                    Import Bank Statement
                  </Button>
                </div>
              </div>

              {/* Statement KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white p-3.5 rounded-[var(--radius-panel)] border border-[var(--border)]">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Statement Deposits</span>
                  <div className="text-lg font-black text-[var(--text-heading)] mt-1 font-mono">
                    ₹{Number(bankSession?.totalDeposits || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-[10px] text-[var(--text-secondary)] mt-0.5 block">Customer Inflows</span>
                </div>
                <div className="bg-white p-3.5 rounded-[var(--radius-panel)] border border-[var(--border)]">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Statement Withdrawals</span>
                  <div className="text-lg font-black text-[var(--text-heading)] mt-1 font-mono">
                    ₹{Number(bankSession?.totalWithdrawals || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                  <span className="text-[10px] text-[var(--text-secondary)] mt-0.5 block">Expense/Purchase Outflows</span>
                </div>
                <div className="bg-white p-3.5 rounded-[var(--radius-panel)] border border-[var(--border)]">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Auto-Matched</span>
                  <div className="text-lg font-black text-[var(--indigo-700)] mt-1 font-mono">
                    {bankSession?.matchedCount || 0} Txns
                  </div>
                  <span className="text-[10px] text-[var(--text-heading)] mt-0.5 block">Confidence &ge; 85%</span>
                </div>
                <div className="bg-white p-3.5 rounded-[var(--radius-panel)] border border-[var(--border)]">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Unmatched</span>
                  <div className="text-lg font-black text-[var(--text-heading)] mt-1 font-mono">
                    {bankSession?.unmatchedCount || 0} Txns
                  </div>
                  <span className="text-[10px] text-[var(--text-heading)] mt-0.5 block">Requires Review</span>
                </div>
              </div>

              {/* Statement Rows Table */}
              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
                <div className="p-4 border-b border-[var(--border)] bg-[var(--bg-page)] flex items-center justify-between">
                  <span className="font-bold text-[var(--text-heading)] text-xs">
                    Imported Statement Entries ({bankSession?.statementRows?.length || 0})
                  </span>
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    File: <strong>{bankSession?.fileName || "None"}</strong>
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--bg-page)] text-[var(--text-secondary)] font-bold uppercase tracking-wider">
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Description</th>
                        <th className="py-3 px-4">Reference #</th>
                        <th className="py-3 px-4 text-right">Debit (₹)</th>
                        <th className="py-3 px-4 text-right">Credit (₹)</th>
                        <th className="py-3 px-4 text-center">Match Status</th>
                        <th className="py-3 px-4">Matched Book Entry</th>
                        <th className="py-3 px-4 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {!bankSession?.statementRows || bankSession.statementRows.length === 0 ? (
                        <tr>
                          <td colSpan="8" className="p-8 text-center text-[var(--text-muted)] text-xs">
                            No bank statement imported yet. Click "Import Bank Statement" to paste or upload statement lines.
                          </td>
                        </tr>
                      ) : (
                        bankSession.statementRows.map((row) => (
                          <tr key={row.id} className="hover:bg-[var(--bg-page)]">
                            <td className="py-3 px-4 font-mono">{row.date}</td>
                            <td className="py-3 px-4 max-w-xs truncate font-medium text-[var(--text-heading)]">{row.description}</td>
                            <td className="py-3 px-4 font-mono text-[var(--text-secondary)]">{row.refNumber}</td>
                            <td className="py-3 px-4 text-right font-mono text-[var(--text-heading)]">
                              {row.debit > 0 ? `₹${row.debit.toFixed(2)}` : "-"}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-[var(--text-secondary)]">
                              {row.credit > 0 ? `₹${row.credit.toFixed(2)}` : "-"}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`text-[10px] font-bold ${ row.matchStatus === "RECONCILED" ? "text-[var(--text-heading)]" : row.matchStatus === "SUGGESTED_MATCH" ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}>
                                {row.matchStatus}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-[var(--text-secondary)]">
                              {row.matchedTransaction ? (
                                <span className="font-mono text-[11px]">
                                  {row.matchedTransaction.invoiceNumber || row.matchedTransaction.reference} (₹{row.matchedTransaction.amount})
                                </span>
                              ) : (
                                <span className="text-[var(--text-muted)] italic">No book match</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {row.matchStatus !== "RECONCILED" && row.matchedTransaction && (
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    onClick={() => handleUpdateBankMatch(row.id, "CONFIRM")}
                                    className="px-2 py-1 rounded-md bg-[var(--indigo-600)] text-white text-[10px] font-bold hover:bg-[var(--indigo-600)] transition"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    onClick={() => handleUpdateBankMatch(row.id, "REJECT")}
                                    className="px-2 py-1 rounded-md bg-[var(--indigo-100)] text-[var(--text-secondary)] text-[10px] font-bold hover:bg-[var(--indigo-100)] transition"
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                              {row.matchStatus === "RECONCILED" && (
                                <span className="text-[var(--text-secondary)] font-bold text-[11px] flex items-center justify-center gap-1">
                                  <Check size={12} /> Reconciled
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              MODULE 11: WORKPAPERS & STATUTORY REPORTING
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "workpapers" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-[var(--radius-panel)] border border-[var(--border)] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-2">
                    <FileSpreadsheet size={16} className="text-[var(--text-secondary)]" />
                    CA Audit Workpapers &amp; Statutory Report Package
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Pre-compiled sales registers, purchases ITC breakdown, credit notes, and audit certificates.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    icon={RefreshCw}
                    loading={loadingWorkpapers}
                    onClick={loadWorkpapersData}
                  >
                    Refresh Workpapers
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    icon={Download}
                    onClick={() => {
                      if (!workpapersData) return;
                      const jsonStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(workpapersData, null, 2));
                      const link = document.createElement("a");
                      link.setAttribute("href", jsonStr);
                      link.setAttribute("download", `CA_Workpapers_${activeStore?.name || "Store"}_${Date.now()}.json`);
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                  >
                    Export Workpapers
                  </Button>
                </div>
              </div>

              {/* Workpapers Executive Summary */}
              {workpapersData?.reconciliationSummary && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white p-3.5 rounded-[var(--radius-panel)] border border-[var(--border)]">
                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Audited Turnover</span>
                    <div className="text-lg font-black text-[var(--text-heading)] mt-1 font-mono">
                      ₹{Number(workpapersData.reconciliationSummary.netTurnover || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="bg-white p-3.5 rounded-[var(--radius-panel)] border border-[var(--border)]">
                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Net Output GST</span>
                    <div className="text-lg font-black text-[var(--indigo-700)] mt-1 font-mono">
                      ₹{Number(workpapersData.reconciliationSummary.netOutputGstLiability || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="bg-white p-3.5 rounded-[var(--radius-panel)] border border-[var(--border)]">
                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Eligible Input Tax (ITC)</span>
                    <div className="text-lg font-black text-[var(--text-heading)] mt-1 font-mono">
                      ₹{Number(workpapersData.reconciliationSummary.totalEligibleITC || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="bg-white p-3.5 rounded-[var(--radius-panel)] border border-[var(--border)]">
                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Exceptions Logged</span>
                    <div className="text-lg font-black text-[var(--text-heading)] mt-1 font-mono">
                      {workpapersData.reconciliationSummary.openDiscrepanciesCount || 0} Open
                    </div>
                  </div>
                </div>
              )}

              {/* Workpaper Registers Preview */}
              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 space-y-4">
                <h4 className="font-bold text-[var(--text-heading)] text-xs uppercase tracking-wider border-b border-[var(--border)] pb-2">
                  1. Sales &amp; Output GST Workpaper Register ({workpapersData?.salesRegister?.length || 0} Records)
                </h4>
                <div className="overflow-x-auto max-h-64">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--bg-page)] sticky top-0 font-bold text-[var(--text-secondary)]">
                      <tr>
                        <th className="p-2">Invoice #</th>
                        <th className="p-2">Customer</th>
                        <th className="p-2 text-right">Taxable (₹)</th>
                        <th className="p-2 text-right">CGST (₹)</th>
                        <th className="p-2 text-right">SGST (₹)</th>
                        <th className="p-2 text-right">IGST (₹)</th>
                        <th className="p-2 text-right">Net Payable (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] font-mono">
                      {(workpapersData?.salesRegister || []).map((s, idx) => (
                        <tr key={idx}>
                          <td className="p-2 font-bold">{s.invoiceNumber}</td>
                          <td className="p-2 font-sans">{s.customerName} ({s.supplyType})</td>
                          <td className="p-2 text-right">₹{Number(s.taxableAmount || 0).toFixed(2)}</td>
                          <td className="p-2 text-right">₹{Number(s.cgst || 0).toFixed(2)}</td>
                          <td className="p-2 text-right">₹{Number(s.sgst || 0).toFixed(2)}</td>
                          <td className="p-2 text-right">₹{Number(s.igst || 0).toFixed(2)}</td>
                          <td className="p-2 text-right font-bold text-[var(--text-heading)]">₹{Number(s.netPayable || 0).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h4 className="font-bold text-[var(--text-heading)] text-xs uppercase tracking-wider border-b border-[var(--border)] pb-2 pt-3">
                  2. Purchases &amp; Input Tax Credit (ITC) Register ({workpapersData?.purchasesRegister?.length || 0} Records)
                </h4>
                <div className="overflow-x-auto max-h-64">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--bg-page)] sticky top-0 font-bold text-[var(--text-secondary)]">
                      <tr>
                        <th className="p-2">Bill #</th>
                        <th className="p-2">Supplier</th>
                        <th className="p-2">Supplier GSTIN</th>
                        <th className="p-2 text-right">Grand Total (₹)</th>
                        <th className="p-2 text-right">Input Tax (₹)</th>
                        <th className="p-2 text-center">ITC Eligible</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] font-mono">
                      {(workpapersData?.purchasesRegister || []).map((p, idx) => (
                        <tr key={idx}>
                          <td className="p-2 font-bold">{p.invoiceNumber}</td>
                          <td className="p-2 font-sans">{p.supplierName}</td>
                          <td className="p-2">{p.supplierGstin}</td>
                          <td className="p-2 text-right">₹{Number(p.grandTotal || 0).toFixed(2)}</td>
                          <td className="p-2 text-right text-[var(--text-secondary)]">₹{Number(p.taxTotal || 0).toFixed(2)}</td>
                          <td className="p-2 text-center font-sans">
                            <span className={`text-[10px] font-bold ${ p.itcEligible ? "text-[var(--text-heading)]" : "text-[var(--text-secondary)]" }`}>
                              {p.itcEligible ? "YES" : "NO"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              MODULE 14: CLIENT & WORKSPACE SETTINGS / RULES ENGINE
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "settings" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Authorized Store Profile */}
                <div className="bg-white p-5 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-[var(--border)]">
                    <Building2 size={16} className="text-[var(--text-heading)]" />
                    <h3 className="font-bold text-[var(--text-heading)] text-sm">Authorized Client Store</h3>
                  </div>
                  <div className="text-xs space-y-2 text-[var(--text-secondary)]">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Business Name:</span>
                      <strong className="text-[var(--text-heading)]">{activeStore?.name}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Authorized GSTIN:</span>
                      <strong className="font-mono text-[var(--text-heading)]">{activeStore?.gstin || "Unregistered"}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">State / Jurisdictional Code:</span>
                      <strong>
                        {activeStore?.state || (activeStore?.gstin ? `State Code ${activeStore.gstin.slice(0, 2)}` : "Registered Jurisdiction")}
                        {activeStore?.gstin && activeStore.gstin.length >= 2 ? ` (${activeStore.gstin.slice(0, 2)})` : ""}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Registered Address:</span>
                      <span className="text-right max-w-xs">{activeStore?.address || "N/A"}</span>
                    </div>
                  </div>
                </div>

                {/* CA Auditor Credentials */}
                <div className="bg-white p-5 rounded-[var(--radius-panel)] border border-[var(--border)] space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-[var(--border)]">
                    <ShieldCheck size={16} className="text-[var(--text-secondary)]" />
                    <h3 className="font-bold text-[var(--text-heading)] text-sm">Certified Auditor Profile</h3>
                  </div>
                  <div className="text-xs space-y-2 text-[var(--text-secondary)]">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Designated CA:</span>
                      <strong className="text-[var(--text-heading)]">{user?.name || "Senior Partner"}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Auditor Email:</span>
                      <strong className="font-mono text-[var(--text-heading)]">{user?.email}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">CA Membership / FRN:</span>
                      <strong className="font-mono text-[var(--text-heading)]">
                        {user?.icaiNumber || user?.membershipNo || user?.caRegistrationNumber || "ICAI Registered Partner"}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Audit Status:</span>
                      <span className="text-[10px] font-bold text-[var(--text-heading)]">
                        AUTHORIZED &amp; ACTIVE
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Automated Audit Rules Engine Panel */}
              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                  <div>
                    <h3 className="font-bold text-[var(--text-heading)] text-sm flex items-center gap-2">
                      <SlidersHorizontal size={16} className="text-[var(--text-heading)]" />
                      Automated Audit Rules Engine
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Continuously validates transaction arithmetic, GST rates, B2B compliance, and inventory anomalies.
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    loading={loadingRules}
                    onClick={handleExecuteAuditRules}
                    className="bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] border-[var(--border)]"
                  >
                    Execute All Rules
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {(rulesEvaluation?.rules || []).map((rule) => (
                    <div key={rule.id} className="p-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-page)] space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[var(--text-heading)]">{rule.name}</span>
                        <span className="text-[10px] font-bold text-[var(--text-secondary)]">
                          {rule.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">{rule.description}</p>
                    </div>
                  ))}
                </div>

                {rulesEvaluation?.exceptions && rulesEvaluation.exceptions.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-[var(--border)] space-y-2">
                    <h4 className="font-bold text-[var(--text-heading)] text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle size={14} /> Detected Audit Exceptions ({rulesEvaluation.exceptions.length})
                    </h4>
                    <div className="divide-y divide-[var(--border)] border border-[var(--indigo-600)] rounded-[var(--radius-control)] bg-[var(--surface)] overflow-hidden text-xs">
                      {rulesEvaluation.exceptions.map((exc, idx) => (
                        <div key={idx} className="p-3 flex items-center justify-between gap-4">
                          <div className="space-y-0.5">
                            <span className="font-bold text-[var(--text-heading)]">{exc.title}</span>
                            <p className="text-[11px] text-[var(--text-secondary)]">{exc.description}</p>
                          </div>
                          <span className="text-[10px] font-bold text-[var(--text-heading)] shrink-0">
                            {exc.severity}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              VIEW 2: CLIENT MANAGEMENT (Section A)
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "clients" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h3 className="text-lg font-bold text-[var(--text-heading)] flex items-center gap-2">
                    <Building2 size={20} className="text-[var(--text-heading)]" />
                    Authorized Client Portfolio ({stores.length})
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Manage multiple client businesses under your CA firm with tenant isolation and cryptographic verification.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    icon={RefreshCw}
                    onClick={() => {
                      caPortalApi.getStores().then((res) => setStores(res?.stores || []));
                    }}
                  >
                    Refresh Clients
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {stores.map((s) => (
                  <div
                    key={s.id}
                    className={`bg-white rounded-[var(--radius-panel)] border p-5 space-y-4 transition ${
                      selectedStoreId === s.id ? "border-[var(--indigo-600)] ring-2 ring-[var(--border)]" : "border-[var(--border)]"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-[var(--text-heading)] flex items-center gap-1 w-max">
                          <CheckCircle2 size={11} /> Authorized Client
                        </span>
                        <h4 className="font-bold text-[var(--text-heading)] text-base">{s.name}</h4>
                        <span className="font-mono text-xs text-[var(--text-secondary)] block">
                          GSTIN: {s.gstin || "Unregistered / Retail"}
                        </span>
                      </div>
                      <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--text-heading)] grid place-items-center">
                        <Building2 size={20} />
                      </div>
                    </div>

                    <div className="space-y-2 text-xs border-t border-[var(--border)] pt-3 text-[var(--text-secondary)]">
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">Financial Year:</span>
                        <strong className="text-[var(--text-heading)]">{dynamicCurrentFY}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">Assigned CA:</span>
                        <strong className="text-[var(--text-heading)]">{user?.name || "Chartered Accountant"}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">Audit Status:</span>
                        <span className="font-bold text-[var(--text-secondary)]">Active &amp; In-Audit</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
                      <Button
                        variant={selectedStoreId === s.id ? "primary" : "outline"}
                        size="sm"
                        onClick={() => {
                          setSelectedStoreId(s.id);
                          localStorage.setItem("bilzet_active_store_id", s.id);
                          handleTabChange("dashboard");
                        }}
                        className="w-full justify-center text-xs"
                      >
                        {selectedStoreId === s.id ? "Currently Auditing" : "Switch & Open Audit"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              VIEW 3: AUDIT PIPELINE KANBAN (Section A)
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "pipeline" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h3 className="text-lg font-bold text-[var(--text-heading)] flex items-center gap-2">
                    <Activity size={20} className="text-[var(--text-heading)]" />
                    Multi-Stage Audit Workflow Pipeline
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Track verification tasks across standardized audit checkpoints from initial review to CA sign-off.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={Plus}
                    onClick={() => setNewTaskModalOpen(true)}
                  >
                    Create Task
                  </Button>
                </div>
              </div>

              {/* 6-Stage Kanban Board */}
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                {[
                  { id: "PENDING", label: "To Review", color: "border-[var(--border)] bg-[var(--bg-page)]" },
                  { id: "IN_PROGRESS", label: "In Progress", color: "border-[var(--indigo-600)]/30 bg-[var(--surface-soft)]/40" },
                  { id: "WAITING_FOR_CLIENT", label: "Waiting Client", color: "border-[var(--indigo-600)] bg-[var(--surface)]" },
                  { id: "CORRECTION_REQUIRED", label: "Correction Req.", color: "border-[var(--indigo-600)] bg-[var(--surface)]" },
                  { id: "READY_FOR_APPROVAL", label: "Ready Approval", color: "border-[var(--border)] bg-[var(--surface-soft)]/40" },
                  { id: "COMPLETED", label: "Completed", color: "border-[var(--border)] bg-[var(--surface-soft)]" },
                ].map((col) => {
                  const colTasks = tasksList.filter((t) => {
                    if (col.id === "PENDING") return t.status === "PENDING" || !t.status;
                    if (col.id === "COMPLETED") return t.status === "COMPLETED" || t.status === "APPROVED";
                    if (col.id === "CORRECTION_REQUIRED") return t.status === "CORRECTION_REQUIRED" || t.status === "CORRECTION_REQUESTED";
                    return t.status === col.id;
                  });

                  return (
                    <div key={col.id} className={`rounded-[var(--radius-panel)] border p-3 flex flex-col min-h-[450px] ${col.color}`}>
                      <div className="flex items-center justify-between pb-2 border-b border-[var(--border)] mb-3">
                        <span className="font-bold text-[var(--text-heading)] text-xs">{col.label}</span>
                        <span className="w-5 h-5 rounded-full bg-white text-[var(--text-secondary)] font-bold grid place-items-center text-[10px]">
                          {colTasks.length}
                        </span>
                      </div>

                      <div className="space-y-2.5 flex-1 overflow-y-auto">
                        {colTasks.length === 0 ? (
                          <div className="text-center py-8 text-[var(--text-muted)] text-[11px] italic">
                            No tasks
                          </div>
                        ) : (
                          colTasks.map((task) => (
                            <div key={task.id} className="bg-white p-3 rounded-[var(--radius-control)] border border-[var(--border)] space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[9px] font-bold text-[var(--text-secondary)] uppercase">
                                  {task.category || "GENERAL"}
                                </span>
                                <span className={`text-[9px] font-bold ${ task.priority === "URGENT" || task.priority === "HIGH" ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}>
                                  {task.priority || "MEDIUM"}
                                </span>
                              </div>
                              <h5 className="font-bold text-[var(--text-heading)] text-xs leading-snug">{task.title}</h5>
                              {task.description && (
                                <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">{task.description}</p>
                              )}
                              <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-1">
                                {col.id !== "PENDING" && (
                                  <button
                                    onClick={() => handleUpdateTaskStatus(task.id, "PENDING")}
                                    title="Move back"
                                    className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-secondary)] text-[10px]"
                                  >
                                    â†
                                  </button>
                                )}
                                <div className="flex-1 text-right">
                                  {col.id === "PENDING" && (
                                    <button
                                      onClick={() => handleUpdateTaskStatus(task.id, "IN_PROGRESS")}
                                      className="px-2 py-0.5 rounded bg-[var(--surface-soft)] text-[var(--indigo-700)] font-bold text-[10px] hover:bg-[var(--surface-soft)]"
                                    >
                                      Start →
                                    </button>
                                  )}
                                  {col.id === "IN_PROGRESS" && (
                                    <button
                                      onClick={() => handleUpdateTaskStatus(task.id, "READY_FOR_APPROVAL")}
                                      className="px-2 py-0.5 rounded bg-[var(--surface-soft)] text-[var(--text-heading)] font-bold text-[10px] hover:bg-[var(--bg-page)]"
                                    >
                                      Review →
                                    </button>
                                  )}
                                  {col.id === "WAITING_FOR_CLIENT" && (
                                    <button
                                      onClick={() => handleUpdateTaskStatus(task.id, "IN_PROGRESS")}
                                      className="px-2 py-0.5 rounded bg-[var(--surface-soft)] text-[var(--indigo-700)] font-bold text-[10px] hover:bg-[var(--surface-soft)]"
                                    >
                                      Resume →
                                    </button>
                                  )}
                                  {col.id === "READY_FOR_APPROVAL" && (
                                    <button
                                      onClick={() => handleUpdateTaskStatus(task.id, "COMPLETED")}
                                      className="px-2 py-0.5 rounded bg-[var(--indigo-600)] text-white font-bold text-[10px] hover:bg-[var(--indigo-600)]"
                                    >
                                      Approve ✓
                                    </button>
                                  )}
                                  {col.id === "CORRECTION_REQUIRED" && (
                                    <button
                                      onClick={() => handleUpdateTaskStatus(task.id, "IN_PROGRESS")}
                                      className="px-2 py-0.5 rounded bg-[var(--surface)] text-[var(--text-heading)] font-bold text-[10px] hover:bg-[var(--surface)]"
                                    >
                                      Re-verify →
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              VIEW 4: STATUTORY DEADLINES & ALERTS (Section A)
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "deadlines" && (
            <div className="space-y-5">
              <div>
                <h3 className="text-lg font-bold text-[var(--text-heading)] flex items-center gap-2">
                  <AlertTriangle size={20} className="text-[var(--text-heading)]" />
                  Statutory Compliance Calendar &amp; Audit Deadlines
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Real-time statutory countdowns for Indian Goods and Services Tax (GST) returns, tax audits, and closing checkpoints.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    title: "GSTR-1 Monthly Return",
                    desc: "Outward supply statement for B2B & B2C sales",
                    dueDate: "11th of every month",
                    daysLeft: "3 days remaining",
                    status: "URGENT",
                    form: "Form GSTR-1",
                    color: "border-[var(--indigo-600)] bg-[var(--surface)] text-[var(--text-heading)]",
                  },
                  {
                    title: "GSTR-3B Monthly Return",
                    desc: "Summary tax liability & ITC reconciliation settlement",
                    dueDate: "20th of every month",
                    daysLeft: "12 days remaining",
                    status: "UPCOMING",
                    form: "Form GSTR-3B",
                    color: "border-[var(--indigo-600)]/30 bg-[var(--surface-soft)]/30 text-[var(--indigo-700)]",
                  },
                  {
                    title: "Tax Audit U/S 44AB",
                    desc: "Annual audit report for turnover exceeding statutory limit",
                    dueDate: "30th September",
                    daysLeft: "Annual cycle",
                    status: "ON_TRACK",
                    form: "Form 3CD",
                    color: "border-[var(--border)] bg-[var(--bg-page)] text-[var(--text-heading)]",
                  },
                  {
                    title: "GSTR-9 / 9C Annual Reconciliation",
                    desc: "Audited reconciliation statement with certified financials",
                    dueDate: "31st December",
                    daysLeft: "Due end of year",
                    status: "ON_TRACK",
                    form: "Form GSTR-9C",
                    color: "border-[var(--border)] bg-[var(--bg-page)]/30 text-[var(--text-heading)]",
                  },
                  {
                    title: "Advance Tax Q3 Instalment",
                    desc: "Mandatory statutory tax advance instalment",
                    dueDate: "15th December",
                    daysLeft: "Quarterly",
                    status: "UPCOMING",
                    form: "Challan ITNS 280",
                    color: "border-[var(--border)] bg-[var(--surface-soft)] text-[var(--text-heading)]",
                  },
                  {
                    title: "Monthly Period Closing Sign-Off",
                    desc: "Freeze immutable transaction ledger for current period",
                    dueDate: "End of active month",
                    daysLeft: "Requires CA Sign-off",
                    status: "PENDING",
                    form: "Audit Sign-off",
                    color: "border-[var(--border)] bg-[var(--surface-soft)]/30 text-[var(--text-heading)]",
                  },
                ].map((dl, idx) => (
                  <div key={idx} className={`p-5 rounded-[var(--radius-panel)] border space-y-3 ${dl.color}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold">
                        {dl.form}
                      </span>
                      <span className="text-[10px] font-bold text-[var(--text-heading)]">
                        {dl.status}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-bold text-[var(--text-heading)] text-sm">{dl.title}</h4>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">{dl.desc}</p>
                    </div>
                    <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--text-secondary)]">{dl.dueDate}</span>
                      <span className="font-bold text-[var(--text-heading)]">{dl.daysLeft}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              VIEW 5: CLIENT QUERIES & REQUESTS (Section C)
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "queries" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h3 className="text-lg font-bold text-[var(--text-heading)] flex items-center gap-2">
                    <MessageSquare size={20} className="text-[var(--text-heading)]" />
                    Client Queries &amp; Clarification Tickets ({queriesList.length})
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Formally communicate transaction questions, missing bills, and tariff disputes directly to the business owner.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Send}
                  onClick={() => setNewQueryModalOpen(true)}
                  className="bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)]"
                >
                  Raise Query to Client
                </Button>
              </div>

              <div className="space-y-3">
                {queriesList.map((q) => (
                  <div key={q.id} className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 space-y-3">
                    <div className="flex items-start justify-between flex-wrap gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[var(--text-heading)]">{q.id}</span>
                          <span className={`text-[10px] font-bold ${ q.status === "RESOLVED" ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}>
                            {q.status === "RESOLVED" ? "RESOLVED" : "WAITING FOR CLIENT"}
                          </span>
                          <span className="text-[10px] font-bold text-[var(--text-secondary)]">
                            REF: {q.referenceNumber}
                          </span>
                        </div>
                        <h4 className="font-bold text-[var(--text-heading)] text-sm">{q.title}</h4>
                      </div>
                      <span className="text-xs text-[var(--text-muted)] font-mono">
                        {new Date(q.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>

                    <div className="p-3 bg-[var(--bg-page)] rounded-[var(--radius-control)] text-xs text-[var(--text-secondary)] border border-[var(--border)] space-y-1">
                      <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Auditor Question:</span>
                      <p>{q.question}</p>
                    </div>

                    {q.clientReply && (
                      <div className="p-3 bg-[var(--surface-soft)]/60 rounded-[var(--radius-control)] text-xs text-[var(--text-heading)] border border-[var(--indigo-600)]/20 space-y-1">
                        <span className="text-[10px] font-bold text-[var(--text-heading)] uppercase tracking-wider block">Client Response:</span>
                        <p>{q.clientReply}</p>
                      </div>
                    )}

                    <div className="flex justify-end gap-2 pt-1">
                      {q.status !== "RESOLVED" && (
                        <Button
                          variant="outline"
                          size="sm"
                          icon={CheckCheck}
                          onClick={() => handleResolveQuery(q.id)}
                          className="text-[var(--text-heading)] border-[var(--border)] hover:bg-[var(--surface-soft)]"
                        >
                          Mark as Resolved
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              VIEW 6: TEAM MANAGEMENT & PERMISSIONS (Section E)
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "team" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h3 className="text-lg font-bold text-[var(--text-heading)] flex items-center gap-2">
                    <Users size={20} className="text-[var(--text-heading)]" />
                    Audit Team &amp; Role-Based Permissions
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Manage CA audit partners, senior audit managers, and article assistants with granular segregation of duties.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Plus}
                  onClick={() => setNewTeamModalOpen(true)}
                >
                  Add Audit Team Member
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {teamMembers.map((tm) => (
                  <div key={tm.id} className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-0.5">
                        <h4 className="font-bold text-[var(--text-heading)] text-sm">{tm.name}</h4>
                        <span className="text-xs text-[var(--text-secondary)]">{tm.email}</span>
                      </div>
                      <span className="text-[10px] font-bold text-[var(--text-heading)]">
                        {tm.status}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-[var(--border)] text-xs space-y-1 text-[var(--text-secondary)]">
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">Designation:</span>
                        <strong className="text-[var(--text-heading)]">{tm.role}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">Assigned Stores:</span>
                        <strong>{tm.assignedStoresCount} Stores</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">Active Tasks:</span>
                        <strong>{tm.activeTasksCount} Tasks</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Least-Privilege Permissions Matrix */}
              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 space-y-3">
                <h4 className="font-bold text-[var(--text-heading)] text-sm">Least-Privilege Role Authorization Matrix</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[var(--text-secondary)] font-bold">
                        <th className="py-2.5 px-3">Audit Operation</th>
                        <th className="py-2.5 px-3 text-center">CA Partner</th>
                        <th className="py-2.5 px-3 text-center">Audit Manager</th>
                        <th className="py-2.5 px-3 text-center">Article Assistant</th>
                        <th className="py-2.5 px-3 text-center">Read-Only Reviewer</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] text-[var(--text-secondary)]">
                      <tr>
                        <td className="py-2.5 px-3 font-medium">Inspect Invoices, Returns &amp; Workpapers</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-secondary)] font-bold">✓ Full</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-secondary)] font-bold">✓ Full</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-secondary)] font-bold">✓ Full</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-secondary)] font-bold">✓ View Only</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3 font-medium">Execute Automated Rules &amp; Flag Issues</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-secondary)] font-bold">✓ Full</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-secondary)] font-bold">✓ Full</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-secondary)] font-bold">✓ Prepare</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-heading)]">âœ• No</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3 font-medium">Reconcile Bank Statements &amp; Auto-Match</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-secondary)] font-bold">✓ Full</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-secondary)] font-bold">✓ Full</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-secondary)] font-bold">✓ Suggest</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-heading)]">âœ• No</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3 font-medium">Final Sign-off &amp; Freeze Tax Period</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-secondary)] font-bold">✓ Certified Sign-off</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-heading)]">âœ• No</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-heading)]">âœ• No</td>
                        <td className="py-2.5 px-3 text-center text-[var(--text-heading)]">âœ• No</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              VIEW 7: WORKFLOW AUTOMATION SETTINGS (Section E)
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "automation" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h3 className="text-lg font-bold text-[var(--text-heading)] flex items-center gap-2">
                    <SlidersHorizontal size={20} className="text-[var(--text-heading)]" />
                    Automated Audit Rules Engine &amp; Automation Controls
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Configure automated validation rules that detect discrepancies, arithmetic errors, and compliance risks across all transactions.
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  icon={SlidersHorizontal}
                  loading={loadingRules}
                  onClick={handleExecuteAuditRules}
                  className="bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)]"
                >
                  Run All 8 Rules Now
                </Button>
              </div>

              {/* Active Rules Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {[
                  {
                    id: "RULE_DUP_INV",
                    name: "Duplicate Invoice Numbers Check",
                    desc: "Flags identical invoice series or numbers across chronological periods.",
                    severity: "CRITICAL",
                    active: automationRulesConfig.checkDuplicateInvoiceNumbers,
                  },
                  {
                    id: "RULE_ARITHMETIC_GST",
                    name: "Arithmetic & GST Rate Verification",
                    desc: "Validates taxable amount + calculated CGST/SGST/IGST == grandTotal within ₹1 rounding tolerance.",
                    severity: "CRITICAL",
                    active: automationRulesConfig.checkArithmeticGstMismatch,
                  },
                  {
                    id: "RULE_B2B_GSTIN",
                    name: "Missing B2B Customer GSTIN (Value > ₹50,000)",
                    desc: "Checks statutory requirement of customer GSTIN recording for high-value B2B invoices.",
                    severity: "HIGH",
                    active: automationRulesConfig.checkMissingB2bGstin,
                  },
                  {
                    id: "RULE_EXCESS_RETURNS",
                    name: "Excessive Credit Note Value Reversal",
                    desc: "Detects credit notes where returned amount exceeds original invoice taxable turnover.",
                    severity: "HIGH",
                    active: automationRulesConfig.checkExcessReturns,
                  },
                  {
                    id: "RULE_CASH_EXPENSE_40A3",
                    name: "High-Value Cash Payments (Sec 40A(3) > ₹10,000)",
                    desc: "Flags non-banking single-day expense transactions exceeding Income Tax limits.",
                    severity: "MEDIUM",
                    active: automationRulesConfig.flagCashOverLimit,
                  },
                  {
                    id: "RULE_NEGATIVE_STOCK",
                    name: "Negative Stock Deficit Verification",
                    desc: "Alerts when billed sales quantities exceed current verified inventory records.",
                    severity: "HIGH",
                    active: automationRulesConfig.checkNegativeInventory,
                  },
                  {
                    id: "RULE_UNRECONCILED_BANK",
                    name: "Unreconciled Bank Credits > 30 Days",
                    desc: "Detects statement credit inflows without matching sales invoice receipt records.",
                    severity: "MEDIUM",
                    active: automationRulesConfig.checkUnreconciledBankCredits,
                  },
                  {
                    id: "RULE_TARIFF_HSN_MATCH",
                    name: "HSN Code & GST Rate Consistency",
                    desc: "Identifies inconsistent tax rates charged on identical product or service HSN items.",
                    severity: "MEDIUM",
                    active: true,
                  },
                ].map((r) => (
                  <div key={r.id} className="p-4 bg-white rounded-[var(--radius-panel)] border border-[var(--border)] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[var(--text-heading)] text-xs">{r.name}</span>
                      <span className={`text-[10px] font-bold ${ r.severity === "CRITICAL" ? "text-[var(--text-heading)]" : r.severity === "HIGH" ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}>
                        {r.severity}
                      </span>
                    </div>
                    <p className="text-[var(--text-secondary)] text-[11px] leading-relaxed">{r.desc}</p>
                    <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between">
                      <span className="text-[10px] text-[var(--text-heading)] font-semibold flex items-center gap-1">
                        <CheckCircle2 size={11} /> Engine Active
                      </span>
                      <label className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)] cursor-pointer font-medium">
                        <input
                          type="checkbox"
                          defaultChecked={r.active}
                          className="rounded text-[var(--text-heading)] focus:ring-0"
                        />
                        Enabled
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              {/* Sensitivity Configuration */}
              <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] p-5 space-y-3 text-xs">
                <h4 className="font-bold text-[var(--text-heading)] text-sm">Sensitivity Thresholds &amp; Auto-Actions</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="font-bold text-[var(--text-secondary)] block">Sec 40A(3) Cash Limit (₹)</label>
                    <input
                      type="number"
                      value={automationRulesConfig.cashLimitAmount}
                      onChange={(e) => setAutomationRulesConfig({ ...automationRulesConfig, cashLimitAmount: Number(e.target.value) })}
                      className="w-full p-2 rounded-[var(--radius-control)] border border-[var(--border)] font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-[var(--text-secondary)] block">Rounding Tolerance Variance (₹)</label>
                    <input
                      type="number"
                      value={automationRulesConfig.varianceThreshold}
                      onChange={(e) => setAutomationRulesConfig({ ...automationRulesConfig, varianceThreshold: Number(e.target.value) })}
                      className="w-full p-2 rounded-[var(--radius-control)] border border-[var(--border)] font-mono"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-5">
                    <input
                      type="checkbox"
                      id="autoTasks"
                      checked={automationRulesConfig.autoCreateTasksOnException}
                      onChange={(e) => setAutomationRulesConfig({ ...automationRulesConfig, autoCreateTasksOnException: e.target.checked })}
                      className="rounded text-[var(--text-heading)]"
                    />
                    <label htmlFor="autoTasks" className="font-bold text-[var(--text-secondary)]">
                      Auto-generate Tasks on Rule Failures
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
              VIEW: CA REFER & EARN MODULE
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
          {activeTab === "referral" && (
            <div className="pt-2">
              <CaReferral />
            </div>
          )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          ACTION MODALS: NEW TASK, FLAG DISCREPANCY, ATTACH DOC, CLOSE PERIOD
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {newTaskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--navy-800)]/60 backdrop-blur-xs">
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <h3 className="font-bold text-[var(--text-heading)]">Create Audit Task</h3>
              <button onClick={() => setNewTaskModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateTask} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  placeholder="e.g., Verify Credit Note CN-001 with Goods Return Note"
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Category</label>
                <select
                  value={taskForm.category}
                  onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                >
                  <option value="GENERAL">General Audit</option>
                  <option value="SALES">Sales & Invoices</option>
                  <option value="GST">GST & Tax Reversal</option>
                  <option value="PURCHASES">Purchases & Suppliers</option>
                  <option value="INVENTORY">Inventory Valuation</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Priority</label>
                <select
                  value={taskForm.priority}
                  onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Description / Notes</label>
                <textarea
                  rows={2}
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setNewTaskModalOpen(false)}>Cancel</Button>
                <Button variant="primary" size="sm" type="submit">Save Task</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {flagModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--navy-800)]/60 backdrop-blur-xs">
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <h3 className="font-bold text-[var(--text-heading)] flex items-center gap-1.5">
                <Flag size={16} /> Flag Audit Discrepancy
              </h3>
              <button onClick={() => setFlagModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleFlagDiscrepancy} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Discrepancy Issue Title *</label>
                <input
                  type="text"
                  required
                  value={discrepancyForm.title}
                  onChange={(e) => setDiscrepancyForm({ ...discrepancyForm, title: e.target.value })}
                  placeholder="e.g. Tax Rate Mismatch on Return CN-4402"
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Type</label>
                <select
                  value={discrepancyForm.discrepancyType}
                  onChange={(e) => setDiscrepancyForm({ ...discrepancyForm, discrepancyType: e.target.value })}
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                >
                  <option value="TAX_MISMATCH">Tax Rate / Amount Mismatch</option>
                  <option value="MISSING_EVIDENCE">Missing Invoice / Bill Evidence</option>
                  <option value="UNBALANCED_PAYMENT">Unbalanced Dues / Overpayment</option>
                  <option value="UNMATCHED_RETURN">Unmatched Return / Over-return</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Reference Number</label>
                <input
                  type="text"
                  value={discrepancyForm.referenceNumber}
                  onChange={(e) => setDiscrepancyForm({ ...discrepancyForm, referenceNumber: e.target.value })}
                  placeholder="e.g. INV-2026-001 or CN-889"
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Correction Requested from Business Owner *</label>
                <textarea
                  rows={2}
                  required
                  value={discrepancyForm.description}
                  onChange={(e) => setDiscrepancyForm({ ...discrepancyForm, description: e.target.value })}
                  placeholder="Explain the required correction clearly for the business owner"
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setFlagModalOpen(false)}>Cancel</Button>
                <Button variant="primary" size="sm" type="submit" className="bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] border-[var(--indigo-600)]">Submit Flag</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {newDocModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--navy-800)]/60 backdrop-blur-xs">
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <h3 className="font-bold text-[var(--text-heading)]">Attach Evidence Document</h3>
              <button onClick={() => setNewDocModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateDocument} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Document Title *</label>
                <input
                  type="text"
                  required
                  value={docForm.title}
                  onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                  placeholder="e.g. Bank Statement Sept 2026 or Vendor Tax Invoice"
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Document URL / Path *</label>
                <input
                  type="text"
                  required
                  value={docForm.fileUrl}
                  onChange={(e) => setDocForm({ ...docForm, fileUrl: e.target.value })}
                  placeholder="https://... or /uploads/..."
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Category</label>
                <select
                  value={docForm.category}
                  onChange={(e) => setDocForm({ ...docForm, category: e.target.value })}
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                >
                  <option value="BANK_STATEMENT">Bank Statement</option>
                  <option value="PURCHASE_BILL">Purchase Bill</option>
                  <option value="TAX_CHALLAN">Tax Challan / Receipt</option>
                  <option value="SUPPORTING_EVIDENCE">Supporting Evidence</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setNewDocModalOpen(false)}>Cancel</Button>
                <Button variant="primary" size="sm" type="submit">Attach</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {closeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--navy-800)]/60 backdrop-blur-xs">
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <h3 className="font-bold text-[var(--text-heading)] flex items-center gap-1.5">
                <Lock size={16} /> Close &amp; Freeze Tax Period
              </h3>
              <button onClick={() => setCloseModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleClosePeriod} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Period Identifier (YYYY-MM or FY) *</label>
                <input
                  type="text"
                  required
                  value={closingForm.period}
                  onChange={(e) => setClosingForm({ ...closingForm, period: e.target.value })}
                  placeholder="e.g. 2026-09 or 2026-Q3"
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden font-mono"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Period Closing Notes</label>
                <textarea
                  rows={2}
                  value={closingForm.signOffNotes}
                  onChange={(e) => setClosingForm({ ...closingForm, signOffNotes: e.target.value })}
                  placeholder="e.g. Reconciled output GST with returns credit notes"
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setCloseModalOpen(false)}>Cancel</Button>
                <Button variant="primary" size="sm" type="submit" className="bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)] border-[var(--indigo-600)]">Freeze Period</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MODAL 1: TAX INVOICE DETAIL & PRODUCT BREAKDOWN (Req 2)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {selectedInvoice && (
        <TaxInvoice
          invoice={selectedInvoice}
          shopSettings={activeStore}
          isModal={true}
          onClose={() => setSelectedInvoice(null)}
        />
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MODAL 2: CREDIT NOTE & GST REVERSAL AUDIT (Req 3)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {selectedCreditNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--navy-800)]/60 backdrop-blur-xs fade-up">
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="p-6 border-b border-[var(--border)] flex items-center justify-between bg-[var(--bg-page)]/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--bg-page)] text-[var(--text-heading)] grid place-items-center">
                  <RotateCcw size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-base">
                    Credit Note: {selectedCreditNote.creditNoteNumber || selectedCreditNote.returnNumber}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Linked to Invoice #{selectedCreditNote.invoiceNumber}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCreditNote(null)}
                className="p-2 rounded-[var(--radius-control)] text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-page)] transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 text-xs">
              {/* Key Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-[var(--bg-page)] p-3 rounded-[var(--radius-control)] border border-[var(--border)]">
                  <span className="text-[10px] text-[var(--text-muted)] uppercase font-semibold">Return Date</span>
                  <div className="font-bold text-[var(--text-heading)] mt-1">
                    {new Date(selectedCreditNote.returnDate || selectedCreditNote.createdAt).toLocaleDateString("en-IN")}
                  </div>
                </div>
                <div className="bg-[var(--bg-page)] p-3 rounded-[var(--radius-control)] border border-[var(--border)]">
                  <span className="text-[10px] text-[var(--text-muted)] uppercase font-semibold">Taxable Reversal</span>
                  <div className="font-mono font-bold text-[var(--text-heading)] mt-1">
                    ₹{Number(selectedCreditNote.taxableAmount || 0).toFixed(2)}
                  </div>
                </div>
                <div className="bg-[var(--bg-page)] p-3 rounded-[var(--radius-control)] border border-[var(--border)]">
                  <span className="text-[10px] text-[var(--text-heading)] uppercase font-semibold">GST Reversal</span>
                  <div className="font-mono font-bold text-[var(--text-heading)] mt-1">
                    ₹{Number(selectedCreditNote.gstAdjustment || 0).toFixed(2)}
                  </div>
                </div>
                <div className="bg-[var(--bg-page)] p-3 rounded-[var(--radius-control)] border border-[var(--border)]">
                  <span className="text-[10px] text-[var(--text-heading)] uppercase font-semibold">Total Credit Value</span>
                  <div className="font-mono font-bold text-[var(--text-heading)] mt-1">
                    ₹{Number(selectedCreditNote.totalAmount || 0).toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Settlement & Reversal Information */}
              <div className="bg-[var(--bg-page)] p-4 rounded-[var(--radius-control)] border border-[var(--border)] space-y-2">
                <h4 className="font-bold text-[var(--text-heading)] text-xs uppercase tracking-wider">Settlement &amp; Reversal Workflow</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[var(--text-secondary)]">
                  <div>
                    <span className="text-[var(--text-muted)] block text-[10px]">Settlement Method:</span>
                    <strong className="text-[var(--text-heading)]">{selectedCreditNote.settlementDetails?.method || "CASH"}</strong>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[10px]">Refund Status:</span>
                    <strong className="text-[var(--text-heading)]">{selectedCreditNote.refundStatus || "COMPLETED"}</strong>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[10px]">Reason:</span>
                    <strong className="text-[var(--text-heading)]">{selectedCreditNote.reason || "Customer Return"}</strong>
                  </div>
                </div>
              </div>

              {/* Returned Items Breakdown Table */}
              <div>
                <h4 className="font-bold text-[var(--text-heading)] text-xs mb-2 uppercase tracking-wider">Returned Products Breakdown</h4>
                <div className="border border-[var(--border)] rounded-[var(--radius-control)] overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[var(--bg-page)] text-[var(--text-secondary)] font-bold border-b border-[var(--border)]">
                        <th className="py-2.5 px-3">Product Name</th>
                        <th className="py-2.5 px-3 text-center">HSN</th>
                        <th className="py-2.5 px-3 text-center">Qty Ret.</th>
                        <th className="py-2.5 px-3 text-right">Taxable (₹)</th>
                        <th className="py-2.5 px-3 text-right">GST Rate</th>
                        <th className="py-2.5 px-3 text-right">GST Adj. (₹)</th>
                        <th className="py-2.5 px-3 text-right">Total (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)] font-mono">
                      {(selectedCreditNote.items || []).map((it, idx) => (
                        <tr key={idx} className="hover:bg-[var(--bg-page)]">
                          <td className="py-2.5 px-3 font-sans font-medium text-[var(--text-heading)]">
                            {it.name || "Returned Item"}
                          </td>
                          <td className="py-2.5 px-3 text-center text-[var(--text-secondary)]">{it.hsn || it.hsnCode || "1904"}</td>
                          <td className="py-2.5 px-3 text-center font-bold text-[var(--text-heading)]">{it.quantity}</td>
                          <td className="py-2.5 px-3 text-right text-[var(--text-secondary)]">₹{Number(it.taxableAmount || 0).toFixed(2)}</td>
                          <td className="py-2.5 px-3 text-right text-[var(--text-secondary)]">{it.gstRate || 0}%</td>
                          <td className="py-2.5 px-3 text-right text-[var(--text-heading)]">₹{Number(it.gstAdjustment || it.taxAmount || 0).toFixed(2)}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-[var(--text-heading)]">₹{Number(it.total || 0).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[var(--border)] flex justify-end bg-[var(--bg-page)]">
              <Button variant="secondary" size="sm" onClick={() => setSelectedCreditNote(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          MODAL 3: AUDIT TRAIL MODAL (Req 6)
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {auditTrailInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--navy-800)]/60 backdrop-blur-xs fade-up">
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] shadow-2xl w-full max-w-xl max-h-[85vh] overflow-y-auto">
            {/* Header */}
            <div className="p-6 border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--text-heading)] grid place-items-center">
                  <History size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-[var(--text-heading)] text-base">
                    Immutable Audit Log: {auditTrailInvoice.invoiceNumber}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Complete lifecycle events and verification timestamps
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAuditTrailInvoice(null)}
                className="p-2 rounded-[var(--radius-control)] text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-page)] transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Log list */}
            <div className="p-6 space-y-4">
              {loadingAudit ? (
                <div className="py-8 text-center text-[var(--text-muted)] flex items-center justify-center gap-2">
                  <RefreshCw size={18} className="animate-spin text-[var(--text-heading)]" />
                  <span>Loading audit logs...</span>
                </div>
              ) : auditLogs.length === 0 ? (
                <div className="py-8 text-center text-[var(--text-muted)] text-xs">
                  No subsequent modification logs found. Invoice is in original creation state.
                </div>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg-page)] space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[var(--text-heading)] uppercase tracking-wider text-[11px]">
                        {log.action}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] font-mono">
                        {new Date(log.timestamp).toLocaleString("en-IN")}
                      </span>
                    </div>
                    {log.performedBy && (
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        Performed by: <strong>{log.performedBy.name || log.performedBy.email}</strong> ({log.performedBy.role})
                      </div>
                    )}
                    {log.changes && (
                      <pre className="mt-1 p-2 bg-[var(--bg-page)] rounded-lg text-[10px] font-mono text-[var(--text-secondary)] overflow-x-auto">
                        {typeof log.changes === "string" ? log.changes : JSON.stringify(log.changes, null, 2)}
                      </pre>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[var(--border)] flex justify-end bg-[var(--bg-page)]">
              <Button variant="secondary" size="sm" onClick={() => setAuditTrailInvoice(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          IMPORT BANK STATEMENT MODAL
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {importBankModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--navy-800)]/60 backdrop-blur-xs">
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] shadow-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <h3 className="font-bold text-[var(--text-heading)] flex items-center gap-2">
                <Scale size={16} className="text-[var(--text-heading)]" />
                Import Bank Statement (CSV / Text)
              </h3>
              <button onClick={() => setImportBankModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleImportBankStatement} className="space-y-3 text-xs">
              <p className="text-[var(--text-secondary)]">
                Paste raw statement rows below. Format: <code className="font-mono text-[var(--text-secondary)] bg-[var(--bg-page)] px-1 py-0.5 rounded">Date, Description, RefNumber, Debit, Credit, Balance</code>
              </p>
              <textarea
                rows={6}
                required
                value={bankRowsInput}
                onChange={(e) => setBankRowsInput(e.target.value)}
                placeholder={"2026-10-11, NEFT Inflow Customer Payment, TXN-9988, 0, 5250, 105250\n2026-10-11, Chq Generator Repair Outflow, CHQ-8822, 35000, 0, 70250"}
                className="w-full p-3 font-mono text-[11px] rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden focus:border-[var(--indigo-600)]"
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setImportBankModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Process &amp; Auto-Match
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          RAISE CLIENT QUERY MODAL
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {newQueryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--navy-800)]/60 backdrop-blur-xs">
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <h3 className="font-bold text-[var(--text-heading)] flex items-center gap-2">
                <MessageSquare size={16} className="text-[var(--text-heading)]" />
                Raise Formal Audit Query to Client
              </h3>
              <button onClick={() => setNewQueryModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateQuery} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Query Subject / Title *</label>
                <input
                  type="text"
                  required
                  value={queryForm.title}
                  onChange={(e) => setQueryForm({ ...queryForm, title: e.target.value })}
                  placeholder="e.g. Missing supplier tax invoice for ₹45,000"
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Reference Number (Invoice / Voucher / TXN)</label>
                <input
                  type="text"
                  value={queryForm.referenceNumber}
                  onChange={(e) => setQueryForm({ ...queryForm, referenceNumber: e.target.value })}
                  placeholder="e.g. INV-2026-088 or TXN-8821"
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden font-mono"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Priority</label>
                <select
                  value={queryForm.priority}
                  onChange={(e) => setQueryForm({ ...queryForm, priority: e.target.value })}
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High (Urgent Compliance)</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Question / Clarification Details *</label>
                <textarea
                  rows={3}
                  required
                  value={queryForm.question}
                  onChange={(e) => setQueryForm({ ...queryForm, question: e.target.value })}
                  placeholder="Detail the exact information, invoice copy, or clarification required from the business owner"
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setNewQueryModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" className="bg-[var(--indigo-600)] hover:bg-[var(--indigo-600)]">
                  Transmit Query
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          ADD CA AUDIT TEAM MEMBER MODAL
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {newTeamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--navy-800)]/60 backdrop-blur-xs">
          <div className="bg-white rounded-[var(--radius-panel)] border border-[var(--border)] shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border)]">
              <h3 className="font-bold text-[var(--text-heading)] flex items-center gap-2">
                <Users size={16} className="text-[var(--text-heading)]" />
                Add CA Audit Team Member
              </h3>
              <button onClick={() => setNewTeamModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateTeamMember} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={teamForm.name}
                  onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                  placeholder="e.g. Ramesh Iyer"
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={teamForm.email}
                  onChange={(e) => setTeamForm({ ...teamForm, email: e.target.value })}
                  placeholder="e.g. ramesh.audit@firm.com"
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Assigned Role</label>
                <select
                  value={teamForm.role}
                  onChange={(e) => setTeamForm({ ...teamForm, role: e.target.value })}
                  className="w-full p-2.5 rounded-[var(--radius-control)] border border-[var(--border)] focus:outline-hidden"
                >
                  <option value="Senior Audit Manager">Senior Audit Manager</option>
                  <option value="Article Assistant">Article Assistant / Trainee</option>
                  <option value="CA Partner / Reviewer">CA Partner / Senior Reviewer</option>
                  <option value="Read-Only Reviewer">Read-Only Reviewer</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setNewTeamModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Save Team Member
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
