import { useEffect, useState } from "react";
import { superAdminApi } from "../../api";
import {
  Contact,
  Search,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Building,
} from "lucide-react";

export default function SuperAdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const res = await superAdminApi.getCustomers({
        search,
        page,
        limit: 50,
      });
      setCustomers(res.customers || []);
      setTotal(res.pagination?.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [search, page]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#0A0A0A] tracking-tight flex items-center gap-2">
            <Contact className="text-[#0A0A0A]" />
            Global Customers Directory
          </h1>
          <p className="text-xs text-[#0A0A0A] mt-1">
            Platform-wide directory of client records created across all tenant shops.
          </p>
        </div>

        <button
          onClick={loadCustomers}
          className="flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-control)] bg-[#FAFAFA] hover:bg-[#F4F4F5] text-xs font-bold text-[#0A0A0A] transition w-fit border border-[#F4F4F5]"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Search Bar */}
      <div className="p-4 rounded-[var(--radius-panel)] bg-white border border-[#F4F4F5] flex items-center justify-between">
        <div className="relative w-full max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#0A0A0A]" />
          <input
            type="text"
            placeholder="Search customer by name, phone, email, or GSTIN…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 rounded-[var(--radius-control)] bg-[#FAFAFA] border border-[#F4F4F5] text-xs text-[#0A0A0A] placeholder-[#A1A1AA] focus:outline-none focus:border-[#0A0A0A]"
          />
        </div>
        <span className="text-xs text-[#0A0A0A] font-semibold hidden sm:inline">
          Total Records: <strong className="text-[#0A0A0A] font-mono">{total}</strong>
        </span>
      </div>

      {/* Customers Table */}
      <div className="rounded-[var(--radius-panel)] bg-white border border-[#F4F4F5] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F4F5] text-[11px] uppercase tracking-wider text-[#0A0A0A] font-bold border-b border-[#F4F4F5]">
              <tr>
                <th className="py-3.5 px-4">Customer Name</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">GSTIN</th>
                <th className="py-3.5 px-4">Address / Location</th>
                <th className="py-3.5 px-4">Balance Due</th>
                <th className="py-3.5 px-4">Created Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#0A0A0A]">
                    <RefreshCw className="animate-spin inline-block mr-2" size={16} />
                    Loading customer records…
                  </td>
                </tr>
              ) : !customers.length ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#A1A1AA]">
                    No customer records found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAFAFA] transition">
                    <td className="py-3.5 px-4 font-bold text-[#0A0A0A]">
                      {c.name}
                    </td>

                    <td className="py-3.5 px-4 space-y-0.5">
                      {c.phone && (
                        <p className="flex items-center gap-1.5 text-[#0A0A0A] font-mono text-[11px]">
                          <Phone size={11} className="text-[#0A0A0A]" />
                          {c.phone}
                        </p>
                      )}
                      {c.email && (
                        <p className="flex items-center gap-1.5 text-[#A1A1AA] text-[10px]">
                          <Mail size={11} className="text-[#0A0A0A]" />
                          {c.email}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      {c.gstin ? (
                        <span className="font-mono text-[#0A0A0A] text-[10px] font-bold">
                          {c.gstin}
                        </span>
                      ) : (
                        <span className="text-[#A1A1AA] text-[11px]">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-[#0A0A0A] text-[11px] max-w-xs truncate">
                      {c.address ? (
                        <span className="flex items-center gap-1">
                          <MapPin size={11} className="text-[#0A0A0A] shrink-0" />
                          {c.address}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-mono font-bold">
                      <span className={Number(c.balanceDue || 0) > 0 ? "text-[#0A0A0A]" : "text-[#0A0A0A]"}>
                        ₹{Number(c.balanceDue || 0).toLocaleString("en-IN")}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-[#A1A1AA] text-[11px]">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
