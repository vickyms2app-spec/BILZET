import { useState, useEffect } from "react";
import {
  PackagePlus,
  X,
  Barcode,
  Layers,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Boxes,
} from "lucide-react";
import { productsApi, categoriesApi } from "../../api";
import Button from "../common/Button";

export default function QuickAddProductModal({ isOpen, onClose, onSuccess }) {
  const [categories, setCategories] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    sku: "",
    barcode: "",
    categoryId: "",
    sellingPrice: "",
    purchasePrice: "",
    gstRate: "18",
    stock: "10",
    minStockAlert: "5",
    unit: "PIECE",
  });

  useEffect(() => {
    if (isOpen) {
      setError("");
      setForm({
        name: "",
        sku: `SKU-${Date.now().toString().slice(-5)}`,
        barcode: "",
        categoryId: "",
        sellingPrice: "",
        purchasePrice: "",
        gstRate: "18",
        stock: "10",
        minStockAlert: "5",
        unit: "PIECE",
      });

      categoriesApi.list().then((res) => {
        const list = res?.categories || [];
        setCategories(list);
        if (list.length > 0) {
          const firstCat = list[0];
          const defaultRate = firstCat.defaultGstRate !== undefined && firstCat.defaultGstRate !== null ? String(firstCat.defaultGstRate) : "18";
          setForm((prev) => ({
            ...prev,
            categoryId: firstCat.id || firstCat._id,
            gstRate: defaultRate,
          }));
        }
      }).catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Product name is required.");
      return;
    }
    if (!form.sellingPrice || Number(form.sellingPrice) < 0) {
      setError("Please enter a valid selling price.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim() || undefined,
        barcode: form.barcode.trim() || undefined,
        categoryId: form.categoryId || undefined,
        sellingPrice: Number(form.sellingPrice),
        purchasePrice: Number(form.purchasePrice || 0),
        gstRate: Number(form.gstRate || 0),
        stock: Number(form.stock || 0),
        stockQuantity: Number(form.stock || 0),
        minimumStock: Number(form.minStockAlert || 0),
        minStockAlert: Number(form.minStockAlert || 0),
        unit: form.unit,
      };

      const res = await productsApi.create(payload);
      if (onSuccess) onSuccess(res?.product || res);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to add product.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--ink)]/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-[var(--radius-panel)] max-w-lg w-full border border-[var(--border)] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[var(--border)] bg-[var(--canvas)]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[var(--slate-50)] border border-[var(--border)] text-[var(--text-secondary)] rounded-[var(--radius-control)]">
              <PackagePlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[var(--text-heading)] text-base">Quick Add Product</h3>
              <p className="text-xs text-[var(--text-muted)]">Instantly register new inventory item for billing</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] p-1.5 rounded-lg transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-[var(--surface)] border border-[var(--ink)] rounded-[var(--radius-control)] text-xs text-[var(--text-heading)] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Product Name <span className="text-[var(--text-heading)]">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Wireless Optical Mouse"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2 text-sm bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--ink)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                SKU / Item Code
              </label>
              <input
                type="text"
                placeholder="SKU-1001"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Barcode / EAN
              </label>
              <input
                type="text"
                placeholder="890123456789"
                value={form.barcode}
                onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--ink)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Category
              </label>
              <select
                value={form.categoryId}
                onChange={(e) => {
                  const newCatId = e.target.value;
                  const cat = categories.find((c) => (c.id || c._id) === newCatId);
                  const newRate = cat?.defaultGstRate !== undefined && cat?.defaultGstRate !== null ? String(cat.defaultGstRate) : "18";
                  setForm((prev) => ({
                    ...prev,
                    categoryId: newCatId,
                    gstRate: newRate,
                  }));
                }}
                className="w-full px-3 py-2 text-xs bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)]"
              >
                <option value="">General / None</option>
                {categories.map((c) => (
                  <option key={c.id || c._id} value={c.id || c._id}>
                    {c.name} ({c.defaultGstRate !== undefined && c.defaultGstRate !== null ? c.defaultGstRate : 18}% GST)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Unit of Measure
              </label>
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)]"
              >
                <option value="PIECE">Piece / Nos</option>
                <option value="BOX">Box</option>
                <option value="PACKET">Packet</option>
                <option value="KG">Kilogram (kg)</option>
                <option value="LITER">Liter (L)</option>
                <option value="METER">Meter (m)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Selling Price (₹) <span className="text-[var(--text-heading)]">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="499"
                value={form.sellingPrice}
                onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                className="w-full px-3 py-2 text-sm font-semibold bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-heading)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Cost Price (₹)
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="320"
                value={form.purchasePrice}
                onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-heading)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                GST Rate (%)
              </label>
              <select
                value={form.gstRate}
                onChange={(e) => setForm({ ...form, gstRate: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)]"
              >
                <option value="0">0% (Nil)</option>
                <option value="5">5%</option>
                <option value="12">12%</option>
                <option value="18">18%</option>
                <option value="28">28%</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Initial Stock Qty
              </label>
              <input
                type="number"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-heading)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Min Stock Alert Level
              </label>
              <input
                type="number"
                value={form.minStockAlert}
                onChange={(e) => setForm({ ...form, minStockAlert: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[var(--canvas)] border border-[var(--border)] rounded-[var(--radius-control)] text-[var(--text-heading)] focus:outline-none focus:ring-2 focus:border-[var(--slate-600)] focus:border-[var(--ink)]"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[var(--border)] rounded-[var(--radius-control)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas)] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] rounded-[var(--radius-control)] text-xs font-semibold disabled:opacity-50 transition flex items-center gap-1.5"
            >
              <PackagePlus className="w-4 h-4" />
              <span>{submitting ? "Adding…" : "Save Product"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
