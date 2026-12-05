import { useState, useEffect } from "react";
import { PackagePlus, AlertCircle } from "lucide-react";
import { productsApi, categoriesApi } from "../../api";
import ResponsiveModal from "../common/ResponsiveModal";
import SearchableCombobox from "../common/SearchableCombobox";
import SearchableSelect from "../common/SearchableSelect";
import FormInput from "../common/FormInput";
import ConsistentButton from "../common/ConsistentButton";
import { usePermissions } from "../../hooks/usePermissions";

export default function QuickAddProductModal({ isOpen, onClose, onSuccess }) {
  const { hasPermission } = usePermissions();
  const canCreateCategory = hasPermission("inventory.create");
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
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      title="Quick Add Product"
      subtitle="Instantly register new inventory item for billing"
      icon={PackagePlus}
      maxWidth="max-w-lg"
      footer={
        <>
          <ConsistentButton type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </ConsistentButton>
          <ConsistentButton
            type="submit"
            form="quick-add-product-form"
            variant="primary"
            size="sm"
            icon={PackagePlus}
            loading={submitting}
            disabled={submitting}
          >
            {submitting ? "Adding…" : "Save Product"}
          </ConsistentButton>
        </>
      }
    >
      <form id="quick-add-product-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-[var(--surface)] border border-[var(--ink)] rounded-[var(--radius-control)] text-xs text-[var(--text-heading)] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <FormInput
          label="Product Name"
          type="text"
          required
          placeholder="e.g. Wireless Optical Mouse"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormInput
            label="SKU / Item Code"
            type="text"
            placeholder="SKU-1001"
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            inputClassName="font-mono"
          />
          <FormInput
            label="Barcode / EAN"
            type="text"
            placeholder="890123456789"
            value={form.barcode}
            onChange={(e) => setForm({ ...form, barcode: e.target.value })}
            inputClassName="font-mono"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SearchableCombobox
            label="Category"
            value={form.categoryId}
            placeholder="Choose Category..."
            searchPlaceholder="Search or type category..."
            emptyMessage="No categories found."
            clearable
            canCreate={canCreateCategory}
            createLabel="Add category"
            options={categories.map((c) => ({
              value: c.id || c._id,
              label: c.name,
              badge: `${c.defaultGstRate !== undefined && c.defaultGstRate !== null ? c.defaultGstRate : 18}% GST`,
              raw: c,
            }))}
            onChange={(newCatId, optRaw) => {
              const cat = optRaw || categories.find((c) => (c.id || c._id) === newCatId);
              const newRate =
                cat?.defaultGstRate !== undefined && cat?.defaultGstRate !== null
                  ? String(cat.defaultGstRate)
                  : "18";
              setForm((prev) => ({
                ...prev,
                categoryId: newCatId,
                gstRate: newRate,
              }));
            }}
            onCreateOption={async (categoryName) => {
              const res = await categoriesApi.create({
                name: categoryName,
                defaultGstRate: Number(form.gstRate || 18),
                isActive: true,
              });
              const createdCat = res?.category || res?.data?.category || res;
              const listRes = await categoriesApi.list().catch(() => null);
              if (listRes?.categories) setCategories(listRes.categories);
              const createdId = createdCat?.id || createdCat?._id;
              if (createdId) {
                return { value: createdId, label: createdCat.name || categoryName, raw: createdCat };
              }
              return null;
            }}
          />

          <SearchableSelect
            label="Unit of Measure"
            value={form.unit}
            onChange={(val) => setForm({ ...form, unit: val })}
            placeholder="Select Unit"
            searchPlaceholder="Search unit..."
            options={[
              { value: "PIECE", label: "Piece / Nos" },
              { value: "BOX", label: "Box" },
              { value: "PACKET", label: "Packet" },
              { value: "KG", label: "Kilogram (kg)" },
              { value: "LITER", label: "Liter (L)" },
              { value: "METER", label: "Meter (m)" },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FormInput
            label="Selling Price (₹)"
            type="number"
            step="0.01"
            required
            placeholder="499"
            value={form.sellingPrice}
            onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
            inputClassName="font-semibold"
          />
          <FormInput
            label="Cost Price (₹)"
            type="number"
            step="0.01"
            placeholder="320"
            value={form.purchasePrice}
            onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
          />
          <SearchableSelect
            label="GST Rate (%)"
            value={String(form.gstRate)}
            onChange={(val) => setForm({ ...form, gstRate: val })}
            placeholder="GST %"
            searchPlaceholder="Search rate..."
            options={[
              { value: "0", label: "0% (Nil)" },
              { value: "5", label: "5%" },
              { value: "12", label: "12%" },
              { value: "18", label: "18%" },
              { value: "28", label: "28%" },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormInput
            label="Initial Stock Qty"
            type="number"
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })}
          />
          <FormInput
            label="Min Stock Alert Level"
            type="number"
            value={form.minStockAlert}
            onChange={(e) => setForm({ ...form, minStockAlert: e.target.value })}
          />
        </div>
      </form>
    </ResponsiveModal>
  );
}
