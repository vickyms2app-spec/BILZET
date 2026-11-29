import { useState, useEffect } from "react";
import {
  Truck,
  Plus,
  Search,
  Phone,
  Mail,
  IndianRupee,
  Building2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  X,
  FileText,
  MapPin,
} from "lucide-react";
import { suppliersApi } from "../api";
import Modal from "../components/common/Modal";
import SearchBar from "../components/common/SearchBar";
import Button from "../components/common/Button";

// Predefined palette of soft, professional colors for deterministic avatar assignment
const SUPPLIER_AVATAR_PALETTES = [
  { bg: "var(--surface-soft)", text: "#1F2340", border: "var(--indigo-600)" }, // Mint
  { bg: "#F8F9FE", text: "#1F2340", border: "#F8F9FE" }, // Purple
  { bg: "#F4F5FB", text: "#1F2340", border: "#F8F9FE" }, // Teal
  { bg: "#F4F5FB", text: "#1F2340", border: "#F8F9FE" }, // Green
  { bg: "#F4F5FB", text: "#1F2340", border: "#F8F9FE" }, // Orange
  { bg: "#F8F9FE", text: "#1F2340", border: "#F8F9FE" }, // Pink
  { bg: "#F8F9FE", text: "#1F2340", border: "#F8F9FE" }, // Indigo
  { bg: "#F8F9FE", text: "#1F2340", border: "#E6E8F4" }, // Rose
];

const getSupplierAvatarPalette = (idOrName) => {
  const str = String(idOrName || "supplier");
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % SUPPLIER_AVATAR_PALETTES.length;
  return SUPPLIER_AVATAR_PALETTES[index];
};

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [openModal, setOpenModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState(null);

  const [form, setForm] = useState({
    name: "",
    companyName: "",
    phone: "",
    email: "",
    gstin: "",
    address: "",
    openingBalance: 0,
  });

  const notify = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadSuppliers = async () => {
    setLoading(true);
    try {
      const res = await suppliersApi.list({ limit: 100 });
      const list = res?.suppliers || res?.data?.suppliers || [];
      setSuppliers(list);
    } catch (err) {
      console.error("Failed to load suppliers:", err);
      setSuppliers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      notify("error", "Supplier name is required.");
      return;
    }
    if (!form.phone.trim() || form.phone.trim().length < 5) {
      notify("error", "Valid phone number is required (min 5 digits).");
      return;
    }

    setSubmitting(true);
    try {
      await suppliersApi.create({
        name: form.name.trim(),
        companyName: form.companyName.trim() || undefined,
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        gstin: form.gstin.trim() || undefined,
        address: form.address.trim() || undefined,
        openingBalance: Number(form.openingBalance) || 0,
      });

      notify("success", `Supplier "${form.name.trim()}" added successfully!`);
      setOpenModal(false);
      setForm({
        name: "",
        companyName: "",
        phone: "",
        email: "",
        gstin: "",
        address: "",
        openingBalance: 0,
      });
      loadSuppliers();
    } catch (err) {
      notify(
        "error",
        err?.response?.data?.message || err?.message || "Failed to create supplier"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSuppliers = suppliers.filter((s) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      s.name?.toLowerCase().includes(term) ||
      s.companyName?.toLowerCase().includes(term) ||
      s.phone?.includes(term) ||
      s.email?.toLowerCase().includes(term) ||
      s.gstin?.toLowerCase().includes(term) ||
      s.address?.toLowerCase().includes(term)
    );
  });

  const totalBalance = suppliers.reduce(
    (acc, s) => acc + Number(s.balance ?? s.currentBalance ?? 0),
    0
  );

  return (
    <div className="space-y-5 pb-12 fade-up">
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          TOP HEADER
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--surface)] p-6 rounded-[var(--radius-panel)] border border-[var(--border)]">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--text-heading)] border border-[var(--indigo-600)]/20 flex items-center justify-center shrink-0">
            <Truck size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-heading)] tracking-tight font-heading">
                Suppliers &amp; Vendors
              </h1>
              <span className="text-[10px] font-bold text-[var(--text-heading)] uppercase tracking-wider">
                Procurement
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] font-medium mt-1">
              Manage vendors, purchase records, and outstanding payable balances
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={() => setOpenModal(true)}
        >
          Add Supplier
        </Button>
      </div>

      {/* Notifications */}
      {notification && (
        <div
          className={`p-3.5 rounded-full text-xs font-semibold flex items-center gap-2.5 ${
            notification.type === "success"
              ? "bg-[var(--surface-soft)] border border-[var(--indigo-600)]/30 text-[var(--indigo-700)]"
              : "bg-[var(--surface)] border border-[#1F2340]/30 text-[var(--text-heading)]"
          }`}
        >
          {notification.type === "success" ? (
            <CheckCircle2 size={16} className="text-[var(--indigo-700)] shrink-0" />
          ) : (
            <AlertTriangle size={16} className="text-[var(--text-heading)] shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          KPI SUMMARY CARDS
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        <div className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-5 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--bg-page)] text-[var(--text-heading)] flex items-center justify-center shrink-0">
            <Truck size={18} />
          </div>
          <div>
            <p className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">Total Suppliers</p>
            <p className="text-2xl font-semibold text-[var(--text-heading)] tabular-nums">{suppliers.length}</p>
          </div>
        </div>

        <div className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-5 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--bg-page)] text-[var(--text-heading)] flex items-center justify-center shrink-0">
            <IndianRupee size={18} />
          </div>
          <div>
            <p className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">Payable Balance</p>
            <p className="text-2xl font-semibold text-[var(--text-heading)] tabular-nums">
              ₹{totalBalance.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] p-5 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--surface-soft)] text-[var(--text-heading)] border border-[var(--indigo-600)]/20 flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <p className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">Active Vendors</p>
            <p className="text-2xl font-semibold text-[var(--text-heading)] tabular-nums">
              {suppliers.filter((s) => s.isActive !== false).length}
            </p>
          </div>
        </div>
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          TABLE CARD & SEARCH
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="bg-[var(--surface)] rounded-[var(--radius-panel)] border border-[var(--border)] overflow-hidden">
        <div className="p-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--bg-page)]">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch("")}
            placeholder="Search by vendor name, phone, GSTIN..."
            className="max-w-md"
          />

          <button
            type="button"
            onClick={loadSuppliers}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-white text-[var(--text-heading)] hover:bg-[var(--bg-page)] text-xs font-semibold transition cursor-pointer self-start sm:self-auto"
            title="Refresh Suppliers"
          >
            <RefreshCw size={14} className={loading ? "animate-spin text-[var(--text-heading)]" : "text-[var(--text-secondary)]"} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[var(--bg-page)] border-b border-[var(--border)] text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                <th className="py-3 px-4">Supplier & Company</th>
                <th className="py-3 px-4">Contact Phone</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">GSTIN</th>
                <th className="py-3 px-4">Location / Address</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] bg-white">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[var(--text-secondary)]">
                    <RefreshCw size={18} className="animate-spin text-[var(--text-heading)] mx-auto mb-2" />
                    <span>Loading suppliers catalog…</span>
                  </td>
                </tr>
              ) : filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[var(--text-secondary)]">
                    <Truck size={28} className="text-[#E6E8F4] mx-auto mb-2" />
                    <p className="font-semibold text-[var(--text-heading)]">No suppliers found</p>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      Click &quot;Add Supplier&quot; to catalog your first distributor or vendor.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredSuppliers.map((s, idx) => {
                  const initial = s.name ? s.name.trim().charAt(0).toUpperCase() : "S";
                  const palette = getSupplierAvatarPalette(s.id || s._id || s.name || `supplier-${idx}`);
                  return (
                    <tr key={s.id || s._id} className="hover:bg-[var(--bg-page)]/60 transition">
                      <td className="py-3 px-4 font-semibold text-[var(--text-heading)]">
                        <div className="flex items-center gap-2.5">
                          <div
                            style={{
                              backgroundColor: palette.bg,
                              color: palette.text,
                              borderColor: palette.border,
                            }}
                            className="w-7 h-7 rounded-full border font-semibold text-xs flex items-center justify-center shrink-0 select-none"
                          >
                            {initial}
                          </div>
                        <div>
                          <p className="font-semibold text-[var(--text-heading)] leading-tight">{s.name}</p>
                          {s.companyName ? (
                            <p className="text-[11px] text-[var(--text-secondary)] font-medium flex items-center gap-1 mt-0.5">
                              <Building2 size={11} className="shrink-0 text-[var(--text-secondary)]" />
                              <span>{s.companyName}</span>
                            </p>
                          ) : (
                            <span className="text-[10px] text-[var(--text-secondary)]">Individual Supplier</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[var(--text-secondary)]">
                      {s.phone || "—"}
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">
                      {s.email || "—"}
                    </td>
                    <td className="py-3 px-4 font-mono text-[var(--text-secondary)]">
                      {s.gstin || "—"}
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)] max-w-xs truncate">
                      {s.address || "—"}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-[var(--text-heading)]">
                      ₹{Number(s.balance ?? s.currentBalance ?? 0).toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center text-[10px] font-bold text-[var(--text-heading)]">
                        Active
                      </span>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          ADD SUPPLIER MODAL
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <Modal
        isOpen={openModal}
        onClose={() => setOpenModal(false)}
        title="Add New Supplier"
        subtitle="Record vendor details, company name, GSTIN, and opening balances"
        icon={Truck}
        iconColor="text-[var(--text-heading)] bg-[var(--indigo-600)] border-[var(--indigo-600)]"
        maxWidth="max-w-lg"
        footer={
          <>
            <Button
              variant="neutral"
              size="sm"
              icon={X}
              onClick={() => setOpenModal(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="supplier-form"
              variant="primary"
              size="sm"
              icon={CheckCircle2}
              loading={submitting}
            >
              Save Supplier
            </Button>
          </>
        }
      >
        <form
          id="supplier-form"
          onSubmit={handleCreateSupplier}
          className="space-y-3.5 text-xs pt-1"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--text-heading)] mb-1">
                Supplier Name (Contact Person) <span className="text-[var(--text-heading)]">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Raj Kumar"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--border)] bg-white rounded-[var(--radius-control)] outline-none focus:border-[var(--indigo-600)] focus:ring-2 focus:ring-[var(--indigo-600)]/15 font-medium text-[var(--text-heading)]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[var(--text-heading)] mb-1">
                Company Name (Business Entity)
              </label>
              <input
                type="text"
                placeholder="e.g. ABC Furniture Pvt Ltd"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--border)] bg-white rounded-[var(--radius-control)] outline-none focus:border-[var(--indigo-600)] focus:ring-2 focus:ring-[var(--indigo-600)]/15 font-medium text-[var(--text-heading)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--text-heading)] mb-1">
                Phone Number <span className="text-[var(--text-heading)]">*</span>
              </label>
              <input
                type="tel"
                required
                placeholder="10-digit mobile"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--border)] bg-white rounded-[var(--radius-control)] outline-none focus:border-[var(--indigo-600)] focus:ring-2 focus:ring-[var(--indigo-600)]/15 font-mono text-[var(--text-heading)]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[var(--text-heading)] mb-1">
                Email Address
              </label>
              <input
                type="email"
                placeholder="orders@vendor.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--border)] bg-white rounded-[var(--radius-control)] outline-none focus:border-[var(--indigo-600)] focus:ring-2 focus:ring-[var(--indigo-600)]/15 font-medium text-[var(--text-heading)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--text-heading)] mb-1">
                GSTIN (15-digit)
              </label>
              <input
                type="text"
                placeholder="33AAAAA0000A1Z5"
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 border border-[var(--border)] bg-white rounded-[var(--radius-control)] outline-none focus:border-[var(--indigo-600)] focus:ring-2 focus:ring-[var(--indigo-600)]/15 font-mono uppercase text-[var(--text-heading)]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[var(--text-heading)] mb-1">
                Opening Balance (₹)
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={form.openingBalance}
                onChange={(e) => setForm({ ...form, openingBalance: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--border)] bg-white rounded-[var(--radius-control)] outline-none focus:border-[var(--indigo-600)] focus:ring-2 focus:ring-[var(--indigo-600)]/15 font-mono text-[var(--text-heading)]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[var(--text-heading)] mb-1">
              Business Address
            </label>
            <textarea
              rows={2}
              placeholder="Shop / Unit address, City, State"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 border border-[var(--border)] bg-white rounded-[var(--radius-control)] outline-none focus:border-[var(--indigo-600)] focus:ring-2 focus:ring-[var(--indigo-600)]/15 font-medium text-[var(--text-heading)]"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
