import { useState, useEffect } from "react";
import {
  ShoppingBag,
  Plus,
  CheckCircle2,
  Clock,
  Truck,
  Package,
  AlertTriangle,
  ArrowRight,
  Eye,
  RefreshCw,
  X,
  Phone,
  MapPin,
  FileText,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { onlineOrdersApi, productsApi } from "../api";
import SearchBar from "../components/common/SearchBar";

export default function OnlineOrders() {
  const nav = useNavigate();
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  // Modals
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Forms
  const [orderForm, setOrderForm] = useState({
    customerName: "",
    customerPhone: "",
    deliveryAddress: "",
    paymentMethod: "ONLINE_UPI",
    items: [{ productId: "", quantity: 1, unitPrice: 0 }],
  });

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const notify = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: "", text: "" }), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordRes, prodRes] = await Promise.all([
        onlineOrdersApi.list(),
        productsApi.list({ limit: 100 }),
      ]);
      setOrders(ordRes?.orders || []);
      setProducts(prodRes?.data?.products || prodRes?.products || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      await onlineOrdersApi.updateStatus(orderId, newStatus);
      notify("success", `Order updated to ${newStatus}`);
      if (selectedOrder) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      loadData();
    } catch (err) {
      notify("error", "Failed to update order status");
    }
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const total = orderForm.items.reduce(
        (sum, item) => sum + (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0),
        0
      );
      await onlineOrdersApi.create({
        ...orderForm,
        totalAmount: total,
      });
      notify("success", "Online Order created successfully!");
      setShowCreateModal(false);
      setOrderForm({
        customerName: "",
        customerPhone: "",
        deliveryAddress: "",
        paymentMethod: "ONLINE_UPI",
        items: [{ productId: "", quantity: 1, unitPrice: 0 }],
      });
      loadData();
    } catch (err) {
      notify("error", err.response?.data?.error || err.message || "Failed to create order");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = statusFilter === "ALL" || o.status === statusFilter;
    const matchesSearch =
      o.customerName?.toLowerCase().includes(search.toLowerCase()) ||
      o.customerPhone?.includes(search) ||
      (o.orderNumber && o.orderNumber.toLowerCase().includes(search.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto fade-up">
      {/* â”€â”€ Page Header â”€â”€ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--surface)] p-5 sm:p-6 rounded-[var(--radius-panel)] border border-[var(--border)]">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[var(--radius-panel)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center shrink-0">
            <ShoppingBag size={22} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-heading)]">
              Online Store &amp; E-Commerce Orders
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5 font-normal">
              Live customer orders pipeline, fulfillment stages and instant invoice conversion.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="h-10 px-4 rounded-[var(--radius-control)] bg-[var(--ink)] hover:bg-[var(--ink)] text-white text-xs font-semibold shrink-0 inline-flex items-center justify-center gap-1.5 transition cursor-pointer self-start sm:self-center"
        >
          <Plus size={15} className="text-[var(--text-heading)]" />
          <span>New Online Order</span>
        </button>
      </div>

      {/* Notifications */}
      {message.text && (
        <div
          className={`p-3.5 rounded-[var(--radius-control)] text-xs font-medium flex items-center gap-2 ${
            message.type === "success"
              ? "bg-[var(--slate-50)] border border-[var(--ink)]/30 text-[var(--brand-green-hover)]"
              : "bg-[var(--surface)] border border-[var(--ink)] text-[var(--text-heading)]"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 size={16} className="text-[var(--brand-green-hover)] shrink-0" />
          ) : (
            <AlertTriangle size={16} className="text-[var(--text-heading)] shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* â”€â”€ Filter Pills & Search â”€â”€ */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[var(--surface)] p-4 rounded-[var(--radius-panel)] border border-[var(--border)]">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto p-1 bg-[var(--canvas)] rounded-[var(--radius-control)] border border-[var(--border)]">
          {[
            { id: "ALL", label: "All Orders" },
            { id: "PENDING", label: "Pending" },
            { id: "CONFIRMED", label: "Confirmed" },
            { id: "PACKED", label: "Packed" },
            { id: "SHIPPED", label: "Shipped" },
            { id: "DELIVERED", label: "Delivered" },
            { id: "CANCELLED", label: "Cancelled" },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                statusFilter === st.id
                  ? "bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-bold"
                  : "text-[var(--text-secondary)] hover:bg-[var(--slate-600)]"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-72">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search order #, customer, phone..."
          />
        </div>
      </div>

      {/* â”€â”€ Orders Table â”€â”€ */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3">
          <RefreshCw size={24} className="animate-spin text-[var(--text-heading)]" />
          <p className="text-xs text-[var(--text-secondary)]">Loading incoming store orders…</p>
        </div>
      ) : (
        <div className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--canvas)] border-b border-[var(--border)] text-[11px] font-bold text-[var(--text-heading)] uppercase tracking-wider">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Customer Details</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4 text-right">Order Value</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] bg-white">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[var(--text-secondary)]">
                      No online orders matching this filter.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[var(--surface)]/60 transition">
                      <td className="py-3 px-4 font-mono font-bold text-[var(--text-heading)]">
                        {ord.orderNumber || `ORD-${ord.id.slice(0, 6)}`}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[var(--text-heading)]">{ord.customerName}</p>
                        <p className="text-[10px] text-[var(--text-secondary)] font-mono">{ord.customerPhone}</p>
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)]">
                        {ord.items?.length || 1} items
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[var(--text-heading)]">
                        ₹{Number(ord.totalAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-bold text-[var(--text-heading)]">
                          {ord.paymentMethod || "PAID ONLINE"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center text-[10px] font-bold ${ ord.status === "DELIVERED" ? "text-[var(--text-heading)]" : ord.status === "SHIPPED" ? "text-[var(--text-heading)]" : ord.status === "PACKED" ? "text-[var(--text-heading)]" : ord.status === "CONFIRMED" ? "text-[var(--text-heading)]" : ord.status === "CANCELLED" ? "text-[var(--text-heading)]" : "text-[var(--text-heading)]" }`}
                        >
                          {ord.status || "PENDING"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => setSelectedOrder(ord)}
                          className="p-1.5 text-[var(--text-secondary)] hover:bg-[var(--slate-600)] hover:bg-[var(--canvas)] rounded-lg transition cursor-pointer"
                          title="View Order Details"
                        >
                          <Eye size={15} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* â”€â”€ Order Details Modal â”€â”€ */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex items-start sm:items-center justify-center bg-[var(--ink)]/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md my-auto bg-[var(--surface)] rounded-[var(--radius-panel)] p-6 shadow-2xl border border-[var(--border)] animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div>
                <h3 className="font-bold text-[var(--text-heading)] text-sm">
                  Order #{selectedOrder.orderNumber || selectedOrder.id.slice(0, 6)}
                </h3>
                <span className="text-[10px] text-[var(--text-secondary)]">
                  {new Date(selectedOrder.createdAt).toLocaleString()}
                </span>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-[var(--text-secondary)] hover:bg-[var(--slate-600)] p-1 rounded-lg hover:bg-[var(--canvas)] transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 pt-4 text-xs">
              {/* Customer summary */}
              <div className="p-3 bg-white rounded-[var(--radius-control)] border border-[var(--border)] space-y-1.5">
                <p className="font-bold text-[var(--text-heading)]">{selectedOrder.customerName}</p>
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <Phone size={13} className="text-[var(--text-secondary)]" />
                  <span>{selectedOrder.customerPhone}</span>
                </div>
                {selectedOrder.deliveryAddress && (
                  <div className="flex items-start gap-2 text-[var(--text-secondary)] pt-1">
                    <MapPin size={13} className="text-[var(--text-secondary)] shrink-0 mt-0.5" />
                    <span>{selectedOrder.deliveryAddress}</span>
                  </div>
                )}
              </div>

              {/* Status Update Dropdown */}
              <div>
                <label className="block font-semibold text-[var(--text-heading)] mb-1">
                  Change Fulfillment Status
                </label>
                <select
                  value={selectedOrder.status}
                  onChange={(e) => handleStatusUpdate(selectedOrder.id, e.target.value)}
                  className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] font-semibold outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/15"
                >
                  <option value="PENDING">Pending Acceptance</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="PACKED">Packed &amp; Ready</option>
                  <option value="SHIPPED">Dispatched / Out for Delivery</option>
                  <option value="DELIVERED">Delivered to Customer</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              {/* Items List */}
              <div className="space-y-1.5">
                <span className="font-bold text-[var(--text-heading)] block">Ordered Items</span>
                <div className="p-3 bg-white rounded-[var(--radius-control)] border border-[var(--border)] space-y-2">
                  {(selectedOrder.items || []).map((it, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs">
                      <span className="text-[var(--text-heading)]">
                        {it.product?.name || it.name || "Item"} Ã— {it.quantity}
                      </span>
                      <span className="font-semibold text-[var(--text-heading)]">
                        ₹{Number(it.unitPrice * it.quantity || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                  <div className="border-t border-[var(--border)] pt-2 flex justify-between font-bold text-[var(--text-heading)]">
                    <span>Order Total:</span>
                    <span className="text-[var(--text-heading)]">
                      ₹{Number(selectedOrder.totalAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Action: Convert to Sales Invoice */}
              <button
                onClick={() => {
                  setSelectedOrder(null);
                  nav("/billing");
                }}
                className="w-full py-2.5 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] text-[var(--brand-green-text)] font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <FileText size={14} className="text-[var(--text-heading)]" />
                <span>Convert to Tax Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* â”€â”€ Create Order Modal â”€â”€ */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex items-start sm:items-center justify-center bg-[var(--ink)]/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md my-auto bg-[var(--surface)] rounded-[var(--radius-panel)] p-6 shadow-2xl border border-[var(--border)] animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <h3 className="font-bold text-[var(--text-heading)] text-sm">Add New Online / Delivery Order</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-[var(--text-secondary)] hover:bg-[var(--slate-600)] p-1 rounded-lg hover:bg-[var(--canvas)] transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-4 pt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-heading)] mb-1">Customer Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Customer Name"
                    value={orderForm.customerName}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, customerName: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/15"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-heading)] mb-1">Customer Phone *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={orderForm.customerPhone}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, customerPhone: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/15"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-heading)] mb-1">Delivery Address *</label>
                <textarea
                  rows="2"
                  required
                  placeholder="Door No, Street, Apartment, Area"
                  value={orderForm.deliveryAddress}
                  onChange={(e) =>
                    setOrderForm({ ...orderForm, deliveryAddress: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/15"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-heading)] mb-1">Product Item *</label>
                <select
                  required
                  value={orderForm.items[0].productId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const p = products.find((x) => x.id === id);
                    setOrderForm({
                      ...orderForm,
                      items: [
                        {
                          productId: id,
                          quantity: orderForm.items[0].quantity,
                          unitPrice: p?.price || 0,
                        },
                      ],
                    });
                  }}
                  className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] font-semibold outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/15"
                >
                  <option value="">Choose item</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} - ₹{p.price}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-heading)] mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={orderForm.items[0].quantity}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        items: [{ ...orderForm.items[0], quantity: Number(e.target.value) }],
                      })
                    }
                    className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/15"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-heading)] mb-1">Payment Method</label>
                  <select
                    value={orderForm.paymentMethod}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, paymentMethod: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] font-semibold outline-none focus:border-[var(--ink)] focus:ring-2 focus:border-[var(--slate-600)]/15"
                  >
                    <option value="ONLINE_UPI">UPI / NetBanking</option>
                    <option value="COD">Cash on Delivery (COD)</option>
                    <option value="CARD">Credit/Debit Card</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-[var(--radius-control)] border border-[var(--border)] font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas)] hover:bg-[var(--slate-600)] transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green)] border border-[var(--light-green-border)] text-[var(--brand-green-text)] font-semibold flex items-center gap-2 transition cursor-pointer"
                >
                  {submitting && <RefreshCw size={13} className="animate-spin text-[var(--text-heading)]" />}
                  <span>Create Order</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
