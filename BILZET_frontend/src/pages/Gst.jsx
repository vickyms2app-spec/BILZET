import { useState, useEffect, useMemo } from "react";
import {
  Download,
  CheckCircle,
  AlertCircle,
  FileText,
  Percent,
  ShieldCheck,
  TrendingUp,
  Table as TableIcon,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { reportsApi, settingsApi } from "../api";
import { downloadGstr1Json, generateGstr1Pdf } from "../utils/gstr1Helper";

export default function Gst() {
  const [loading, setLoading] = useState(true);
  const [gstData, setGstData] = useState({
    totalTaxable: 0,
    totalCgst: 0,
    totalSgst: 0,
    totalGst: 0,
    invoices: [],
  });
  const [shopSettings, setShopSettings] = useState(null);
  const [showTable, setShowTable] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("ALL"); // ALL, B2B, B2C
  const [exportingJson, setExportingJson] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportFeedback, setExportFeedback] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [res, settings] = await Promise.all([
        reportsApi.gst().catch(() => null),
        settingsApi.get().catch(() => null),
      ]);
      if (res) {
        setGstData(res);
      }
      if (settings) {
        setShopSettings(settings);
      }
    } catch (e) {
      console.error("Failed to load GST data:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Calculate readiness score
  const readiness = useMemo(() => {
    let score = 0;
    if (shopSettings?.gstin && shopSettings.gstin.length >= 15) score += 40;
    if (shopSettings?.state || shopSettings?.stateCode) score += 20;
    if (gstData?.invoices?.length > 0) score += 40;
    else score += 20; // default readiness if no invoices yet
    return Math.min(100, score);
  }, [shopSettings, gstData]);

  // Export GSTR-1 as JSON
  const handleDownloadGstr1Json = () => {
    try {
      setExportingJson(true);
      setExportFeedback(null);
      const res = downloadGstr1Json({
        invoices: gstData.invoices,
        shopSettings,
      });
      setExportFeedback({
        type: "success",
        text: `GSTR-1 JSON export generated successfully (${res.metrics.totalInvoices} invoices, taxable: ₹${res.metrics.totalTaxable.toLocaleString("en-IN")}). Saved as ${res.filename}.`,
      });
    } catch (err) {
      setExportFeedback({
        type: "error",
        text: err?.message || "Failed to generate GSTR-1 JSON export",
      });
    } finally {
      setExportingJson(false);
    }
  };

  // Export GSTR-1 as PDF
  const handleDownloadGstr1Pdf = () => {
    try {
      setExportingPdf(true);
      setExportFeedback(null);
      const res = generateGstr1Pdf({
        invoices: gstData.invoices,
        shopSettings,
      });
      setExportFeedback({
        type: "success",
        text: `Official Form GSTR-1 Summary PDF report generated successfully (${res.metrics.totalInvoices} invoices, grand total: ₹${res.metrics.grandTotal.toLocaleString("en-IN")}). Saved as ${res.filename}.`,
      });
    } catch (err) {
      setExportFeedback({
        type: "error",
        text: err?.message || "Failed to generate GSTR-1 PDF report",
      });
    } finally {
      setExportingPdf(false);
    }
  };

  // Export HSN Report CSV
  const handleExportHsnCsv = () => {
    const hsnMap = new Map();
    gstData.invoices.forEach((inv) => {
      (inv.items || []).forEach((item) => {
        const code = item.product?.hsnCode || item.hsnCode || "General";
        const desc = item.product?.name || item.name || "Item";
        const qty = Number(item.quantity || 1);
        const taxable = Number(item.subtotal || 0);
        const tax = Number(item.taxTotal || 0);

        if (!hsnMap.has(code)) {
          hsnMap.set(code, { code, desc, qty: 0, taxable: 0, tax: 0 });
        }
        const record = hsnMap.get(code);
        record.qty += qty;
        record.taxable += taxable;
        record.tax += tax;
      });
    });

    const headers = ["HSN/SAC Code,Description,UQC,Total Qty,Total Taxable Value,CGST Amount,SGST Amount,Total Tax\n"];
    const rows = Array.from(hsnMap.values()).map((h) =>
      `"${h.code}","${h.desc}","NOS",${h.qty},${h.taxable.toFixed(2)},${(h.tax / 2).toFixed(2)},${(h.tax / 2).toFixed(2)},${h.tax.toFixed(2)}`
    );

    const csvContent = "data:text/csv;charset=utf-8," + encodeURIComponent([headers, ...rows].join("\n"));
    const link = document.createElement("a");
    link.setAttribute("href", csvContent);
    link.setAttribute("download", `HSN_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  // Filter invoices for table
  const filteredInvoices = useMemo(() => {
    return (gstData.invoices || []).filter((inv) => {
      const matchSearch =
        !searchTerm ||
        inv.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.customer?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.customer?.gstin?.toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchSearch) return false;
      if (filterType === "B2B") return Boolean(inv.customer?.gstin);
      if (filterType === "B2C") return !inv.customer?.gstin;
      return true;
    });
  }, [gstData.invoices, searchTerm, filterType]);

  return (
    <div className="space-y-6 pb-12 fade-up">
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          TOP HEADER
      â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* â”€â”€ Page Header Card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--surface)] p-5 sm:p-6 rounded-[var(--radius-panel)] border border-[var(--border)]">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[var(--radius-panel)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 border border-[#111111] grid place-items-center shrink-0">
            <Percent size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="page-title text-[var(--text-heading)] font-heading font-bold">GST &amp; Tax Center</h1>
              <span className="badge badge-info uppercase tracking-wider">Taxation</span>
            </div>
            <p className="page-desc text-[var(--text-secondary)]">
              GSTR-1, GSTR-3B summaries, HSN breakdown, and automated GST portal exports
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 self-start sm:self-center">
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2.5 border border-[var(--border)] rounded-full bg-white hover:bg-[var(--canvas)] text-[var(--text-heading)] transition-colors cursor-pointer"
            title="Refresh Tax Data"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${ readiness >= 80 ? "text-[var(--text-heading)]" : "text-[var(--text-secondary)]" }`}
          >
            <ShieldCheck size={14} className={readiness >= 80 ? "text-[var(--brand-green-hover)]" : "text-[var(--text-secondary)]"} />
            <span>Data Readiness: {readiness}/100</span>
          </span>
        </div>
      </div>

      {/* Export Feedback Notification */}
      {exportFeedback && (
        <div
          className={`p-4 rounded-[var(--radius-control)] border flex items-center justify-between gap-3 text-xs animate-in fade-in ${
            exportFeedback.type === "success"
              ? "bg-[var(--slate-50)] bg-[var(--ink)]/30 text-[var(--brand-green-hover)]"
              : "bg-[var(--surface)] border-[#111111]/30 text-[var(--text-heading)]"
          }`}
        >
          <div className="flex items-center gap-2">
            {exportFeedback.type === "success" ? (
              <CheckCircle2 size={16} className="text-[var(--brand-green-hover)] shrink-0" />
            ) : (
              <XCircle size={16} className="text-[var(--text-heading)] shrink-0" />
            )}
            <p className="font-semibold">{exportFeedback.text}</p>
          </div>
          <button
            onClick={() => setExportFeedback(null)}
            className="text-[11px] font-bold text-[var(--text-secondary)] hover:bg-[var(--slate-600)] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5 border border-[var(--border)] bg-[var(--surface)] rounded-[var(--radius-panel)]">
          <p className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">Total Taxable Sales</p>
          <p className="text-xl font-bold text-[var(--text-heading)] mt-1.5 font-heading">₹{Number(gstData.totalTaxable || 0).toLocaleString("en-IN")}</p>
        </div>
        <div className="card p-5 border border-[var(--border)] bg-[var(--surface)] rounded-[var(--radius-panel)]">
          <p className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">CGST (Central Tax)</p>
          <p className="text-xl font-bold text-[var(--text-heading)] mt-1.5 font-heading">₹{Number(gstData.totalCgst || 0).toLocaleString("en-IN")}</p>
        </div>
        <div className="card p-5 border border-[var(--border)] bg-[var(--surface)] rounded-[var(--radius-panel)]">
          <p className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wider">SGST (State Tax)</p>
          <p className="text-xl font-bold text-[var(--text-heading)] mt-1.5 font-heading">₹{Number(gstData.totalSgst || 0).toLocaleString("en-IN")}</p>
        </div>
        {/* Card 4: Contrast Dark Bento Card */}
        <div className="card card-dark p-5 bg-[var(--ink)] text-[var(--surface)] border border-[#111111] rounded-[var(--radius-panel)]">
          <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Total GST Collected</p>
          <p className="text-xl font-bold text-[var(--text-heading)] mt-1.5 font-heading">₹{Number(gstData.totalGst || 0).toLocaleString("en-IN")}</p>
        </div>
      </div>

      {/* 3 GST Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {/* GSTR-1 */}
        <div className="card p-6 flex flex-col justify-between relative overflow-hidden border border-[var(--border)] bg-[var(--surface)] rounded-[var(--radius-panel)]">
          <div>
            <div className="w-11 h-11 rounded-[var(--radius-panel)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 border border-[#111111] flex items-center justify-center mb-4">
              <FileText size={18} />
            </div>
            <h3 className="font-bold text-[var(--text-heading)] font-heading text-base">GSTR-1 Draft Pack</h3>
            <p className="text-xs text-[var(--text-secondary)] font-normal mt-1.5 leading-relaxed">
              Sales, B2B invoices, B2C retail orders, and HSN schedule formatted for GST portal JSON and official summary PDF.
            </p>
          </div>
          <div className="mt-5 space-y-2">
            <button
              onClick={handleDownloadGstr1Json}
              disabled={exportingJson}
              className="btn-secondary text-xs font-semibold w-full justify-between cursor-pointer disabled:opacity-50"
            >
              <span>{exportingJson ? "Generating JSON..." : "Export GSTR-1 JSON"}</span>
              {exportingJson ? <RefreshCw size={13} className="animate-spin" /> : <Download size={13} />}
            </button>
            <button
              onClick={handleDownloadGstr1Pdf}
              disabled={exportingPdf}
              className="btn-primary text-xs font-semibold w-full justify-between cursor-pointer disabled:opacity-50"
            >
              <span>{exportingPdf ? "Generating PDF..." : "Export GSTR-1 PDF"}</span>
              {exportingPdf ? <RefreshCw size={13} className="animate-spin" /> : <FileText size={13} />}
            </button>
          </div>
        </div>

        {/* GSTR-3B */}
        <div className="card p-6 flex flex-col justify-between relative overflow-hidden border border-[var(--border)] bg-[var(--surface)] rounded-[var(--radius-panel)]">
          <div>
            <div className="w-11 h-11 rounded-[var(--radius-panel)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 border border-[#111111] flex items-center justify-center mb-4">
              <CheckCircle size={18} />
            </div>
            <h3 className="font-bold text-[var(--text-heading)]">GSTR-3B Summary</h3>
            <p className="text-xs text-[var(--text-secondary)] font-normal mt-1.5 leading-relaxed">
              Net outward tax payable, CGST &amp; SGST breakdown, and monthly filing figures.
            </p>
          </div>
          <button
            onClick={() => setShowTable(!showTable)}
            className="mt-5 btn-secondary text-xs font-semibold w-full justify-between"
          >
            <span>{showTable ? "Hide Summary Table" : "View Summary Table"}</span>
            {showTable ? <ChevronUp size={13} /> : <TableIcon size={13} />}
          </button>
        </div>

        {/* HSN Summary */}
        <div className="bg-[var(--surface)] rounded-[var(--radius-panel)] p-6 flex flex-col justify-between relative overflow-hidden border border-[var(--border)]">
          <div>
            <div className="w-10 h-10 rounded-[var(--radius-control)] bg-[var(--slate-50)] text-[var(--text-heading)] border border-[var(--ink)]/20 flex items-center justify-center mb-4">
              <FileText size={18} />
            </div>
            <h3 className="font-bold text-[var(--text-heading)] font-heading">HSN / SAC Summary</h3>
            <p className="text-xs text-[var(--text-secondary)] font-normal mt-1.5 leading-relaxed">
              HSN-wise invoice details, quantity totals, rate brackets, and tax breakdown.
            </p>
          </div>
          <button
            onClick={handleExportHsnCsv}
            className="mt-5 px-4 py-2.5 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[#111111] text-[var(--brand-green-text)] text-xs font-semibold w-full flex items-center justify-between transition cursor-pointer"
          >
            <span>Export HSN CSV</span>
            <Download size={13} className="text-[var(--text-heading)]" />
          </button>
        </div>
      </div>

      {/* Expandable Summary Table */}
      {showTable && (
        <div className="card p-6 border border-[var(--border)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[var(--text-heading)]">GST Invoice Reconciliation</h3>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-[var(--text-muted)]" />
                <input
                  type="text"
                  placeholder="Search invoice or customer..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs border border-[var(--border)] rounded-[var(--radius-control)] outline-none focus:border-[var(--ink)]"
                />
              </div>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-3 py-1.5 text-xs border border-[var(--border)] rounded-[var(--radius-control)] bg-white outline-none font-medium"
              >
                <option value="ALL">All Invoices</option>
                <option value="B2B">B2B (With GSTIN)</option>
                <option value="B2C">B2C (Retail)</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto rounded-[var(--radius-control)] border border-[var(--border)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--canvas)] text-[var(--text-secondary)] font-bold uppercase tracking-wider text-[10px] border-b border-[var(--border)]">
                <tr>
                  <th className="py-2.5 px-3">Invoice #</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3 text-right">Taxable</th>
                  <th className="py-2.5 px-3 text-right">CGST</th>
                  <th className="py-2.5 px-3 text-right">SGST</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-[var(--text-muted)]">
                      No invoices found matching criteria
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => (
                    <tr key={inv.id || inv.invoiceNumber} className="hover:bg-[var(--canvas)] transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-[var(--text-heading)]">{inv.invoiceNumber}</td>
                      <td className="py-2.5 px-3 text-[var(--text-secondary)]">{new Date(inv.createdAt).toLocaleDateString()}</td>
                      <td className="py-2.5 px-3 text-[var(--text-secondary)] font-medium">
                        {inv.customer?.name || "Retail Walk-in"}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`text-[10px] font-bold ${ inv.customer?.gstin ? "text-[var(--text-heading)]" : "text-[var(--text-secondary)]" }`}
                        >
                          {inv.customer?.gstin ? "B2B" : "B2C"}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right text-[var(--text-secondary)] font-mono">
                        ₹{Number(inv.subtotal || 0).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[var(--text-secondary)] font-mono">
                        ₹{(Number(inv.taxTotal || 0) / 2).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[var(--text-secondary)] font-mono">
                        ₹{(Number(inv.taxTotal || 0) / 2).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-[var(--text-heading)] font-mono">
                        ₹{Number(inv.grandTotal || 0).toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
