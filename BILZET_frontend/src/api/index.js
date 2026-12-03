import { http } from "./http";
import {
  mockDashboardData,
  mockProducts,
  mockCustomers,
  mockCategories,
  mockInventory,
  mockTeamMembers,
  mockRoles,
  mockPermissionsCatalog,
  mockSubscriptionUsage,
} from "./mockData";

const unwrap = (r) => r.data.data;

export const EMPTY_DASHBOARD_DATA = {
  rangeSales: 0,
  rangeRevenue: 0,
  rangeBills: 0,
  rangePaidBills: 0,
  rangeUnpaidBills: 0,
  rangeExpenses: 0,
  rangePurchases: 0,
  rangePurchasesCount: 0,
  rangeProfit: 0,
  realizedPercentage: 0,
  profitMarginPercentage: 0,
  averageOrderValue: 0,
  todaySales: 0,
  todayRevenue: 0,
  todayBills: 0,
  todayProfit: 0,
  todayExpenses: 0,
  todayPurchases: 0,
  todayPurchasesCount: 0,
  monthSales: 0,
  monthBills: 0,
  yearSales: 0,
  yearBills: 0,
  totalSales: 0,
  pendingPayments: 0,
  totalProducts: 0,
  lowStockProducts: 0,
  inventoryValuation: 0,
  totalCustomers: 0,
  totalSuppliers: 0,
  chartData: [],
  trendData: { "7days": [], today: [], yesterday: [] },
  paymentMethodSummary: [],
  topSellingProducts: [],
  recentSales: [],
  lowStockProductsList: [],
  gstSummary: null,
};

// Gracefully return empty state instead of fake demo numbers if backend is unreachable
const withFallback = (promise, fallbackValue) =>
  promise.catch((err) => {
    console.warn("Backend API unreachable:", err?.message || err);
    return fallbackValue;
  });

export const authApi = {
  login: (p) => http.post("/auth/login", p).then(unwrap),
  register: (p) => http.post("/auth/register", p).then(unwrap),
  googleLogin: (credential) => http.post("/auth/google", { credential }).then(unwrap),
  clerkSync: (p, token) =>
    http
      .post(
        "/auth/clerk-sync",
        p,
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      )
      .then(unwrap),
  me: () => http.get("/auth/me").then(unwrap),
  logout: () => http.post("/auth/logout").then(unwrap),
};

export const productsApi = {
  list: (p) =>
    withFallback(
      http.get("/products", { params: p }).then((r) => r.data),
      { products: [], total: 0 }
    ),
  get: (id) => http.get(`/products/${id}`).then(unwrap),
  create: (p) => http.post("/products", p).then(unwrap),
  update: (id, p) => http.patch(`/products/${id}`, p).then(unwrap),
  remove: (id) => http.delete(`/products/${id}`).then(unwrap),
  barcode: (b) =>
    http.get(`/products/barcode/${encodeURIComponent(b)}`).then(unwrap),
  low: (p) =>
    http.get("/products/low-stock", { params: p }).then((r) => r.data),
};

export const categoriesApi = {
  list: (params) =>
    withFallback(
      http.get("/categories", { params }).then(unwrap),
      { categories: mockCategories }
    ),
  create: (p) => http.post("/categories", p).then(unwrap),
  update: (id, p) => http.patch(`/categories/${id}`, p).then(unwrap),
  remove: (id) => http.delete(`/categories/${id}`).then(unwrap),
};

export const customersApi = {
  list: (p) =>
    withFallback(
      http.get("/customers", { params: p }).then((r) => r.data),
      { customers: [], total: 0 }
    ),
  get: (id) => http.get(`/customers/${id}`).then(unwrap),
  create: (p) => http.post("/customers", p).then(unwrap),
  update: (id, p) => http.patch(`/customers/${id}`, p).then(unwrap),
  purchases: (id, p) =>
    http.get(`/customers/${id}/purchases`, { params: p }).then((r) => r.data),
  payments: (id, p) =>
    http.get(`/customers/${id}/payments`, { params: p }).then((r) => r.data),
};

export const salesApi = {
  list: (p) => http.get("/sales", { params: p }).then((r) => r.data),
  mySales: (p) => http.get("/sales/my", { params: p }).then((r) => r.data),
  get: (id) => http.get(`/sales/${id}`).then(unwrap),
  create: (p) => http.post("/sales", p).then(unwrap),
  return: (id, p) => http.post(`/sales/${id}/return`, p).then(unwrap),
  recordPayment: (id, p) => http.post(`/sales/${id}/payment`, p).then(unwrap),
  auditTrail: (id) => http.get(`/sales/${id}/audit-trail`).then(unwrap),
  activity: (p) => http.get("/sales/activity", { params: p }).then(unwrap),
  void: (id, reason) => http.post(`/sales/${id}/void`, { reason }).then(unwrap),
  returns: () => withFallback(http.get("/sales/returns").then(unwrap), []),
  challans: () => withFallback(http.get("/sales/challans").then(unwrap), []),
  createChallan: (p) => http.post("/sales/challans", p).then(unwrap),
  paymentsInList: (p) =>
    withFallback(http.get("/sales/payments-in", { params: p }).then(unwrap), { payments: [] }),
  paymentIn: (p) => http.post("/sales/payments-in", p).then(unwrap),
};

export const quotationsApi = {
  list: (p) => withFallback(http.get("/quotations", { params: p }).then((r) => r.data), { quotations: [], total: 0 }),
  getNextNumber: (p) =>
    http
      .get("/quotations/next-number", { params: p })
      .then(unwrap)
      .catch(() => ({ quotationNumber: `QUO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}` })),
  get: (id) => http.get(`/quotations/${id}`).then(unwrap),
  create: (p) => http.post("/quotations", p).then(unwrap),
  update: (id, p) => http.patch(`/quotations/${id}`, p).then(unwrap),
  updateStatus: (id, status) => http.patch(`/quotations/${id}/status`, { status }).then(unwrap),
  convertToInvoice: (id, p) => http.post(`/quotations/${id}/convert-to-invoice`, p).then(unwrap),
  remove: (id) => http.delete(`/quotations/${id}`).then(unwrap),
};

export const dashboardApi = {
  get: (params) => withFallback(http.get("/dashboard", { params }).then(unwrap), EMPTY_DASHBOARD_DATA),
};

export const inventoryApi = {
  list: (p) =>
    withFallback(
      http.get("/inventory", { params: p }).then((r) => r.data),
      { data: { inventory: [] }, total: 0 }
    ),
  low: (p) =>
    withFallback(
      http.get("/inventory/low-stock", { params: p }).then((r) => r.data),
      { data: { inventory: [] } }
    ),
  history: (p) =>
    withFallback(
      http.get("/inventory/history", { params: p }).then((r) => r.data),
      { data: [] }
    ),
  adjust: (p) => http.post("/inventory/adjust", p).then(unwrap),
};

export const warehousesApi = {
  list: () => withFallback(http.get("/warehouses").then(unwrap), { warehouses: [] }),
  create: (p) => http.post("/warehouses", p).then(unwrap),
  update: (id, p) => http.patch(`/warehouses/${id}`, p).then(unwrap),
  remove: (id) => http.delete(`/warehouses/${id}`).then(unwrap),
  transfer: (p) => http.post("/warehouses/transfer", p).then(unwrap),
  transfers: () => withFallback(http.get("/warehouses/transfers").then(unwrap), { transfers: [] }),
};

export const suppliersApi = {
  list: (p) =>
    withFallback(
      http.get("/suppliers", { params: p }).then((r) => r.data),
      { data: { suppliers: [] }, total: 0 }
    ),
  create: (p) => http.post("/suppliers", p).then(unwrap),
  update: (id, p) => http.patch(`/suppliers/${id}`, p).then(unwrap),
  get: (id) => http.get(`/suppliers/${id}`).then(unwrap),
};

export const purchasesApi = {
  list: (p) => withFallback(http.get("/purchases", { params: p }).then(unwrap), { purchases: [] }),
  get: (id) => http.get(`/purchases/${id}`).then(unwrap),
  create: (p) => http.post("/purchases", p).then(unwrap),
  orders: (p) => withFallback(http.get("/purchases/orders", { params: p }).then(unwrap), { purchaseOrders: [] }),
  createOrder: (p) => http.post("/purchases/orders", p).then(unwrap),
  updateOrderStatus: (id, status) => http.patch(`/purchases/orders/${id}/status`, { status }).then(unwrap),
  returns: (p) => http.post("/purchases/returns", p).then(unwrap),
  debitNotes: (p) => withFallback(http.get("/purchases/debit-notes", { params: p }).then(unwrap), { debitNotes: [] }),
  createDebitNote: (p) => http.post("/purchases/debit-notes", p).then(unwrap),
};

export const staffApi = {
  list: (p) => withFallback(http.get("/staff", { params: p }).then(unwrap), { staff: [] }),
  create: (p) => http.post("/staff", p).then(unwrap),
  update: (id, p) => http.patch(`/staff/${id}`, p).then(unwrap),
  remove: (id) => http.delete(`/staff/${id}`).then(unwrap),
  attendance: (params) => withFallback(http.get("/staff/attendance", { params }).then(unwrap), { attendances: [] }),
  markAttendance: (p) => http.post("/staff/attendance", p).then(unwrap),
  updateAttendance: (id, p) => http.patch(`/staff/attendance/${id}`, p).then(unwrap),
  deleteAttendance: (id) => http.delete(`/staff/attendance/${id}`).then(unwrap),
  checkInSelf: () => http.post("/staff/attendance/check-in").then(unwrap),
  checkOutSelf: () => http.post("/staff/attendance/check-out").then(unwrap),
  getMyAttendanceToday: () => withFallback(http.get("/staff/attendance/me").then(unwrap), null),
  getMyAttendanceHistory: (params) => withFallback(http.get("/staff/attendance/history", { params }).then(unwrap), { attendances: [] }),
  payroll: (params) => withFallback(http.get("/staff/payroll", { params }).then(unwrap), { payrolls: [] }),
  generatePayroll: (p) => http.post("/staff/payroll", p).then(unwrap),
};

export const onlineOrdersApi = {
  list: (p) => withFallback(http.get("/online-orders", { params: p }).then(unwrap), { orders: [] }),
  create: (p) => http.post("/online-orders", p).then(unwrap),
  updateStatus: (id, status) => http.patch(`/online-orders/${id}/status`, { status }).then(unwrap),
};

export const smsApi = {
  list: () => withFallback(http.get("/sms-campaigns").then(unwrap), { campaigns: [] }),
  create: (p) => http.post("/sms-campaigns", p).then(unwrap),
  status: () =>
    withFallback(http.get("/sms-campaigns/status").then(unwrap), {
      provider: {
        status: "SANDBOX",
        provider: "Standard SMS Engine",
        creditsRemaining: 1000,
        costPerSms: 0.25,
      },
    }),
  sendTest: (p) => http.post("/sms-campaigns/send-test", p).then(unwrap),
};

export const auditLogsApi = {
  list: () => withFallback(http.get("/audit-logs").then(unwrap), { logs: [] }),
};

export const expensesApi = {
  list: (p) =>
    withFallback(
      http.get("/expenses", { params: p }).then((r) => r.data),
      { data: { expenses: [] }, total: 0 }
    ),
  create: (p) => http.post("/expenses", p).then(unwrap),
  update: (id, p) => http.patch(`/expenses/${id}`, p).then(unwrap),
  remove: (id) => http.delete(`/expenses/${id}`).then(unwrap),
};

export const reportsApi = {
  sales: (p) => http.get("/reports/sales", { params: p }).then(unwrap),
  daily: (p) => http.get("/reports/sales/daily", { params: p }).then(unwrap),
  monthly: (year) => http.get("/reports/sales/monthly", { params: { year } }).then(unwrap),
  yearly: () => http.get("/reports/sales/yearly").then(unwrap),
  profit: (p) => http.get("/reports/profit", { params: p }).then(unwrap),
  inventory: () => http.get("/reports/inventory").then(unwrap),
  gst: (p) => http.get("/reports/gst", { params: p }).then(unwrap),
  analytics: () => withFallback(http.get("/reports/analytics").then(unwrap), { report: {} }),
};

export const settingsApi = {
  get: () =>
    withFallback(http.get("/settings/shop").then(unwrap), {
      shopName: "",
      ownerName: "",
      phone: "",
      email: "",
      address: "",
      gstin: "",
      state: "",
      stateCode: "",
      invoicePrefix: "INV-",
      paperSize: "A4",
      terms: "",
      logoUrl: "",
      signatureUrl: "",
      showLogoOnInvoices: true,
      showSignatureOnInvoices: true,
    }),
  update: (p) => http.patch("/settings/shop", p).then(unwrap),
  uploadBranding: (data) => http.post("/settings/branding/upload", data).then(unwrap),
  removeBranding: (type) => http.delete(`/settings/branding/${type}`).then(unwrap),
  updateBrandingPreferences: (prefs) => http.put("/settings/branding/preferences", prefs).then(unwrap),
};

export const usersApi = {
  list: (p) =>
    withFallback(
      http.get("/users", { params: p }).then(unwrap),
      { users: mockTeamMembers, usage: mockSubscriptionUsage }
    ),
  get: (id) => http.get(`/users/${id}`).then(unwrap),
  create: (p) => http.post("/users", p).then(unwrap),
  update: (id, p) => http.patch(`/users/${id}`, p).then(unwrap),
  toggleStatus: (id, isActive) => http.patch(`/users/${id}/status`, { isActive }).then(unwrap),
  remove: (id) => http.delete(`/users/${id}`).then(unwrap),
  getPermissions: (id) =>
    withFallback(
      http.get(`/users/${id}/permissions`).then(unwrap),
      { permissions: mockPermissionsCatalog.permissions }
    ),
  updatePermissions: (id, overrides) => http.patch(`/users/${id}/permissions`, { overrides }).then(unwrap),
};

export const teamApi = usersApi;

export const subscriptionApi = {
  getStatus: async () => {
    try {
      const res = await http.get("/subscription/status").then(unwrap);
      if (res && res.planTier) {
        const tierUpper = String(res.planTier).toUpperCase();
        const tierCap = tierUpper.charAt(0) + tierUpper.slice(1).toLowerCase();
        // Only persist to localStorage if the backend confirms a valid active plan
        const isValidActive = ["PRO", "PREMIUM", "ENTERPRISE"].includes(tierUpper) && res.isActive !== false && !res.isExpired;
        try {
          localStorage.setItem(
            "bilzet_subscription_data",
            JSON.stringify({
              currentPlan: tierCap,
              planTier: tierUpper,
              status: res.status || "ACTIVE",
              expiresAt: res.expiresAt,
              isActive: isValidActive,
              planName: res.planName,
            })
          );
        } catch (_) {}
      }
      return res;
    } catch (err) {
      console.warn("[subscriptionApi.getStatus] API fetch warning:", err?.message || err);
      // CRITICAL: On error, ALWAYS return FREE. Never use cached localStorage to restore a
      // paid plan — the backend is the single source of truth for subscription entitlements.
      // Stale localStorage may hold an expired or cancelled plan indefinitely.
      return {
        planTier: "FREE",
        actualPlanTier: "FREE",
        planName: "Free Starter",
        status: "ACTIVE",
        isActive: true,
        isExpired: false,
        currentPlan: "FREE",
      };
    }
  },
  getPlans: () => http.get("/subscription/plans").then(unwrap),
  getDealerOffers: (params) =>
    http.get("/subscription/dealer-offers", { params }).then(unwrap).catch(() => ({ offers: [] })),
  validateDealerOffer: (data) =>
    http.post("/subscription/dealer-offers/validate", data).then(unwrap),
  getUsage: async () => {
    try {
      const res = await http.get("/subscription/usage").then(unwrap);
      return res;
    } catch (err) {
      // On error, return FREE defaults. Never infer seat limits from cached localStorage.
      // The backend is the single source of truth — stale caches must not grant paid access.
      return {
        planTier: "FREE",
        planName: "Free Starter",
        usedSeats: 0,
        maxSeats: 0,
        remainingSeats: 0,
        canAddUser: false,
      };
    }
  },
  upgrade: async (p) => {
    const res = await http.post("/subscription/upgrade", p).then(unwrap);
    if (res && res.planTier) {
      const tierUpper = String(res.planTier).toUpperCase();
      const tierCap = tierUpper.charAt(0) + tierUpper.slice(1).toLowerCase();
      try {
        localStorage.setItem(
          "bilzet_subscription_data",
          JSON.stringify({
            currentPlan: tierCap,
            planTier: tierUpper,
            status: res.status || "ACTIVE",
            expiresAt: res.expiresAt,
            isActive: res.isActive !== false,
            planName: res.planName,
          })
        );
        window.dispatchEvent(new CustomEvent("bilzet:subscription_updated", { detail: res }));
      } catch (_) {}
    }
    return res;
  },
  verifyPayment: async (p) => {
    const res = await http.post("/subscription/verify-payment", p).then(unwrap);
    if (res && res.planTier) {
      const tierUpper = String(res.planTier).toUpperCase();
      const tierCap = tierUpper.charAt(0) + tierUpper.slice(1).toLowerCase();
      try {
        localStorage.setItem(
          "bilzet_subscription_data",
          JSON.stringify({
            currentPlan: tierCap,
            planTier: tierUpper,
            status: res.status || "ACTIVE",
            expiresAt: res.expiresAt,
            isActive: res.isActive !== false,
            planName: res.planName,
          })
        );
        window.dispatchEvent(new CustomEvent("bilzet:subscription_updated", { detail: res }));
      } catch (_) {}
    }
    return res;
  },
  cancel: async () => {
    const res = await http.post("/subscription/cancel").then(unwrap);
    try {
      localStorage.setItem(
        "bilzet_subscription_data",
        JSON.stringify({ currentPlan: "Free", planTier: "FREE", status: "CANCELLED" })
      );
      window.dispatchEvent(new CustomEvent("bilzet:subscription_updated", { detail: res }));
    } catch (_) {}
    return res;
  },
  createRazorpayOrder: (payload) => http.post("/subscription/razorpay/create-order", payload).then(unwrap),
  verifyRazorpayPayment: async (payload) => {
    const res = await http.post("/subscription/razorpay/verify", payload).then(unwrap);
    if (res && res.planTier) {
      const tierUpper = String(res.planTier).toUpperCase();
      const tierCap = tierUpper.charAt(0) + tierUpper.slice(1).toLowerCase();
      try {
        localStorage.setItem(
          "bilzet_subscription_data",
          JSON.stringify({
            currentPlan: tierCap,
            planTier: tierUpper,
            status: res.status || "ACTIVE",
            expiresAt: res.expiresAt,
            isActive: res.isActive !== false,
            planName: res.planName,
          })
        );
        window.dispatchEvent(new CustomEvent("bilzet:subscription_updated", { detail: res }));
      } catch (_) {}
    }
    return res;
  },
  switchPlan: async (payload) => {
    const res = await http.post("/subscription/switch", payload).then(unwrap);
    if (res && res.planTier) {
      const tierUpper = String(res.planTier).toUpperCase();
      const tierCap = tierUpper.charAt(0) + tierUpper.slice(1).toLowerCase();
      try {
        localStorage.setItem(
          "bilzet_subscription_data",
          JSON.stringify({
            currentPlan: tierCap,
            planTier: tierUpper,
            status: res.status || "ACTIVE",
            expiresAt: res.expiresAt,
            isActive: res.isActive !== false,
            planName: res.planName,
          })
        );
        window.dispatchEvent(new CustomEvent("bilzet:subscription_updated", { detail: res }));
      } catch (_) {}
    }
    return res;
  },
  getRazorpayConfig: () => http.get("/subscription/razorpay/config").then(unwrap),
  getBillCredits: () => http.get("/subscription/bill-credits").then(unwrap),
  buyBillPack: (data) => http.post("/subscription/buy-bill-pack", data).then(unwrap),
};

export const rolesApi = {
  list: () =>
    withFallback(
      http.get("/roles").then(unwrap),
      { roles: mockRoles }
    ),
  permissionsCatalog: () =>
    withFallback(
      http.get("/roles/permissions").then(unwrap),
      mockPermissionsCatalog
    ),
  create: (p) => http.post("/roles", p).then(unwrap),
  update: (id, p) => http.patch(`/roles/${id}`, p).then(unwrap),
  remove: (id) => http.delete(`/roles/${id}`).then(unwrap),
};

export const subscriptionUsageApi = {
  get: () =>
    withFallback(
      http.get("/subscription/usage").then(unwrap),
      mockSubscriptionUsage
    ),
};

export const caConnectApi = {
  getStatus: () => http.get("/ca-connect/status").then(unwrap),
  list: () => http.get("/ca-connect/accountants").then(unwrap),
  invite: (p) => http.post("/ca-connect/invite", p).then(unwrap),
  remove: (id) => http.delete(`/ca-connect/invite/${id}`).then(unwrap),
  getActivity: (p) => http.get("/ca-connect/activity", { params: p }).then(unwrap),
  getInvoices: (p) => http.get("/ca-connect/invoices", { params: p }).then(unwrap),
  getFinancialSummary: (p) => http.get("/ca-connect/financial-summary", { params: p }).then(unwrap),
  getCreditNotes: (p) => http.get("/ca-connect/credit-notes", { params: p }).then(unwrap),
  getDiscrepancies: (p) => http.get("/ca-connect/discrepancies", { params: p }).then(unwrap),
  resolveDiscrepancy: (id, data) => http.patch(`/ca-connect/discrepancies/${id}/resolve`, data).then(unwrap),
};

export const referralApi = {
  getInfo: () => http.get("/referral/info").then(unwrap),
  validate: (code) => http.get("/referral/validate", { params: { code } }).then(unwrap),
  apply: (code) => http.post("/referral/apply", { code }).then(unwrap),
};

export const storesApi = {
  list: () => http.get("/stores").then(unwrap),
  switch: (storeId) => http.post("/stores/switch", { storeId }).then(unwrap),
  create: (p) => http.post("/stores", p).then(unwrap),
  registerShop: (payload) => http.post("/stores/register-shop", payload).then(unwrap),
  getOnboardingStatus: () => http.get("/stores/onboarding-status").then(unwrap),
};
export const storeApi = storesApi;

export const superAdminApi = {
  getOverview: () => http.get("/super-admin/overview").then(unwrap),
  getPlatformDashboard: () => http.get("/super-admin/platform-dashboard").then(unwrap),
  getUsers: (params) => http.get("/super-admin/users", { params }).then(unwrap),
  updateUserStatus: (id, isActive) => http.patch(`/super-admin/users/${id}/status`, { isActive }).then(unwrap),
  updateUserRole: (id, data) => http.patch(`/super-admin/users/${id}/role`, data).then(unwrap),
  resetPassword: (id, newPassword) => http.post(`/super-admin/users/${id}/reset-password`, { newPassword }).then(unwrap),
  getBusinesses: (params) => http.get("/super-admin/businesses", { params }).then(unwrap),
  updateBusinessStatus: (id, data) => http.patch(`/super-admin/businesses/${id}/status`, data).then(unwrap),
  getSubscriptions: () => http.get("/super-admin/subscriptions").then(unwrap),
  updateSubscription: (id, data) => http.patch(`/super-admin/subscriptions/${id}`, data).then(unwrap),
  getPayments: (params) => http.get("/super-admin/payments", { params }).then(unwrap),
  getAuditLogs: (params) => http.get("/super-admin/audit-logs", { params }).then(unwrap),
  getCustomers: (params) => http.get("/super-admin/customers", { params }).then(unwrap),
  getConfig: () => http.get("/super-admin/config").then(unwrap),
  updateConfig: (data) => http.patch("/super-admin/config", data).then(unwrap),
  getDealerOffers: () => http.get("/super-admin/dealer-offers").then(unwrap),
  createDealerOffer: (data) => http.post("/super-admin/dealer-offers", data).then(unwrap),
  updateDealerOffer: (id, data) => http.patch(`/super-admin/dealer-offers/${id}`, data).then(unwrap),
  deleteDealerOffer: (id) => http.delete(`/super-admin/dealer-offers/${id}`).then(unwrap),
  getEcosystemOverview: () => http.get("/super-admin/ecosystem/overview").then(unwrap),
  reviewBusinessApplication: (id, data) => http.patch(`/super-admin/ecosystem/business/${id}/review`, data).then(unwrap),
  reviewCaApplication: (id, data) => http.patch(`/super-admin/ecosystem/ca/${id}/review`, data).then(unwrap),
  reviewDealerApplication: (id, data) => http.patch(`/super-admin/ecosystem/dealer/${id}/review`, data).then(unwrap),
  updatePartnerCategory: (id, data) => http.patch(`/super-admin/ecosystem/partner-categories/${id}`, data).then(unwrap),
  updatePartnerCommission: (id, data) => http.patch(`/super-admin/ecosystem/commissions/${id}`, data).then(unwrap),
  processPartnerPayout: (id, data) => http.patch(`/super-admin/ecosystem/payouts/${id}`, data).then(unwrap),
};

export const caPortalApi = {
  getStores: () => http.get("/ca-portal/stores").then(unwrap),
  getInvoices: (params) => http.get("/ca-portal/invoices", { params }).then(unwrap),
  getInvoice: (id) => http.get(`/ca-portal/invoices/${id}`).then(unwrap),
  getAuditTrail: (id) => http.get(`/ca-portal/invoices/${id}/audit-trail`).then(unwrap),
  getActivity: (params) => http.get("/ca-portal/activity", { params }).then(unwrap),
  getFinancialSummary: (params) => http.get("/ca-portal/financial-summary", { params }).then(unwrap),
  getCreditNotes: (params) => http.get("/ca-portal/credit-notes", { params }).then(unwrap),
  getInvoiceCreditNotes: (id) => http.get(`/ca-portal/invoices/${id}/credit-notes`).then(unwrap),
  // Module 4: Purchases & Suppliers
  getPurchases: (params) => http.get("/ca-portal/purchases", { params }).then(unwrap),
  getSuppliers: (params) => http.get("/ca-portal/suppliers", { params }).then(unwrap),
  // Module 5: Payments & Bank Reconciliation
  getPayments: (params) => http.get("/ca-portal/payments", { params }).then(unwrap),
  // Module 6: Expenses
  getExpenses: (params) => http.get("/ca-portal/expenses", { params }).then(unwrap),
  // Module 8: Inventory & Stock Movements
  getInventory: (params) => http.get("/ca-portal/inventory", { params }).then(unwrap),
  // Module 2: Tasks Pipeline
  getTasks: (params) => http.get("/ca-portal/tasks", { params }).then(unwrap),
  createTask: (data, params) => http.post("/ca-portal/tasks", data, { params }).then(unwrap),
  updateTask: (id, data, params) => http.patch(`/ca-portal/tasks/${id}`, data, { params }).then(unwrap),
  deleteTask: (id, params) => http.delete(`/ca-portal/tasks/${id}`, { params }).then(unwrap),
  // Module 10: Discrepancies & Corrections
  getDiscrepancies: (params) => http.get("/ca-portal/discrepancies", { params }).then(unwrap),
  flagDiscrepancy: (data, params) => http.post("/ca-portal/discrepancies", data, { params }).then(unwrap),
  resolveDiscrepancy: (id, data) => http.patch(`/ca-connect/discrepancies/${id}/resolve`, data).then(unwrap),
  verifyDiscrepancy: (id, data, params) => http.patch(`/ca-portal/discrepancies/${id}/verify`, data, { params }).then(unwrap),
  // Module 9: Documents & Evidence
  getDocuments: (params) => http.get("/ca-portal/documents", { params }).then(unwrap),
  createDocument: (data, params) => http.post("/ca-portal/documents", data, { params }).then(unwrap),
  // Module 13: Period Closing & Sign-off
  getPeriodClosings: (params) => http.get("/ca-portal/period-closings", { params }).then(unwrap),
  closePeriod: (data, params) => http.post("/ca-portal/period-closings", data, { params }).then(unwrap),
  signOffPeriod: (id, data, params) => http.post(`/ca-portal/period-closings/${id}/sign-off`, data, { params }).then(unwrap),
  // Audit Rules Engine
  getAuditRules: (params) => http.get("/ca-portal/audit-rules", { params }).then(unwrap),
  runAuditRules: (data, params) => http.post("/ca-portal/audit-rules/run", data, { params }).then(unwrap),
  // Bank & Payment Reconciliation
  getBankReconciliation: (params) => http.get("/ca-portal/bank-reconciliation", { params }).then(unwrap),
  importBankStatement: (data, params) => http.post("/ca-portal/bank-reconciliation/import", data, { params }).then(unwrap),
  updateBankMatch: (id, data, params) => http.patch(`/ca-portal/bank-reconciliation/match/${id}`, data, { params }).then(unwrap),
  // Reports & Workpapers
  getWorkpapers: (params) => http.get("/ca-portal/workpapers", { params }).then(unwrap),
  // Exceptions Inbox (B2B, B2C, SEZ & Live Billing Sync)
  getExceptions: (params) => http.get("/ca-portal/exceptions", { params }).then(unwrap),
  syncExceptions: (data, params) => http.post("/ca-portal/exceptions/sync", data, { params }).then(unwrap),
  getException: (id, params) => http.get(`/ca-portal/exceptions/${id}`, { params }).then(unwrap),
  updateExceptionStatus: (id, data, params) => http.patch(`/ca-portal/exceptions/${id}/status`, data, { params }).then(unwrap),
  addExceptionNote: (id, data, params) => http.post(`/ca-portal/exceptions/${id}/notes`, data, { params }).then(unwrap),
  requestExceptionDocument: (id, data, params) => http.post(`/ca-portal/exceptions/${id}/request-document`, data, { params }).then(unwrap),
  classifyExceptionCustomer: (id, data, params) => http.post(`/ca-portal/exceptions/${id}/classify`, data, { params }).then(unwrap),
};

export const realtimeApi = {
  getReconcile: (businessId) => http.get("/realtime/reconcile", { params: { businessId } }).then(unwrap),
  ping: (businessId) => http.get("/realtime/ping", { params: { businessId } }).then(unwrap),
};

export const caInvitationApi = {
  invite: (payload) => http.post("/ca-invitations", payload).then(unwrap),
  list: (params) => http.get("/ca-invitations", { params }).then(unwrap),
  getConnected: (params) => http.get("/ca-invitations/connected", { params }).then(unwrap),
  resend: (id) => http.post(`/ca-invitations/${id}/resend`).then(unwrap),
  revoke: (id) => http.post(`/ca-invitations/${id}/revoke`).then(unwrap),
  disconnect: (caUserId, params) => http.delete(`/ca-invitations/connected/${caUserId}`, { params }).then(unwrap),
  verify: (token) => http.get("/ca-invitations/verify", { params: { token } }).then(unwrap),
  accept: (payload) => http.post("/ca-invitations/accept", payload).then(unwrap),
  decline: (payload) => http.post("/ca-invitations/decline", payload).then(unwrap),
};

export const roleInvitationApi = {
  invite: (payload) => http.post("/invitations", payload).then(unwrap),
  list: (params) => withFallback(http.get("/invitations", { params }).then(unwrap), { invitations: [] }),
  getMyInvitations: () => withFallback(http.get("/invitations/my").then(unwrap), { invitations: [] }),
  verify: (token) => http.get("/invitations/verify", { params: { token } }).then(unwrap),
  accept: (payload) => http.post("/invitations/accept", payload).then(unwrap),
  decline: (payload) => http.post("/invitations/decline", payload).then(unwrap),
  resend: (id) => http.post(`/invitations/${id}/resend`).then(unwrap),
  revoke: (id) => http.post(`/invitations/${id}/revoke`).then(unwrap),
  generateRoleLink: (payload) => http.post("/invitations/generate-link", payload).then(unwrap),
  getLink: (id) => http.get(`/invitations/${id}/link`).then(unwrap),
};

export const notificationApi = {
  list: (params) => withFallback(http.get("/notifications", { params }).then(unwrap), { notifications: [], unreadCount: 0, total: 0 }),
  getUnreadCount: () => withFallback(http.get("/notifications/unread-count").then(unwrap), { unreadCount: 0 }),
  markRead: (id) => withFallback(http.patch(`/notifications/${id}/read`).then(unwrap), { isRead: true }),
  markAllRead: () => withFallback(http.post("/notifications/mark-all-read").then(unwrap), { count: 0 }),
};

export const memberApi = {
  list: (params) => http.get("/members", { params }).then(unwrap),
  updateRole: (id, payload) => http.patch(`/members/${id}`, payload).then(unwrap),
  remove: (id) => http.delete(`/members/${id}`).then(unwrap),
};

export const caReferralApi = {
  // CA Portal endpoints
  getDashboard: () => http.get('/ca-referral/dashboard').then(unwrap),
  getReferrals: (params) => http.get('/ca-referral/referrals', { params }).then(unwrap),
  getPayouts: (params) => http.get('/ca-referral/payouts', { params }).then(unwrap),
  submitRedemption: (payload) => http.post('/ca-referral/redemptions', payload).then(unwrap),
  validateCode: (code) => http.get(`/ca-referral/validate/${encodeURIComponent(code)}`).then(unwrap),

  // Super Admin Management endpoints
  getAdminReferrals: (params) => http.get('/ca-referral/admin/referrals', { params }).then(unwrap),
  getAdminRedemptions: (params) => http.get('/ca-referral/admin/redemptions', { params }).then(unwrap),
  approveRedemption: (id, notes) => http.post(`/ca-referral/admin/redemptions/${id}/approve`, { notes }).then(unwrap),
  rejectRedemption: (id, reason) => http.post(`/ca-referral/admin/redemptions/${id}/reject`, { reason }).then(unwrap),
  recordPayout: (id, payload) => http.post(`/ca-referral/admin/redemptions/${id}/payout`, payload).then(unwrap),
  getConfig: () => http.get('/ca-referral/admin/config').then(unwrap),
  updateConfig: (payload) => http.put('/ca-referral/admin/config', payload).then(unwrap),
};

export const scannerApi = {
  createPairRequest: () => http.post('/scanner/pair-request').then(unwrap),
  getDevices: () => http.get('/scanner/devices').then(unwrap),
  revokeDevice: (deviceId) => http.delete(`/scanner/devices/${deviceId}`).then(unwrap),
  verifyPair: (payload) => http.post('/scanner/pair-verify', payload).then(unwrap),
  reconnect: (payload) => http.post('/scanner/reconnect', payload).then(unwrap),
  sendScan: (payload) => http.post('/scanner/scan', payload).then(unwrap),
  disconnect: (payload) => http.post('/scanner/disconnect', payload).then(unwrap),
};

export const whatsappApi = {
  connect: () => http.post('/whatsapp/connect').then(unwrap),
  getQr: () => http.get('/whatsapp/qr').then(unwrap),
  getStatus: () => http.get('/whatsapp/status').then(unwrap),
  refreshQr: () => http.post('/whatsapp/refresh-qr').then(unwrap),
  disconnect: (payload = { unlink: true }) => http.post('/whatsapp/disconnect', payload).then(unwrap),
  sendInvoice: (payload) => http.post('/whatsapp/send-invoice', payload).then(unwrap),
  getMessages: (invoiceId) => http.get(`/whatsapp/messages/${encodeURIComponent(invoiceId)}`).then(unwrap),
};

export const ecosystemApi = {
  getMe: () => http.get('/ecosystem/me').then(unwrap),
  applyBusiness: (payload) => http.post('/ecosystem/business/apply', payload).then(unwrap),
  applyCa: (payload) => http.post('/ecosystem/ca/apply', payload).then(unwrap),
  activateCaWorkspace: () => http.post('/ecosystem/ca/activate-workspace').then(unwrap),
  applyDealer: (payload) => http.post('/ecosystem/dealer/apply', payload).then(unwrap),
  getDealerDashboard: () => http.get('/ecosystem/dealer/dashboard').then(unwrap),
  createDealerReferral: (payload) => http.post('/ecosystem/dealer/referrals', payload).then(unwrap),
  requestDealerPayout: (payload) => http.post('/ecosystem/dealer/payouts', payload).then(unwrap),
};

export const supportApi = {
  createTicket: (payload) => http.post('/support/tickets', payload).then(unwrap),
  getMyTickets: () => http.get('/support/tickets').then(unwrap),
  getTicket: (id) => http.get(`/support/tickets/${id}`).then(unwrap),
  reply: (id, payload) => http.post(`/support/tickets/${id}/reply`, payload).then(unwrap),
  adminListTickets: (params) => http.get('/support/admin/tickets', { params }).then(unwrap),
  adminUpdateTicket: (id, payload) => http.patch(`/support/admin/tickets/${id}`, payload).then(unwrap),
};




