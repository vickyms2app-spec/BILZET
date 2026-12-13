import { useEffect, useState, useMemo, useRef } from "react";
import { productsApi, categoriesApi } from "../api";
import {
  Plus,
  Search,
  Trash2,
  Pencil,
  Package,
  AlertTriangle,
  Layers,
  Tag,
  CheckCircle2,
  X,
  Save,
  Filter,
  FolderPlus,
  RefreshCw,
  AlertCircle,
  Folder,
  ArrowUpDown,
  Building2,
  Scan,
} from "lucide-react";
import LiquidButton from "../components/ui/LiquidButton";
import { apiError } from "../api/http";
import Modal from "../components/common/Modal";
import SearchBar from "../components/common/SearchBar";
import Button, { CompactIconButton } from "../components/common/Button";
import BarcodeScannerModal from "../components/pos/BarcodeScannerModal";
import SearchableSelect from "../components/common/SearchableSelect";
import SearchableCombobox from "../components/common/SearchableCombobox";
import { usePermissions } from "../hooks/usePermissions";
import { useRealtimeSync } from "../hooks/useRealtimeSync";
import { useStore } from "../store/storeContext";
import { handleSmartFormKeyDown } from "../utils/keyboardNavigation";
import {
  GST_RATES,
  isDecimalUnit,
  formatCurrencyINR,
  calculateProductPriceBreakdown,
} from "../utils/taxCalculation";

export default function Products() {
  const { hasPermission } = usePermissions();
  const canCreateCategory = hasPermission("inventory.create");
  // Navigation tabs: 'products' | 'categories'
  const [activeTab, setActiveTab] = useState("products");

  // Product Catalog State
  const [data, setData] = useState(null);
  const [cats, setCats] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [openProductModal, setOpenProductModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [productErr, setProductErr] = useState("");
  const [productSuccess, setProductSuccess] = useState("");
  const [productPriceMode, setProductPriceMode] = useState("INCLUSIVE");
  const [modalSellingPrice, setModalSellingPrice] = useState(0);
  const [modalGstRate, setModalGstRate] = useState(18);
  const [modalUnit, setModalUnit] = useState("piece");
  const [modalStock, setModalStock] = useState(0);
  const [modalCategoryId, setModalCategoryId] = useState("");
  const [hasManualGstOverride, setHasManualGstOverride] = useState(false);

  // Live preview breakdown using shared tax calculation service
  const previewBreakdown = useMemo(() => {
    return calculateProductPriceBreakdown({
      sellingPrice: modalSellingPrice,
      gstRate: modalGstRate,
      pricingMethod: productPriceMode,
    });
  }, [modalSellingPrice, modalGstRate, productPriceMode]);

  // Sync modal state when opening for edit or new product
  useEffect(() => {
    if (openProductModal) {
      if (editProduct) {
        setProductPriceMode(
          editProduct.isTaxInclusive || editProduct.pricingMethod === "INCLUSIVE"
            ? "INCLUSIVE"
            : "EXCLUSIVE"
        );
        setModalSellingPrice(Number(editProduct.sellingPrice || 0));
        setModalGstRate(Number(editProduct.gstRate !== undefined ? editProduct.gstRate : 18));
        setModalUnit(editProduct.unit || "piece");
        setModalStock(Number(editProduct.stock || editProduct.currentStock || 0));
        setModalCategoryId(
          editProduct.categoryId ||
          editProduct.category?._id ||
          editProduct.category?.id ||
          editProduct.category ||
          ""
        );
        setHasManualGstOverride(true); // Preserve product-specific saved tax rate on edit
      } else {
        setProductPriceMode("INCLUSIVE");
        setModalSellingPrice(0);
        setModalUnit("piece");
        setModalStock(0);
        setModalCategoryId("");
        setModalGstRate(18);
        setHasManualGstOverride(false);
      }
    }
  }, [openProductModal, editProduct]);

  // Category Index State
  const [categorySearch, setCategorySearch] = useState("");
  const [categorySortBy, setCategorySortBy] = useState("name"); // 'name' | 'products' | 'newest'
  const [openCategoryModal, setOpenCategoryModal] = useState(false);
  const [editCategory, setEditCategory] = useState(null);
  const [categoryModalGstRate, setCategoryModalGstRate] = useState(18);
  const [categoryErr, setCategoryErr] = useState("");
  const [categorySuccess, setCategorySuccess] = useState("");
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [prefillBarcode, setPrefillBarcode] = useState("");
  const productFormRef = useRef(null);
  const categoryFormRef = useRef(null);

  // Sync category modal state when opening for edit or new category
  useEffect(() => {
    if (openCategoryModal) {
      setCategoryErr("");
      if (editCategory) {
        setCategoryModalGstRate(
          Number(
            editCategory.defaultGstRate !== undefined && editCategory.defaultGstRate !== null
              ? editCategory.defaultGstRate
              : 18
          )
        );
      } else {
        setCategoryModalGstRate(18);
      }
    }
  }, [openCategoryModal, editCategory]);

  // Active Store Display
  const [activeStoreName, setActiveStoreName] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("bilzet_active_store") || "null");
      return stored?.name || stored?.shopName || "Default Store";
    } catch (_) {
      return "Default Store";
    }
  });

  // Load Products with filters
  const loadProducts = () => {
    const params = { page: 1, limit: 100, search };
    if (selectedCategory) {
      params.categoryId = selectedCategory;
    }
    return productsApi
      .list(params)
      .then((res) => {
        setData(res);
        setProductErr("");
      })
      .catch((e) => setProductErr(apiError(e)));
  };

  // Load Categories with associated product counts
  const loadCategories = () => {
    setCategoryLoading(true);
    return categoriesApi
      .list({ limit: 100 })
      .then((d) => {
        setCats(d.categories || []);
        setCategoryLoading(false);
      })
      .catch((e) => {
        setCategoryErr(apiError(e));
        setCategoryLoading(false);
      });
  };

  // Synchronized lifecycle & events
  useEffect(() => {
    loadProducts();
    loadCategories();

    const handleSync = () => {
      loadProducts();
      loadCategories();
      try {
        const stored = JSON.parse(localStorage.getItem("bilzet_active_store") || "null");
        if (stored?.name || stored?.shopName) {
          setActiveStoreName(stored.name || stored.shopName);
        }
      } catch (_) {}
    };

    window.addEventListener("bilzet:inventory-changed", handleSync);
    window.addEventListener("bilzet:products-changed", handleSync);
    window.addEventListener("bilzet:store-changed", handleSync);
    return () => {
      window.removeEventListener("bilzet:inventory-changed", handleSync);
      window.removeEventListener("bilzet:products-changed", handleSync);
      window.removeEventListener("bilzet:store-changed", handleSync);
    };
  }, [search, selectedCategory]);

  // Real-time synchronization
  useRealtimeSync(
    ["PRODUCT_CREATED", "PRODUCT_UPDATED", "STOCK_ADJUSTED", "PURCHASE_CREATED"],
    () => {
      loadProducts();
      loadCategories();
    }
  );

  // Product Save (Create / Edit)
  async function saveProduct(e) {
    e.preventDefault();
    if (savingProduct) return;
    setProductErr("");
    setProductSuccess("");
    const f = new FormData(e.currentTarget);
    const catVal = f.get("category") || f.get("categoryId") || modalCategoryId || undefined;
    if (!catVal) {
      setProductErr("Please select a category.");
      return;
    }
    const unitVal = f.get("unit") || modalUnit || "piece";

    const stockRaw = f.get("stock");
    const stockVal = stockRaw !== null && stockRaw !== undefined && stockRaw !== ""
      ? Number(stockRaw)
      : Number(modalStock || 0);

    // Quantity validation (Requirement 1)
    if (stockVal < 0) {
      setProductErr("Quantity (Opening Stock) cannot be negative.");
      return;
    }
    if (!isDecimalUnit(unitVal) && !Number.isInteger(stockVal)) {
      setProductErr(`Unit "${unitVal}" requires a whole number quantity (e.g. 10).`);
      return;
    }

    const sellingPriceVal = Number(f.get("sellingPrice") ?? modalSellingPrice ?? 0);
    if (sellingPriceVal < 0) {
      setProductErr("Selling price cannot be negative.");
      return;
    }

    const purchasePriceVal = Number(f.get("purchasePrice") || 0);
    if (purchasePriceVal < 0) {
      setProductErr("Purchase price cannot be negative.");
      return;
    }

    const gstRateVal = Number(f.get("gstRate") ?? modalGstRate ?? 0);
    if (gstRateVal < 0 || gstRateVal > 100) {
      setProductErr("GST rate must be between 0% and 100%.");
      return;
    }

    const p = {
      name: f.get("name")?.trim(),
      sku: f.get("sku")?.trim().toUpperCase(),
      barcode: f.get("barcode")?.trim() || undefined,
      category: catVal,
      categoryId: catVal,
      brand: f.get("brand")?.trim() || undefined,
      unit: unitVal,
      purchasePrice: purchasePriceVal,
      sellingPrice: sellingPriceVal,
      gstRate: gstRateVal,
      isTaxInclusive: productPriceMode === "INCLUSIVE",
      pricingMethod: productPriceMode,
      stock: stockVal,
      minimumStock: Number(f.get("minimumStock") || 5),
      isActive: true,
    };
    setSavingProduct(true);
    try {
      if (!localStorage.getItem("bilzet_active_store_id")) {
        await useStore.getState().fetchStores();
      }
      const editId = editProduct?.id || editProduct?._id;
      if (editId) {
        await productsApi.update(editId, p);
        setProductSuccess(`Product "${p.name}" updated successfully.`);
      } else {
        const createdRes = await productsApi.create(p);
        const createdProduct = createdRes?.product || createdRes?.data?.product;
        if (createdProduct) {
          setData((prev) => {
            const existing = prev?.data?.products || [];
            return {
              ...(prev || {}),
              data: {
                ...(prev?.data || {}),
                products: [
                  createdProduct,
                  ...existing.filter((item) => item.id !== createdProduct.id),
                ],
              },
            };
          });
        }
        setProductSuccess(`Product "${p.name}" created and synced to Stock Overview.`);
      }

      // Notify entire app of inventory & product catalog synchronization
      window.dispatchEvent(new CustomEvent("bilzet:inventory-changed"));
      window.dispatchEvent(new CustomEvent("bilzet:products-changed"));
      setOpenProductModal(false);
      setEditProduct(null);
      await Promise.all([loadProducts(), loadCategories()]);
      setTimeout(() => setProductSuccess(""), 4000);
    } catch (x) {
      setProductErr(apiError(x));
    } finally {
      setSavingProduct(false);
    }
  }

  // Product Delete / Deactivate
  async function removeProduct(id, name) {
    if (confirm(`Are you sure you want to delete product "${name || 'selected item'}"?`)) {
      try {
        setProductErr("");
        await productsApi.remove(id);
        setProductSuccess(`Product removed successfully.`);
        window.dispatchEvent(new CustomEvent("bilzet:inventory-changed"));
        window.dispatchEvent(new CustomEvent("bilzet:products-changed"));
        await Promise.all([loadProducts(), loadCategories()]);
        setTimeout(() => setProductSuccess(""), 4000);
      } catch (x) {
        setProductErr(apiError(x));
      }
    }
  }

  // Category Save (Create / Edit)
  async function saveCategory(e) {
    e.preventDefault();
    if (savingCategory) return;
    setCategoryErr("");
    setCategorySuccess("");
    const f = new FormData(e.currentTarget);
    const catName = f.get("name")?.trim();
    const catDesc = f.get("description")?.trim();
    const isActive = f.get("isActive") === "on";
    const rawGstRate = f.get("defaultGstRate") ?? categoryModalGstRate;
    const defaultGstRate = Number(rawGstRate);

    if (!catName) {
      setCategoryErr("Category name is required.");
      return;
    }

    if (!GST_RATES.includes(defaultGstRate)) {
      setCategoryErr(`Default GST rate must be one of: ${GST_RATES.join("%, ")}%.`);
      return;
    }

    setSavingCategory(true);
    try {
      if (!localStorage.getItem("bilzet_active_store_id")) {
        await useStore.getState().fetchStores();
      }
      const catId = editCategory?.id || editCategory?._id;
      if (catId) {
        await categoriesApi.update(catId, {
          name: catName,
          description: catDesc,
          defaultGstRate,
          isActive,
        });
        setCategorySuccess(`Category renamed to "${catName}" with ${defaultGstRate}% default GST.`);
      } else {
        await categoriesApi.create({
          name: catName,
          description: catDesc,
          defaultGstRate,
          isActive,
        });
        setCategorySuccess(`Category "${catName}" created with ${defaultGstRate}% default GST.`);
      }

      // Notify app that categories have updated (propagating names to products)
      window.dispatchEvent(new CustomEvent("bilzet:products-changed"));
      setOpenCategoryModal(false);
      setEditCategory(null);
      await Promise.all([loadCategories(), loadProducts()]);
      setTimeout(() => setCategorySuccess(""), 4000);
    } catch (x) {
      setCategoryErr(apiError(x));
    } finally {
      setSavingCategory(false);
    }
  }

  // Category Safe Deletion
  async function removeCategory(id, name, productCount) {
    setCategoryErr("");
    setCategorySuccess("");

    if (productCount > 0) {
      setCategoryErr("This category contains products and cannot be deleted. Reassign the products first.");
      return;
    }

    if (confirm(`Are you sure you want to delete category "${name}"?`)) {
      try {
        await categoriesApi.remove(id);
        setCategorySuccess(`Category "${name}" deleted successfully.`);
        if (selectedCategory === id) {
          setSelectedCategory("");
        }
        window.dispatchEvent(new CustomEvent("bilzet:products-changed"));
        await Promise.all([loadCategories(), loadProducts()]);
        setTimeout(() => setCategorySuccess(""), 4000);
      } catch (x) {
        setCategoryErr(apiError(x));
      }
    }
  }

  // Raw list & Filtered Products
  const rawProducts = data?.data?.products || [];
  const productsList = useMemo(() => {
    let list = rawProducts;
    if (selectedCategory) {
      list = list.filter((p) => {
        const catId = p.categoryId || p.category?.id || p.category?._id;
        return catId === selectedCategory;
      });
    }
    return list;
  }, [rawProducts, selectedCategory]);

  const totalProducts = rawProducts.length;
  const inStockCount = rawProducts.filter(
    (p) => (p.stock || 0) > (p.minimumStock || 5) && p.isActive !== false
  ).length;
  const lowStockCount = rawProducts.filter(
    (p) => (p.stock || 0) > 0 && (p.stock || 0) <= (p.minimumStock || 5) && p.isActive !== false
  ).length;
  const outOfStockCount = rawProducts.filter(
    (p) => (p.stock || 0) <= 0 && p.isActive !== false
  ).length;

  // Filtered & Sorted Categories
  const filteredCategories = useMemo(() => {
    let list = [...cats];
    if (categorySearch.trim()) {
      const q = categorySearch.toLowerCase();
      list = list.filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.description?.toLowerCase().includes(q)
      );
    }

    if (categorySortBy === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (categorySortBy === "products") {
      list.sort((a, b) => (b.productCount || 0) - (a.productCount || 0));
    } else if (categorySortBy === "newest") {
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }
    return list;
  }, [cats, categorySearch, categorySortBy]);

  return (
    <div className="space-y-5 pb-12 fade-up">
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          PAGE HEADER WITH TAB SWITCHER
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-[var(--radius-panel)] border border-[var(--border)]">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[var(--radius-control)] border border-[var(--ink)]/20 grid place-items-center text-[var(--text-heading)] bg-[var(--slate-50)] shrink-0">
            {activeTab === "products" ? <Package size={22} /> : <Layers size={22} />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="page-title">
                {activeTab === "products" ? "Product Inventory" : "Category Index"}
              </h1>
              <span className="badge badge-info uppercase tracking-wider flex items-center gap-1">
                <Building2 size={11} />
                <span>{activeStoreName}</span>
              </span>
            </div>
            <p className="page-desc">
              {activeTab === "products"
                ? "Unified inventory source of truth with real-time stock synchronization and category assignment"
                : "Central category index, product classifications, and safe deletion management"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {activeTab === "products" ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                icon={Scan}
                onClick={() => setShowScannerModal(true)}
              >
                Scan Barcode
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => {
                  setEditProduct(null);
                  setPrefillBarcode("");
                  setOpenProductModal(true);
                }}
              >
                Add Product
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => {
                setEditCategory(null);
                setOpenCategoryModal(true);
              }}
            >
              Add Category
            </Button>
          )}
        </div>
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          TABS NAVIGATION BAR
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="flex items-center gap-2 border-b border-[var(--border)] pb-1">
        <button
          onClick={() => setActiveTab("products")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-control)] font-semibold text-xs transition border ${
            activeTab === "products"
              ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
              : "bg-white text-[var(--text-secondary)] border-[var(--border)] hover:bg-[var(--canvas)] hover:bg-[var(--slate-600)]"
          }`}
        >
          <Package size={15} />
          <span>Product Inventory</span>
          <span
            className={`text-[10px] font-bold ${ activeTab === "products" ? "text-[var(--text-heading)]" : "text-[var(--text-secondary)]" }`}
          >
            {totalProducts}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("categories")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-control)] font-semibold text-xs transition border ${
            activeTab === "categories"
              ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
              : "bg-white text-[var(--text-secondary)] border-[var(--border)] hover:bg-[var(--canvas)] hover:bg-[var(--slate-600)]"
          }`}
        >
          <Layers size={15} />
          <span>Category Index</span>
          <span
            className={`text-[10px] font-bold ${ activeTab === "categories" ? "text-[var(--text-heading)]" : "text-[var(--text-secondary)]" }`}
          >
            {cats.length}
          </span>
        </button>
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          GLOBAL NOTIFICATIONS / ALERTS
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {productErr && activeTab === "products" && (
        <div className="rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--ink)] p-3.5 text-xs text-[var(--text-heading)] font-medium flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-[var(--text-heading)]" />
            <span>{productErr}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadProducts}
              className="px-2 py-1 rounded border border-[var(--border)] bg-white hover:bg-[var(--canvas)] text-[11px] font-semibold cursor-pointer"
            >
              Retry
            </button>
            <button onClick={() => setProductErr("")} className="text-[var(--text-heading)] hover:bg-[var(--slate-600)]">
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {productSuccess && activeTab === "products" && (
        <div className="rounded-[var(--radius-control)] bg-[var(--slate-50)] border border-[var(--border)] p-3.5 text-xs text-[var(--text-heading)] font-medium flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0 text-[var(--text-secondary)]" />
            <span>{productSuccess}</span>
          </div>
          <button onClick={() => setProductSuccess("")} className="text-[var(--text-secondary)] hover:bg-[var(--slate-600)]">
            <X size={14} />
          </button>
        </div>
      )}

      {categoryErr && activeTab === "categories" && (
        <div className="rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--ink)] p-3.5 text-xs text-[var(--text-heading)] font-medium flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-[var(--text-heading)]" />
            <span>{categoryErr}</span>
          </div>
          <button onClick={() => setCategoryErr("")} className="text-[var(--text-heading)] hover:bg-[var(--slate-600)]">
            <X size={14} />
          </button>
        </div>
      )}

      {categorySuccess && activeTab === "categories" && (
        <div className="rounded-[var(--radius-control)] bg-[var(--slate-50)] border border-[var(--border)] p-3.5 text-xs text-[var(--text-heading)] font-medium flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0 text-[var(--text-secondary)]" />
            <span>{categorySuccess}</span>
          </div>
          <button onClick={() => setCategorySuccess("")} className="text-[var(--text-secondary)] hover:bg-[var(--slate-600)]">
            <X size={14} />
          </button>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          VIEW 1: PRODUCT CATALOG
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "products" && (
        <div className="space-y-4">
          {/* METRICS CARDS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <div className="card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0">
                <Package size={18} />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[var(--text-secondary)] uppercase tracking-wider">Total Products</p>
                <p className="text-xl font-bold text-[var(--text-heading)] mt-0.5">{totalProducts}</p>
              </div>
            </div>

            <div className="card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-secondary)] border border-[var(--border)] flex items-center justify-center shrink-0">
                <CheckCircle2 size={18} />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[var(--text-secondary)] uppercase tracking-wider">In Stock</p>
                <p className="text-xl font-bold text-[var(--text-heading)] mt-0.5">{inStockCount}</p>
              </div>
            </div>

            <div className="card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--ink)] flex items-center justify-center shrink-0">
                <AlertTriangle size={18} />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[var(--text-secondary)] uppercase tracking-wider">Low Stock</p>
                <p className="text-xl font-bold text-[var(--text-heading)] mt-0.5">{lowStockCount}</p>
              </div>
            </div>

            <div className="card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--ink)] flex items-center justify-center shrink-0">
                <AlertCircle size={18} />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[var(--text-secondary)] uppercase tracking-wider">Out of Stock</p>
                <p className="text-xl font-bold text-[var(--text-heading)] mt-0.5">{outOfStockCount}</p>
              </div>
            </div>
          </div>

          {/* CATEGORY FILTER BAR */}
          <div className="bg-white p-3 rounded-[var(--radius-control)] border border-[var(--border)] flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] mr-2">
              <Filter size={14} className="text-[var(--text-heading)]" />
              <span>Category Filter:</span>
            </div>

            <button
              onClick={() => setSelectedCategory("")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                selectedCategory === ""
                  ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                  : "bg-[var(--canvas)] text-[var(--text-secondary)] border-[var(--border)] hover:bg-[var(--canvas)]"
              }`}
            >
              All Categories ({rawProducts.length})
            </button>

            {cats.map((cat) => {
              const catId = cat.id || cat._id;
              const isSelected = selectedCategory === catId;
              const productCount = rawProducts.filter(
                (p) => (p.categoryId || p.category?.id || p.category?._id) === catId
              ).length;

              return (
                <button
                  key={catId}
                  onClick={() => setSelectedCategory(isSelected ? "" : catId)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border inline-flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)]"
                      : "bg-[var(--canvas)] text-[var(--text-secondary)] border-[var(--border)] hover:bg-[var(--canvas)]"
                  }`}
                >
                  <span>{cat.name}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[10px] ${
                      isSelected ? "bg-[var(--ink-hover)]/60 text-white" : "bg-[var(--slate-50)]/80 text-[var(--text-secondary)]"
                    }`}
                  >
                    {productCount}
                  </span>
                </button>
              );
            })}
          </div>

          {/* TABLE CARD & SEARCH TOOLBAR */}
          <div className="card overflow-hidden">
            <div className="p-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
              <div className="flex items-center gap-3 w-full sm:max-w-md">
                <SearchBar
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onClear={() => setSearch("")}
                  placeholder="Search name, SKU, barcode, brand…"
                  className="w-full"
                />
              </div>

              <div className="flex items-center gap-3">
                {selectedCategory && (
                  <span className="inline-flex items-center gap-1 text-[var(--text-heading)] text-xs font-semibold">
                    <span>Filtering: {cats.find((c) => (c.id || c._id) === selectedCategory)?.name}</span>
                    <button onClick={() => setSelectedCategory("")} className="hover:bg-[var(--slate-600)]">
                      <X size={12} />
                    </button>
                  </span>
                )}
                <span className="text-xs text-[var(--text-muted)] font-medium whitespace-nowrap">
                  Showing {productsList.length} items
                </span>
              </div>
            </div>

            {!data ? (
              <div className="py-16 flex flex-col items-center justify-center text-[var(--text-muted)] gap-2">
                <div className="w-7 h-7 rounded-full border-2 bg-[var(--ink)] border-t-transparent animate-spin" />
                <p className="text-xs font-medium">Loading product inventory...</p>
              </div>
            ) : productsList.length === 0 ? (
              <div className="empty-state py-16">
                <div className="empty-state-icon">
                  <Package size={22} />
                </div>
                <p className="empty-state-title">No products found</p>
                <p className="empty-state-desc">
                  {selectedCategory
                    ? "No products belong to this category yet. Click Add Product to create one."
                    : search
                    ? `No products match "${search}". Try a different keyword.`
                    : 'Click "Add Product" to catalog your first item.'}
                </p>
                <LiquidButton variant="primary"
                  onClick={() => {
                    setEditProduct(null);
                    setOpenProductModal(true);
                  }}
                  className="mt-4"
                > <Plus size={14} /> <span>Add Product</span> </LiquidButton>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--canvas)] border-b border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Product Name</th>
                      <th className="px-4 py-3">Product SKU / Code</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3 text-right">Selling Price</th>
                      <th className="px-4 py-3 text-right">Available Stock</th>
                      <th className="px-4 py-3 text-right">Sold Quantity</th>
                      <th className="px-4 py-3 text-center">Low Stock Status</th>
                      <th className="px-4 py-3 text-right">Stock Value</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {productsList.map((p) => {
                      const availStock = Number(p.availableStock !== undefined ? p.availableStock : (p.stock ?? p.currentStock ?? 0));
                      const soldQty = Number(p.soldQuantity || 0);
                      const minStockVal = Number(p.minimumStock ?? 5);
                      const isOutOfStock = availStock <= 0;
                      const isLowStock = !isOutOfStock && availStock <= minStockVal;
                      const priceVal = Number(p.sellingPrice || 0);
                      const itemValuation = Number(p.stockValue !== undefined ? p.stockValue : (availStock * (priceVal || Number(p.purchasePrice || 0))));

                      return (
                        <tr key={p._id || p.id} className="hover:bg-[var(--canvas)] transition group">
                          {/* 1. Product Name */}
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[var(--text-heading)]">{p.name}</div>
                            {p.brand && (
                              <div className="text-[11px] text-[var(--text-muted)] font-normal">{p.brand}</div>
                            )}
                          </td>
                          {/* 2. Product SKU / Code */}
                          <td className="px-4 py-3 font-mono text-[11px] text-[var(--text-secondary)] font-medium">
                            {p.sku || p.code || "—"}
                          </td>
                          {/* 3. Category */}
                          <td className="px-4 py-3 text-[var(--text-secondary)]">
                            <span className="inline-block text-[var(--text-secondary)] text-[11px] font-medium">
                              {p.category?.name || p.category || "General"}
                            </span>
                          </td>
                          {/* Price */}
                          <td className="px-4 py-3 text-right font-semibold font-mono text-[var(--text-heading)]">
                            ₹{priceVal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                          </td>
                          {/* 4. Available Stock */}
                          <td className="px-4 py-3 text-right">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold font-mono ${ isOutOfStock ? "text-[var(--text-heading)]" : isLowStock ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}
                            >
                              {availStock} {p.unit || "pcs"}
                            </span>
                          </td>
                          {/* 5. Sold Quantity */}
                          <td className="px-4 py-3 text-right font-mono font-medium text-[var(--text-secondary)]">
                            {soldQty} {p.unit || "pcs"}
                          </td>
                          {/* 6. Low Stock Status */}
                          <td className="px-4 py-3 text-center">
                            {p.isActive === false ? (
                              <span className="inline-block text-[10px] font-semibold text-[var(--text-secondary)]">
                                Inactive
                              </span>
                            ) : isOutOfStock ? (
                              <span className="inline-block text-[10px] font-semibold text-[var(--text-heading)]">
                                Out of Stock
                              </span>
                            ) : isLowStock ? (
                              <span className="inline-block text-[10px] font-semibold text-[var(--text-heading)]">
                                Low Stock
                              </span>
                            ) : (
                              <span className="inline-block text-[10px] font-semibold text-[var(--text-heading)]">
                                In Stock
                              </span>
                            )}
                          </td>
                          {/* 7. Stock Value */}
                          <td className="px-4 py-3 text-right font-mono font-semibold text-[var(--text-heading)]">
                            ₹{itemValuation.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                          </td>
                          {/* Actions */}
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5 opacity-80 group-hover:opacity-100">
                              <CompactIconButton
                                variant="primary"
                                size="sm"
                                icon={Pencil}
                                onClick={() => {
                                  setEditProduct(p);
                                  setOpenProductModal(true);
                                }}
                                title="Edit Product"
                              />
                              <CompactIconButton
                                variant="danger"
                                size="sm"
                                icon={Trash2}
                                onClick={() => removeProduct(p._id || p.id, p.name)}
                                title="Delete Product"
                              />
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
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          VIEW 2: CATEGORY INDEX
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {activeTab === "categories" && (
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="p-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
              <div className="flex items-center gap-3 w-full sm:max-w-md">
                <SearchBar
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  onClear={() => setCategorySearch("")}
                  placeholder="Search categories by name or description…"
                  className="w-full"
                />
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-xs text-[var(--text-secondary)] font-medium flex items-center gap-1">
                  <ArrowUpDown size={13} />
                  <span>Sort by:</span>
                </span>
                <select
                  value={categorySortBy}
                  onChange={(e) => setCategorySortBy(e.target.value)}
                  className="px-2.5 py-1.5 border border-[var(--border)] rounded-lg text-xs font-semibold text-[var(--text-secondary)] bg-white outline-none focus:border-[var(--ink)]"
                >
                  <option value="name">Name (A-Z)</option>
                  <option value="products">Product Count</option>
                  <option value="newest">Newest First</option>
                </select>
                <span className="text-xs text-[var(--text-muted)] font-medium whitespace-nowrap ml-2">
                  Total {filteredCategories.length} categories
                </span>
              </div>
            </div>

            {categoryLoading ? (
              <div className="py-16 flex flex-col items-center justify-center text-[var(--text-muted)] gap-2">
                <div className="w-7 h-7 rounded-full border-2 bg-[var(--ink)] border-t-transparent animate-spin" />
                <p className="text-xs font-medium">Loading Category Index...</p>
              </div>
            ) : filteredCategories.length === 0 ? (
              <div className="empty-state py-16">
                <div className="empty-state-icon">
                  <Layers size={22} />
                </div>
                <p className="empty-state-title">No categories found</p>
                <p className="empty-state-desc">
                  {categorySearch
                    ? `No categories match "${categorySearch}".`
                    : 'Click "Add Category" to create your first category classification.'}
                </p>
                <LiquidButton variant="primary"
                  onClick={() => {
                    setEditCategory(null);
                    setOpenCategoryModal(true);
                  }}
                  className="mt-4"
                > <Plus size={14} /> <span>Add Category</span> </LiquidButton>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--canvas)] border-b border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3 w-16">#</th>
                      <th className="px-4 py-3">Category Name</th>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3">Default GST Rate</th>
                      <th className="px-4 py-3 text-center">Associated Products</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {filteredCategories.map((c, index) => {
                      const catId = c.id || c._id;
                      const productCount =
                        c.productCount ??
                        rawProducts.filter(
                          (p) => (p.categoryId || p.category?.id || p.category?._id) === catId
                        ).length;

                      return (
                        <tr key={catId} className="hover:bg-[var(--canvas)] transition group">
                          <td className="px-4 py-3 font-mono text-[11px] text-[var(--text-muted)]">
                            {index + 1}
                          </td>
                          <td className="px-4 py-3 font-semibold text-[var(--text-heading)]">
                            <div className="flex items-center gap-2">
                              <span className="w-7 h-7 rounded-lg bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0">
                                <Folder size={14} />
                              </span>
                              <span>{c.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[var(--text-secondary)] max-w-xs truncate">
                            {c.description || "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center text-[var(--text-heading)] text-[11px] font-semibold">
                              {c.defaultGstRate !== undefined && c.defaultGstRate !== null ? c.defaultGstRate : 18}% GST
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold ${ productCount > 0 ? "text-[var(--text-heading)]" : "text-[var(--text-secondary)]" }`}
                            >
                              <Package size={12} />
                              <span>{productCount} items</span>
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block text-[10px] font-semibold ${ c.isActive !== false ? "text-[var(--text-heading)]" : "text-[var(--text-secondary)]" }`}
                            >
                              {c.isActive !== false ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5 opacity-80 group-hover:opacity-100">
                              <CompactIconButton
                                variant="primary"
                                size="sm"
                                icon={Pencil}
                                onClick={() => {
                                  setEditCategory(c);
                                  setOpenCategoryModal(true);
                                }}
                                title="Edit Category"
                              />
                              <CompactIconButton
                                variant="danger"
                                size="sm"
                                icon={Trash2}
                                onClick={() => removeCategory(catId, c.name, productCount)}
                                title="Delete Category"
                              />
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
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          CREATE / EDIT PRODUCT MODAL
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <Modal
        isOpen={openProductModal}
        onClose={() => setOpenProductModal(false)}
        title={editProduct ? "Edit Product" : "Add New Product"}
        subtitle={
          editProduct
            ? "Update catalog item details, category assignment and pricing"
            : "Create a new catalog item with automatic Stock Overview synchronization"
        }
        icon={Tag}
        iconColor="text-[var(--text-heading)] bg-[var(--slate-50)] bg-[var(--ink)]/20"
        maxWidth="max-w-xl"
        footer={
          <>
            <Button
              variant="neutral"
              size="sm"
              icon={X}
              onClick={() => setOpenProductModal(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={Save}
              loading={savingProduct}
              disabled={savingProduct}
              onClick={() => {
                productFormRef.current?.requestSubmit?.();
              }}
            >
              {editProduct ? "Save Changes" : "Create Product"}
            </Button>
          </>
        }
      >
        <form
          key={editProduct?.id || editProduct?._id || prefillBarcode || "new-product"}
          id="product-form"
          ref={productFormRef}
          onKeyDown={(e) => handleSmartFormKeyDown(e, productFormRef.current)}
          onSubmit={saveProduct}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs max-h-[75vh] overflow-y-auto pr-1"
        >
          {productErr && (
            <div className="sm:col-span-2 p-2.5 rounded-lg bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--ink)] text-xs font-medium">
              {productErr}
            </div>
          )}
          {/* â”€â”€ ROW 1: Product Name â”€â”€ */}
          <div className="sm:col-span-2">
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Product Name *</label>
            <input
              name="name"
              required
              defaultValue={editProduct?.name}
              placeholder="e.g. Basmati Rice 5kg / Office Chair"
              className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-medium text-[var(--text-heading)]"
            />
          </div>

          {/* â”€â”€ ROW 2: SKU Code | Barcode â”€â”€ */}
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">SKU Code *</label>
            <input
              name="sku"
              required
              defaultValue={editProduct?.sku}
              placeholder="e.g. OFC-1001"
              className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-mono text-[var(--text-heading)] uppercase"
            />
          </div>

          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Barcode</label>
            <input
              name="barcode"
              defaultValue={editProduct?.barcode || prefillBarcode}
              placeholder="e.g. 8901030383822 (auto-generated if empty)"
              className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-mono text-[var(--text-heading)]"
            />
          </div>

          {/* ── ROW 3: Category | Brand ── */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-semibold text-[var(--text-secondary)]">Category *</label>
              {modalCategoryId && (
                <span className="text-[10px] font-semibold text-[var(--text-heading)]">
                  {cats.find((c) => (c.id || c._id) === modalCategoryId)?.defaultGstRate ?? 18}% default
                </span>
              )}
            </div>
            <SearchableCombobox
              name="category"
              required
              value={modalCategoryId}
              placeholder="Choose Category..."
              searchPlaceholder="Search or type category name..."
              emptyMessage="No categories match your search."
              canCreate={canCreateCategory}
              createLabel="Add category"
              options={cats.map((c) => ({
                value: c.id || c._id,
                label: c.name,
                badge: `${c.defaultGstRate !== undefined && c.defaultGstRate !== null ? c.defaultGstRate : 18}% GST`,
                subtitle: c.description || undefined,
                raw: c,
              }))}
              onChange={(newCatId, optRaw) => {
                setModalCategoryId(newCatId);
                const cat = optRaw || cats.find((c) => (c.id || c._id) === newCatId);
                if (cat) {
                  const catRate = Number(
                    cat.defaultGstRate !== undefined && cat.defaultGstRate !== null
                      ? cat.defaultGstRate
                      : 18
                  );
                  if (!editProduct && !hasManualGstOverride) {
                    setModalGstRate(catRate);
                  }
                }
              }}
              onCreateOption={async (categoryName) => {
                const res = await categoriesApi.create({
                  name: categoryName,
                  defaultGstRate: Number(modalGstRate ?? 18),
                  isActive: true,
                });
                const createdCat = res?.category || res?.data?.category || res;
                await loadCategories();
                window.dispatchEvent(new CustomEvent("bilzet:categories-changed"));
                const createdId = createdCat?.id || createdCat?._id;
                if (createdId) {
                  return { value: createdId, label: createdCat.name || categoryName, raw: createdCat };
                }
                return null;
              }}
            />
          </div>

          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Brand</label>
            <input
              name="brand"
              defaultValue={editProduct?.brand}
              placeholder="e.g. ComfortPlus"
              className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-medium text-[var(--text-heading)]"
            />
          </div>

          {/* ── ROW 4: Unit | Purchase Price ── */}
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Unit *</label>
            <SearchableSelect
              name="unit"
              required
              value={modalUnit}
              onChange={(val) => setModalUnit(val)}
              placeholder="Select Unit"
              searchPlaceholder="Search unit..."
              options={[
                { value: "piece", label: "Piece (Pcs)" },
                { value: "nos", label: "Nos (Numbers)" },
                { value: "kg", label: "Kg (Kilograms)" },
                { value: "gram", label: "Gram (G)" },
                { value: "litre", label: "Litre (Ltr)" },
                { value: "ml", label: "Millilitre (ml)" },
                { value: "metre", label: "Metre (M)" },
                { value: "box", label: "Box (Boxes)" },
                { value: "pack", label: "Pack (Pkt)" },
                { value: "dozen", label: "Dozen (Dzn)" },
                { value: "roll", label: "Roll (Rll)" },
                { value: "set", label: "Set (Sets)" },
                { value: "bundle", label: "Bundle (Bndl)" },
              ]}
            />
          </div>

          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Purchase Price (₹) *</label>
            <input
              name="purchasePrice"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={editProduct?.purchasePrice || 0}
              placeholder="0.00"
              className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-semibold font-mono text-[var(--text-heading)]"
            />
          </div>

          {/* â”€â”€ ROW 5: Quantity or Opening Stock | Minimum Alert Stock (Requirement 1) â”€â”€ */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-semibold text-[var(--text-secondary)]">
                {editProduct ? "Quantity (Current Stock)" : "Quantity (Opening Stock) *"}
              </label>
              <span className="text-[10px] font-semibold text-[var(--text-heading)] uppercase tracking-wide">
                {modalUnit}
              </span>
            </div>
            <input
              name="stock"
              type="number"
              step={isDecimalUnit(modalUnit) ? "any" : "1"}
              min="0"
              required
              value={modalStock}
              onChange={(e) => setModalStock(e.target.value)}
              disabled={!!editProduct}
              placeholder={isDecimalUnit(modalUnit) ? "e.g. 10.5" : "e.g. 20"}
              className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-medium font-mono text-[var(--text-heading)] disabled:bg-[var(--canvas)] disabled:text-[var(--text-muted)]"
            />
            <p className="text-[10px] text-[var(--text-muted)] mt-1">
              {editProduct
                ? "Initial stock recorded at creation. Adjust via Stock Overview."
                : isDecimalUnit(modalUnit)
                ? "Decimal quantities supported for this unit (e.g. 2.500)"
                : "Whole numbers only for this unit (e.g. 10)"}
            </p>
          </div>

          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Minimum Alert Stock</label>
            <input
              name="minimumStock"
              type="number"
              step={isDecimalUnit(modalUnit) ? "any" : "1"}
              min="0"
              defaultValue={editProduct?.minimumStock !== undefined ? editProduct.minimumStock : 5}
              placeholder="5"
              className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-medium font-mono text-[var(--text-heading)]"
            />
            <p className="text-[10px] text-[var(--text-muted)] mt-1">
              Threshold for low-stock notification alerts
            </p>
          </div>

          {/* â”€â”€ ROW 6: Selling Price | GST Rate (Requirements 2, 3 & 4) â”€â”€ */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-semibold text-[var(--text-secondary)]">Selling Price (₹) *</label>
              <span
                className={`text-[10px] font-bold ${ productPriceMode === "INCLUSIVE" ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}
              >
                {productPriceMode === "INCLUSIVE" ? "GST Inclusive (MRP)" : "GST Exclusive (+Tax)"}
              </span>
            </div>
            <input
              name="sellingPrice"
              type="number"
              step="0.01"
              min="0"
              required
              value={modalSellingPrice}
              onChange={(e) => setModalSellingPrice(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-bold font-mono text-[var(--text-heading)]"
            />
            <p className="text-[10px] text-[var(--text-muted)] mt-1">
              {productPriceMode === "INCLUSIVE"
                ? "Final price customer pays (tax included)"
                : "Taxable base price before GST is added"}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold text-[var(--text-secondary)]">GST Rate (%) *</label>
              <div className="flex items-center gap-1.5">
                {modalCategoryId && (
                  (() => {
                    const selectedCat = cats.find((c) => (c.id || c._id) === modalCategoryId);
                    const catRate = Number(
                      selectedCat?.defaultGstRate !== undefined && selectedCat?.defaultGstRate !== null
                        ? selectedCat.defaultGstRate
                        : 18
                    );
                    if (Number(modalGstRate) !== catRate) {
                      return (
                        <LiquidButton variant="secondary"
                          type="button"
                          onClick={() => {
                            setModalGstRate(catRate);
                            setHasManualGstOverride(false);
                          }}
                          className="rounded"
                          title="Click to reset to category default rate"
                        > Use Cat ({catRate}%) </LiquidButton>
                      );
                    }
                    return (
                      <span className="text-[10px] text-[var(--text-heading)] font-medium">
                        Category Default ({catRate}%)
                      </span>
                    );
                  })()
                )}
                <span className="text-[10px] text-[var(--text-heading)] font-bold">Standard Brackets</span>
              </div>
            </div>
            <input
              id="product-gst-input"
              name="gstRate"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={modalGstRate}
              onChange={(e) => {
                setModalGstRate(e.target.value);
                setHasManualGstOverride(true);
              }}
              className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-bold font-mono text-[var(--text-heading)]"
              placeholder="e.g. 18, 12, 5"
            />
            {/* Quick-select GST rates: 0%, 3%, 5%, 12%, 18%, 28% */}
            <div className="flex flex-wrap gap-1 mt-1.5">
              {GST_RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => {
                    setModalGstRate(rate);
                    setHasManualGstOverride(true);
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition border cursor-pointer ${
                    Number(modalGstRate) === rate
                      ? "bg-[var(--ink)] text-white bg-[var(--ink)]"
                      : "bg-[var(--canvas)] hover:bg-[var(--slate-50)] hover:bg-[var(--slate-600)] text-[var(--text-secondary)] border-[var(--border)]"
                  }`}
                >
                  {rate}%
                </button>
              ))}
            </div>
          </div>

          {/* â”€â”€ ROW 7: Selling Price Includes GST? — GST Inclusive / GST Exclusive (Requirement 2) â”€â”€ */}
          <div className="sm:col-span-2 p-3.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--canvas)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-[var(--text-heading)] block">
                Selling Price Includes GST? *
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                Determines how tax is calculated in POS &amp; Invoices
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Option A: GST Inclusive */}
              <label
                onClick={() => setProductPriceMode("INCLUSIVE")}
                className={`p-3 rounded-[var(--radius-control)] border transition cursor-pointer flex flex-col gap-1 ${
                  productPriceMode === "INCLUSIVE"
                    ? "bg-white bg-[var(--ink)] ring-2 text-[var(--brand-green)]"
                    : "bg-white/80 border-[var(--border)] hover:border-[var(--border)]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="pricingMethod"
                    value="INCLUSIVE"
                    checked={productPriceMode === "INCLUSIVE"}
                    onChange={() => setProductPriceMode("INCLUSIVE")}
                    className="w-4 h-4 text-[var(--text-heading)] border-[var(--border)] focus:border-[var(--slate-600)] cursor-pointer"
                  />
                  <span className="font-bold text-xs text-[var(--text-heading)]">
                    GST Inclusive
                  </span>
                </div>
                <span className="text-[10px] text-[var(--text-secondary)] pl-6 leading-tight">
                  The entered selling price already includes GST. Tax is extracted backwards for billing.
                </span>
              </label>

              {/* Option B: GST Exclusive */}
              <label
                onClick={() => setProductPriceMode("EXCLUSIVE")}
                className={`p-3 rounded-[var(--radius-control)] border transition cursor-pointer flex flex-col gap-1 ${
                  productPriceMode === "EXCLUSIVE"
                    ? "bg-white bg-[var(--ink)] ring-2 text-[var(--brand-green)]"
                    : "bg-white/80 border-[var(--border)] hover:border-[var(--border)]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="pricingMethod"
                    value="EXCLUSIVE"
                    checked={productPriceMode === "EXCLUSIVE"}
                    onChange={() => setProductPriceMode("EXCLUSIVE")}
                    className="w-4 h-4 text-[var(--text-heading)] border-[var(--border)] focus:border-[var(--slate-600)] cursor-pointer"
                  />
                  <span className="font-bold text-xs text-[var(--text-heading)]">
                    GST Exclusive
                  </span>
                </div>
                <span className="text-[10px] text-[var(--text-secondary)] pl-6 leading-tight">
                  GST will be calculated and added to the entered selling price during billing.
                </span>
              </label>
            </div>
          </div>

          {/* â”€â”€ ROW 8: Taxable Value | GST Amount | Final Selling Price preview (Requirement 3) â”€â”€ */}
          <div className="sm:col-span-2 p-3 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Tax Breakdown &amp; Final Price Preview
              </span>
              <span className="text-[10px] font-mono text-[var(--text-secondary)]">
                Mode: {productPriceMode === "INCLUSIVE" ? "Inclusive (MRP)" : "Exclusive (+Tax)"}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-[var(--border)] text-[11px] grid grid-cols-3 gap-2 text-center">
              <div>
                <span className="text-[10px] text-[var(--text-muted)] block font-medium">Taxable Value</span>
                <span className="font-bold text-[var(--text-heading)] font-mono">
                  {formatCurrencyINR(previewBreakdown.taxableValue)}
                </span>
              </div>
              <div className="border-x border-[var(--border)]">
                <span className="text-[10px] text-[var(--text-muted)] block font-medium">
                  GST Amount ({modalGstRate}%)
                </span>
                <span className="font-bold text-[var(--text-heading)] font-mono">
                  +{formatCurrencyINR(previewBreakdown.gstAmount)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[var(--text-muted)] block font-medium">Final Selling Price</span>
                <span className="font-bold text-[var(--text-heading)] font-mono">
                  {formatCurrencyINR(previewBreakdown.finalSellingPrice)}
                </span>
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          CREATE / EDIT CATEGORY MODAL
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <Modal
        isOpen={openCategoryModal}
        onClose={() => setOpenCategoryModal(false)}
        title={editCategory ? "Edit Category" : "Add New Category"}
        subtitle={
          editCategory
            ? "Update category name and classification details. Changes will propagate across all products."
            : "Create a new product category for classification and filtering"
        }
        icon={FolderPlus}
        iconColor="text-[var(--text-heading)] bg-[var(--canvas)] border-[var(--border)]"
        maxWidth="max-w-md"
        footer={
          <>
            <Button
              variant="neutral"
              size="sm"
              icon={X}
              onClick={() => setOpenCategoryModal(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={Save}
              loading={savingCategory}
              disabled={savingCategory}
              onClick={() => {
                categoryFormRef.current?.requestSubmit?.();
              }}
            >
              {editCategory ? "Save Changes" : "Create Category"}
            </Button>
          </>
        }
      >
        <form
          id="category-form"
          ref={categoryFormRef}
          onKeyDown={(e) => handleSmartFormKeyDown(e, categoryFormRef.current)}
          onSubmit={saveCategory}
          className="space-y-4 text-xs"
        >
          {categoryErr && (
            <div className="p-2.5 rounded-lg bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--ink)] text-xs font-medium">
              {categoryErr}
            </div>
          )}
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Category Name *</label>
            <input
              name="name"
              required
              defaultValue={editCategory?.name}
              placeholder="e.g. Office Furniture"
              className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] font-semibold text-[var(--text-heading)]"
            />
          </div>

          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Description</label>
            <textarea
              name="description"
              rows={3}
              defaultValue={editCategory?.description || ""}
              placeholder="e.g. Desks, chairs, cabinets, and ergonomic furniture items"
              className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] text-[var(--text-heading)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="cat-default-gst" className="block font-semibold text-[var(--text-secondary)]">
                Default GST Tax Rate (%) *
              </label>
              <span className="text-[10px] font-bold text-[var(--text-heading)]">
                Category Default
              </span>
            </div>
            <select
              id="cat-default-gst"
              name="defaultGstRate"
              value={categoryModalGstRate}
              onChange={(e) => setCategoryModalGstRate(Number(e.target.value))}
              className="w-full px-3 py-2 border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)] bg-white font-semibold text-[var(--text-heading)]"
            >
              <option value={0}>0% (Nil / Exempted Goods)</option>
              <option value={3}>3% (Precious Metals / Jewelry)</option>
              <option value={5}>5% (Essential Goods & Groceries)</option>
              <option value={12}>12% (Processed Goods & Standard Items)</option>
              <option value={18}>18% (Standard Rate - Most Products)</option>
              <option value={28}>28% (Luxury & Demerit Goods)</option>
            </select>
            {/* Quick selectable rate chips */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {GST_RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setCategoryModalGstRate(rate)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition border cursor-pointer ${
                    Number(categoryModalGstRate) === rate
                      ? "bg-[var(--ink)] text-white bg-[var(--ink)]"
                      : "bg-[var(--canvas)] text-[var(--text-secondary)] border-[var(--border)] hover:bg-[var(--canvas)]"
                  }`}
                >
                  {rate}%
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] mt-2 leading-relaxed">
              Applied by default when creating products in this category. You can override it for individual products.
            </p>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="cat-active"
              name="isActive"
              defaultChecked={editCategory ? editCategory.isActive !== false : true}
              className="w-4 h-4 text-[var(--text-heading)] rounded border-[var(--border)] focus:border-[var(--slate-600)]"
            />
            <label htmlFor="cat-active" className="font-semibold text-[var(--text-secondary)] cursor-pointer">
              Active Category
            </label>
          </div>
        </form>
      </Modal>

      <BarcodeScannerModal
        isOpen={showScannerModal}
        onClose={() => setShowScannerModal(false)}
        mode="inventory"
        title="Scan Product Barcode"
        footerText="Found products open for editing; unknown barcodes can be registered immediately."
        availableProducts={rawProducts}
        onProductScanned={(prod) => {
          setShowScannerModal(false);
          setEditProduct(prod);
          setOpenProductModal(true);
          return { success: true, message: `Loaded "${prod.name}"` };
        }}
        onRegisterNewProduct={(code) => {
          setShowScannerModal(false);
          setEditProduct(null);
          setPrefillBarcode(code || "");
          setOpenProductModal(true);
        }}
      />
    </div>
  );
}
