import { useState, useEffect } from "react";
import {
  ArrowRightLeft,
  Plus,
  CheckCircle2,
  AlertTriangle,
  History,
  Building2,
  Boxes,
  RefreshCw,
  X,
  Clock,
  ArrowRight,
} from "lucide-react";
import { warehousesApi, productsApi } from "../api";
import { apiError } from "../api/http";
import SearchBar from "../components/common/SearchBar";
import Button, { CompactIconButton } from "../components/common/Button";

export default function StockTransfers() {
  const [transfers, setTransfers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Active Store Display
  const [activeStoreName, setActiveStoreName] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("bilzet_active_store") || "null");
      return stored?.name || stored?.shopName || "Default Store";
    } catch (_) {
      return "Default Store";
    }
  });

  // Transfer Modal
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [form, setForm] = useState({
    sourceWarehouseId: "",
    destinationWarehouseId: "",
    productId: "",
    quantity: 1,
    notes: "",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [whRes, trRes, prodRes] = await Promise.all([
        warehousesApi.list(),
        warehousesApi.transfers(),
        productsApi.list({ limit: 100 }),
      ]);
      setWarehouses(whRes?.warehouses || []);
      setTransfers(trRes?.transfers || []);
      const pList = prodRes?.data?.products || prodRes?.products || [];
      setProducts(pList);
    } catch (err) {
      console.error("Failed to load transfer data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const handleSync = () => {
      loadData();
      try {
        const stored = JSON.parse(localStorage.getItem("bilzet_active_store") || "null");
        if (stored?.name || stored?.shopName) {
          setActiveStoreName(stored.name || stored.shopName);
        }
      } catch (_) {}
    };

    window.addEventListener("bilzet:store-changed", handleSync);
    window.addEventListener("bilzet:inventory-changed", handleSync);
    window.addEventListener("bilzet:products-changed", handleSync);
    return () => {
      window.removeEventListener("bilzet:store-changed", handleSync);
      window.removeEventListener("bilzet:inventory-changed", handleSync);
      window.removeEventListener("bilzet:products-changed", handleSync);
    };
  }, []);

  const handleCreateTransfer = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!form.sourceWarehouseId) {
      setErrorMsg("Please select a Source Godown.");
      return;
    }
    if (!form.destinationWarehouseId) {
      setErrorMsg("Please select a Destination Godown.");
      return;
    }
    if (form.sourceWarehouseId === form.destinationWarehouseId) {
      setErrorMsg("Source and Destination Godowns must be different.");
      return;
    }
    if (!form.productId) {
      setErrorMsg("Please select a product to transfer.");
      return;
    }
    if (Number(form.quantity) <= 0) {
      setErrorMsg("Transfer quantity must be greater than zero.");
      return;
    }

    setSubmitting(true);
    try {
      await warehousesApi.transfer({
        ...form,
        fromWarehouseId: form.sourceWarehouseId,
        toWarehouseId: form.destinationWarehouseId,
      });
      setSuccessMsg("Stock transferred atomically across godowns!");
      setShowModal(false);
      setForm({
        sourceWarehouseId: "",
        destinationWarehouseId: "",
        productId: "",
        quantity: 1,
        notes: "",
      });
      window.dispatchEvent(new CustomEvent("bilzet:inventory-changed"));
      loadData();
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setErrorMsg(apiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTransfers = transfers.filter((t) => {
    const q = search.toLowerCase();
    const prodName = t.product?.name?.toLowerCase() || "";
    const fromName = t.fromWarehouse?.name?.toLowerCase() || "";
    const toName = t.toWarehouse?.name?.toLowerCase() || "";
    const notes = t.notes?.toLowerCase() || "";

    const matchesSearch =
      !search ||
      prodName.includes(q) ||
      fromName.includes(q) ||
      toName.includes(q) ||
      notes.includes(q);

    return matchesSearch;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto fade-up text-[var(--text-heading)]">
      {/* â”€â”€ Page Header â”€â”€ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--surface)] p-5 rounded-[var(--radius-panel)] border border-[var(--border)]">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[var(--radius-panel)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0">
            <ArrowRightLeft size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-heading)] tracking-tight">
                Stock Transfers
              </h1>
              <span className="text-[11px] font-semibold text-[var(--text-heading)] uppercase tracking-wider flex items-center gap-1">
                <Building2 size={11} />
                <span>{activeStoreName}</span>
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Transfer stock between your godowns and track transfer history.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setErrorMsg("");
            setShowModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-control)] text-xs font-semibold bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] text-[var(--brand-green-text)] transition cursor-pointer self-start sm:self-auto"
        >
          <Plus size={14} className="text-[var(--text-heading)]" />
          <span>New Stock Transfer</span>
        </button>
      </div>

      {/* â”€â”€ Notifications â”€â”€ */}
      {successMsg && (
        <div className="p-3.5 rounded-[var(--radius-panel)] bg-[var(--slate-50)] border border-[var(--ink)]/30 text-[var(--brand-green-hover)] text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 size={16} className="text-[var(--brand-green-hover)] shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[#111111]/30 text-[var(--text-heading)] text-xs font-semibold flex items-center gap-2">
          <AlertTriangle size={16} className="text-[var(--text-heading)] shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* â”€â”€ Search Bar & Filter â”€â”€ */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[var(--surface)] p-4 rounded-[var(--radius-panel)] border border-[var(--border)]">
        <div className="w-full sm:w-80">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search transfers, products or godowns..."
          />
        </div>

        <div className="flex items-center gap-3 self-end sm:self-center">
          <span className="text-xs text-[var(--text-secondary)] font-medium">
            Total Transfers: <strong className="text-[var(--text-heading)] font-bold">{filteredTransfers.length}</strong>
          </span>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            title="Refresh transfer history"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] hover:bg-[var(--canvas)] text-xs font-semibold transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? "animate-spin text-[var(--text-heading)]" : "text-[var(--text-secondary)]"} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* â”€â”€ Transfer Records View â”€â”€ */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--text-secondary)]">
          <RefreshCw size={24} className="animate-spin text-[var(--text-heading)]" />
          <p className="text-xs font-medium">Loading stock transfer records…</p>
        </div>
      ) : filteredTransfers.length === 0 ? (
        <div className="p-12 text-center bg-[var(--surface)] rounded-[var(--radius-panel)] border border-dashed border-[var(--border)]">
          <div className="w-12 h-12 rounded-[var(--radius-panel)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center mx-auto mb-3">
            <ArrowRightLeft size={20} />
          </div>
          <h3 className="text-sm font-bold text-[var(--text-heading)]">No stock transfers recorded yet</h3>
          <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-sm mx-auto">
            Easily move inventory items between different godown locations with atomic balance validation.
          </p>
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-control)] text-xs font-semibold bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] text-[var(--brand-green-text)] transition cursor-pointer"
            >
              <Plus size={14} className="text-[var(--text-heading)]" />
              <span>Create First Transfer</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--canvas)] text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Source Godown</th>
                  <th className="py-3 px-4">Destination Godown</th>
                  <th className="py-3 px-4 text-right">Quantity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-xs bg-white">
                {filteredTransfers.map((t) => (
                  <tr key={t.id || t._id} className="hover:bg-[var(--canvas)]/60 transition">
                    <td className="py-3 px-4 font-mono text-[var(--text-secondary)] text-[11px]">
                      {new Date(t.createdAt || Date.now()).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[var(--text-heading)]">
                      {t.product?.name || "Product"}
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[11px] text-[var(--text-heading)]">
                        <Building2 size={11} className="text-[var(--text-secondary)]" />
                        <span>{t.fromWarehouse?.name || "Godown"}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1.5 text-[var(--text-heading)] font-semibold text-[11px]">
                        <Building2 size={11} className="text-[var(--brand-green-hover)]" />
                        <span>{t.toWarehouse?.name || "Godown"}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-[var(--text-heading)]">
                      {t.quantity} {t.product?.unit || "pcs"}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-heading)]">
                        <CheckCircle2 size={12} className="text-[var(--brand-green-hover)]" />
                        <span>Completed</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)] text-[11px] max-w-xs truncate">
                      {t.notes || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* â”€â”€ New Stock Transfer Modal â”€â”€ */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 bg-[var(--ink)]/60 backdrop-blur-xs flex items-center justify-center">
          <div className="bg-[var(--surface)] w-full max-w-md rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden fade-up p-6">
            <div className="flex items-center justify-between pb-3.5 border-b border-[var(--border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center">
                  <ArrowRightLeft size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-heading)]">New Stock Transfer</h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">Atomically move stock between godowns</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-[var(--text-secondary)] hover:bg-[var(--slate-600)] p-1.5 rounded-[var(--radius-control)] hover:bg-[var(--canvas)] transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateTransfer} className="pt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-heading)] mb-1">Source Godown *</label>
                  <select
                    required
                    value={form.sourceWarehouseId}
                    onChange={(e) => setForm({ ...form, sourceWarehouseId: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--border)] bg-white rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/15 text-[var(--text-heading)] font-medium"
                  >
                    <option value="">Select Origin...</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} {w.code ? `(${w.code})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-heading)] mb-1">Destination Godown *</label>
                  <select
                    required
                    value={form.destinationWarehouseId}
                    onChange={(e) => setForm({ ...form, destinationWarehouseId: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--border)] bg-white rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/15 text-[var(--text-heading)] font-medium"
                  >
                    <option value="">Select Destination...</option>
                    {warehouses
                      .filter((w) => w.id !== form.sourceWarehouseId)
                      .map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} {w.code ? `(${w.code})` : ""}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-heading)] mb-1">Product Item *</label>
                <select
                  required
                  value={form.productId}
                  onChange={(e) => setForm({ ...form, productId: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--border)] bg-white rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/15 text-[var(--text-heading)] font-medium"
                >
                  <option value="">Select Product...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stock: {p.stock ?? p.currentStock ?? 0} {p.unit || "pcs"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-heading)] mb-1">Quantity to Transfer *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                  className="w-full px-3 py-2 border border-[var(--border)] bg-white rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/15 text-[var(--text-heading)] font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-heading)] mb-1">Transfer Reference / Notes</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="e.g. Inter-branch replenishment, shelf restock"
                  className="w-full px-3 py-2 border border-[var(--border)] bg-white rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/15 text-[var(--text-heading)]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] hover:bg-[var(--canvas)] text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  <ArrowRightLeft size={13} className="text-[var(--text-heading)]" />
                  <span>{submitting ? "Transferring..." : "Confirm & Transfer"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
