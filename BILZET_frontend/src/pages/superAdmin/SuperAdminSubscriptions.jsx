import { useEffect, useState } from "react";
import { superAdminApi } from "../../api";
import {
  CreditCard,
  Search,
  CheckCircle,
  Calendar,
  Sparkles,
  ArrowUpRight,
  RefreshCw,
  X,
  Edit2,
  Tag,
  Plus,
  Trash2,
  Users,
  Check,
  AlertCircle,
} from "lucide-react";

export default function SuperAdminSubscriptions() {
  const [activeTab, setActiveTab] = useState("subscribers"); // 'subscribers' | 'dealerOffers'
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("");

  // Edit Subscription Modal State
  const [editSub, setEditSub] = useState(null);
  const [formTier, setFormTier] = useState("PRO");
  const [formStatus, setFormStatus] = useState("ACTIVE");
  const [formExpiry, setFormExpiry] = useState("");
  const [modalBusy, setModalBusy] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  // Dealer Special Offers State
  const [dealerOffers, setDealerOffers] = useState([]);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState(null);
  const [offerForm, setOfferForm] = useState({
    code: "",
    title: "",
    dealerPlan: "Dealer Pro",
    badge: "Most Popular",
    description: "",
    discountType: "PERCENTAGE",
    discountValue: 30,
    monthlyOriginalPrice: 349,
    yearlyOriginalPrice: 4188,
    applicableTiers: ["PRO"],
    dealerBenefits: "",
    validUntil: "",
    maxRedemptions: "",
    isActive: true,
  });
  const [offerModalBusy, setOfferModalBusy] = useState(false);

  const loadSubscriptions = async () => {
    setLoading(true);
    try {
      const res = await superAdminApi.getSubscriptions();
      setSubscriptions(res.subscriptions || []);
    } catch (err) {
      console.error(err);
      setMsg({ type: "error", text: "Failed to load subscriptions." });
    } finally {
      setLoading(false);
    }
  };

  const loadDealerOffers = async () => {
    setLoadingOffers(true);
    try {
      const res = await superAdminApi.getDealerOffers();
      setDealerOffers(res?.offers || []);
    } catch (err) {
      console.error("Failed to load dealer offers:", err);
      setMsg({ type: "error", text: "Failed to load dealer offers." });
    } finally {
      setLoadingOffers(false);
    }
  };

  useEffect(() => {
    loadSubscriptions();
    loadDealerOffers();
  }, []);

  const openEdit = (sub) => {
    setEditSub(sub);
    setFormTier(sub.planTier || "PRO");
    setFormStatus(sub.status || "ACTIVE");
    setFormExpiry(
      sub.expiresAt ? new Date(sub.expiresAt).toISOString().split("T")[0] : ""
    );
  };

  const handleSaveSub = async (e) => {
    e.preventDefault();
    setModalBusy(true);

    const planName =
      formTier === "ENTERPRISE"
        ? "Enterprise Business"
        : formTier === "PRO"
        ? "Pro Suite"
        : "Free Starter";

    const amount = formTier === "ENTERPRISE" ? 2499 : formTier === "PRO" ? 999 : 0;

    try {
      await superAdminApi.updateSubscription(editSub.id || editSub._id, {
        planTier: formTier,
        planName,
        status: formStatus,
        amount,
        expiresAt: formExpiry ? new Date(formExpiry).toISOString() : null,
      });

      setMsg({
        type: "success",
        text: `Updated subscription for ${editSub.user?.email || "user"}.`,
      });
      setEditSub(null);
      loadSubscriptions();
    } catch (err) {
      alert(err?.message || "Failed to update subscription.");
    } finally {
      setModalBusy(false);
    }
  };

  // Dealer Offer Handlers
  const openCreateOffer = () => {
    setEditingOffer(null);
    setOfferForm({
      code: "",
      title: "",
      dealerPlan: "Dealer Pro",
      badge: "Most Popular",
      description: "",
      discountType: "PERCENTAGE",
      discountValue: 30,
      monthlyOriginalPrice: 349,
      yearlyOriginalPrice: 4188,
      applicableTiers: ["PRO"],
      dealerBenefits: "Everything in Basic\nAdvanced Stock Overview\nStock Movements\nPurchase Management\nAdvanced Reports and Analytics\nGST Reports\nExpanded Multi-user Access",
      validUntil: "",
      maxRedemptions: "1000",
      isActive: true,
    });
    setOfferModalOpen(true);
  };

  const openEditOffer = (offer) => {
    setEditingOffer(offer);
    const planName = offer.dealerPlan || (offer.title?.includes("Premium") ? "Dealer Premium" : offer.title?.includes("Basic") ? "Dealer Basic" : "Dealer Pro");
    const mOrig = offer.monthlyOriginalPrice || (planName === "Dealer Premium" ? 499 : planName === "Dealer Pro" ? 349 : 199);
    const yOrig = offer.yearlyOriginalPrice || (planName === "Dealer Premium" ? 5988 : planName === "Dealer Pro" ? 4188 : 2388);
    const benefitsStr = Array.isArray(offer.dealerBenefits)
      ? offer.dealerBenefits.join("\n")
      : typeof offer.dealerBenefits === "string"
      ? offer.dealerBenefits
      : "";

    setOfferForm({
      code: offer.code,
      title: offer.title || "",
      dealerPlan: planName,
      badge: offer.badge || (planName === "Dealer Premium" ? "Best Value" : planName === "Dealer Pro" ? "Most Popular" : "Entry-level plan"),
      description: offer.description || "",
      discountType: offer.discountType || "PERCENTAGE",
      discountValue: offer.discountValue !== undefined ? offer.discountValue : 30,
      monthlyOriginalPrice: mOrig,
      yearlyOriginalPrice: yOrig,
      applicableTiers: offer.applicablePlans || offer.applicableTiers || ["PRO"],
      dealerBenefits: benefitsStr,
      validUntil: offer.validUntil ? new Date(offer.validUntil).toISOString().split("T")[0] : "",
      maxRedemptions: offer.maxRedemptions ? String(offer.maxRedemptions) : "",
      isActive: offer.isActive !== false,
    });
    setOfferModalOpen(true);
  };

  const handlePlanSelectionChange = (planName) => {
    let defaults = {
      dealerPlan: planName,
      badge: "Most Popular",
      monthlyOriginalPrice: 349,
      yearlyOriginalPrice: 4188,
      discountValue: 30,
      applicableTiers: ["PRO"],
      dealerBenefits: "Everything in Basic\nAdvanced Stock Overview\nStock Movements\nPurchase Management\nAdvanced Reports and Analytics\nGST Reports\nExpanded Multi-user Access",
    };
    if (planName === "Dealer Basic") {
      defaults = {
        dealerPlan: planName,
        badge: "Entry-level plan",
        monthlyOriginalPrice: 199,
        yearlyOriginalPrice: 2388,
        discountValue: 20,
        applicableTiers: ["BASIC", "FREE", "PRO"],
        dealerBenefits: "Billing & Invoicing\nProduct Catalog\nBasic Inventory\nCustomer and Supplier Management\nBasic Sales Reports\n500 included bills/month",
      };
    } else if (planName === "Dealer Premium") {
      defaults = {
        dealerPlan: planName,
        badge: "Best Value",
        monthlyOriginalPrice: 499,
        yearlyOriginalPrice: 5988,
        discountValue: 40,
        applicableTiers: ["PREMIUM"],
        dealerBenefits: "Everything in Pro\nMulti-Store Management\nAdvanced Staff Management\nRole and Permission Management\nCA Connect\nAdvanced GST Analytics\nCentralized Inventory\nPriority Support",
      };
    }
    setOfferForm((prev) => ({
      ...prev,
      ...defaults,
      title: prev.title ? prev.title : `${planName} Plan`,
    }));
  };

  const handleSaveOffer = async (e) => {
    e.preventDefault();
    if (!offerForm.code.trim()) {
      alert("Offer code is required.");
      return;
    }

    // Client-side Hierarchy Pre-Check
    const mBase = Number(offerForm.monthlyOriginalPrice || 0);
    const yBase = Number(offerForm.yearlyOriginalPrice || 0);
    const disc = Number(offerForm.discountValue || 0);
    const netM = Math.round(mBase * (1 - disc / 100));
    const netY = Math.round(yBase * (1 - disc / 100));

    // Verify against existing offers
    const plan = offerForm.dealerPlan;
    if (dealerOffers && dealerOffers.length > 0) {
      if (plan === "Dealer Basic") {
        const pro = dealerOffers.find((o) => (o.dealerPlan || o.title || "").includes("Pro"));
        if (pro) {
          const proM = pro.discountedPrice || (pro.monthlyOriginalPrice ? Math.round(pro.monthlyOriginalPrice * (1 - pro.discountValue / 100)) : 244);
          if (netM >= proM) {
            alert(`Price Hierarchy Violation: Dealer Basic monthly price (₹${netM}) must be less than Dealer Pro monthly price (₹${proM}).`);
            return;
          }
        }
      } else if (plan === "Dealer Premium") {
        const pro = dealerOffers.find((o) => (o.dealerPlan || o.title || "").includes("Pro"));
        if (pro) {
          const proM = pro.discountedPrice || (pro.monthlyOriginalPrice ? Math.round(pro.monthlyOriginalPrice * (1 - pro.discountValue / 100)) : 244);
          if (netM <= proM) {
            alert(`Price Hierarchy Violation: Dealer Premium monthly price (₹${netM}) must be greater than Dealer Pro monthly price (₹${proM}).`);
            return;
          }
        }
      }
    }

    setOfferModalBusy(true);
    try {
      const benefitsArr = offerForm.dealerBenefits
        ? offerForm.dealerBenefits
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      const payload = {
        code: offerForm.code.trim().toUpperCase(),
        title: offerForm.title.trim() || `${offerForm.dealerPlan} Plan`,
        dealerPlan: offerForm.dealerPlan,
        badge: offerForm.badge,
        description: offerForm.description.trim(),
        discountType: offerForm.discountType,
        discountValue: Number(offerForm.discountValue || 0),
        monthlyOriginalPrice: Number(offerForm.monthlyOriginalPrice || 0),
        yearlyOriginalPrice: Number(offerForm.yearlyOriginalPrice || 0),
        monthlyPrice: netM,
        yearlyPrice: netY,
        applicablePlans: offerForm.applicableTiers,
        dealerBenefits: benefitsArr,
        validUntil: offerForm.validUntil ? new Date(offerForm.validUntil).toISOString() : null,
        maxRedemptions: offerForm.maxRedemptions ? Number(offerForm.maxRedemptions) : null,
        isActive: offerForm.isActive,
      };

      if (editingOffer) {
        await superAdminApi.updateDealerOffer(editingOffer.code, payload);
        setMsg({ type: "success", text: `Dealer offer "${payload.code}" updated successfully.` });
      } else {
        await superAdminApi.createDealerOffer(payload);
        setMsg({ type: "success", text: `Dealer offer "${payload.code}" created successfully.` });
      }
      setOfferModalOpen(false);
      setEditingOffer(null);
      loadDealerOffers();
    } catch (err) {
      alert(err?.response?.data?.message || err?.message || "Failed to save dealer offer.");
    } finally {
      setOfferModalBusy(false);
    }
  };

  const handleToggleOfferStatus = async (offer) => {
    try {
      const newStatus = !offer.isActive;
      await superAdminApi.updateDealerOffer(offer.code, { isActive: newStatus });
      setMsg({
        type: "success",
        text: `Dealer offer "${offer.code}" marked as ${newStatus ? "ACTIVE" : "INACTIVE"}.`,
      });
      loadDealerOffers();
    } catch (err) {
      alert(err?.message || "Failed to toggle status.");
    }
  };

  const handleDeleteOffer = async (code) => {
    if (!confirm(`Are you sure you want to delete dealer offer "${code}"?`)) return;
    try {
      await superAdminApi.deleteDealerOffer(code);
      setMsg({ type: "success", text: `Dealer offer "${code}" deleted.` });
      loadDealerOffers();
    } catch (err) {
      alert(err?.message || "Failed to delete offer.");
    }
  };

  const filtered = subscriptions.filter((s) => {
    const userMatch =
      (s.user?.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (s.user?.email || "").toLowerCase().includes(search.toLowerCase());
    const tierMatch = !tierFilter || s.planTier === tierFilter;
    return userMatch && tierMatch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#111111] tracking-tight flex items-center gap-2">
            <CreditCard className="text-[#111111]" />
            Subscriptions &amp; Dealer Offers Management
          </h1>
          <p className="text-xs text-[#111111] mt-1">
            Super admin controls to grant plans, adjust entitlements, and manage dealer discount offers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === "dealerOffers" && (
            <button
              onClick={openCreateOffer}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] text-[var(--brand-green-text)] text-xs font-bold transition cursor-pointer"
            >
              <Plus size={14} />
              <span>Create Offer</span>
            </button>
          )}

          <button
            onClick={() => {
              if (activeTab === "subscribers") loadSubscriptions();
              else loadDealerOffers();
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-control)] bg-[#EAF7F0] hover:bg-[#F7F8F7] text-xs font-bold text-[#111111] transition w-fit border border-[#F7F8F7] cursor-pointer"
          >
            <RefreshCw size={14} className={loading || loadingOffers ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-[#F7F8F7] pb-1">
        <button
          type="button"
          onClick={() => setActiveTab("subscribers")}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-[var(--radius-control)] transition cursor-pointer ${
            activeTab === "subscribers"
              ? "bg-[#F7F8F7] text-[#111111]"
              : "text-[#111111] hover:text-[#111111] hover:bg-[#EAF7F0]"
          }`}
        >
          <Users size={14} />
          <span>Subscribers &amp; Store Plans</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/70 font-mono">
            {subscriptions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("dealerOffers")}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-[var(--radius-control)] transition cursor-pointer ${
            activeTab === "dealerOffers"
              ? "bg-[#F7F8F7] text-[#111111]"
              : "text-[#111111] hover:text-[#111111] hover:bg-[#EAF7F0]"
          }`}
        >
          <Tag size={14} />
          <span>Dealer Special Offers</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/70 font-mono">
            {dealerOffers.length}
          </span>
        </button>
      </div>

      {/* Notification Banner */}
      {msg.text && (
        <div
          className={`p-3.5 rounded-[var(--radius-control)] text-xs font-semibold flex items-center justify-between ${
            msg.type === "success"
              ? "bg-[#EAF7F0] border border-[#F7F8F7] text-[#111111]"
              : "bg-[#F7F8F7] border border-[#E7EAE8] text-[#111111]"
          }`}
        >
          <span>{msg.text}</span>
          <button onClick={() => setMsg({ type: "", text: "" })}>
            <X size={14} />
          </button>
        </div>
      )}

      {activeTab === "subscribers" ? (
        <>
          {/* Filter / Search Bar */}
          <div className="p-4 rounded-[var(--radius-panel)] bg-white border border-[#F7F8F7] flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:w-96">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#111111]" />
              <input
                type="text"
                placeholder="Search by subscriber name or email…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] text-xs text-[#111111] placeholder-[var(--text-muted)] focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <span className="text-xs font-bold text-[#111111]">Filter Tier:</span>
              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="px-3 py-2 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
              >
                <option value="">All Tiers</option>
                <option value="FREE">Free Starter</option>
                <option value="PRO">Pro Suite</option>
                <option value="ENTERPRISE">Enterprise Business</option>
              </select>
            </div>
          </div>

          {/* Subscriptions Table */}
          <div className="rounded-[var(--radius-panel)] bg-white border border-[#F7F8F7] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F8F7] text-[11px] uppercase tracking-wider text-[#111111] font-bold border-b border-[#F7F8F7]">
                  <tr>
                    <th className="py-3.5 px-4">Subscriber</th>
                    <th className="py-3.5 px-4">Current Plan</th>
                    <th className="py-3.5 px-4">Rate (MRR)</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Valid Until</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F7F8F7]">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[#111111]">
                        <RefreshCw className="animate-spin inline-block mr-2" size={16} />
                        Loading subscriptions…
                      </td>
                    </tr>
                  ) : !filtered.length ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[var(--text-secondary)]">
                        No subscriptions found.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((s) => {
                      const tier = s.planTier || "FREE";
                      const isMaster = (s.user?.email || "").toLowerCase() === "vickyms2app@gmail.com";

                      return (
                        <tr key={s.id} className="hover:bg-[#EAF7F0] transition">
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-[#111111] flex items-center gap-1.5">
                              {s.user?.name || "Unknown"}
                              {isMaster && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-[#F7F8F7] text-[#111111] border border-[#F7F8F7]">
                                  SUPER ADMIN
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-[#111111] font-mono">{s.user?.email || "N/A"}</p>
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1.5 text-[10px] font-black tracking-wide ${ tier === "ENTERPRISE" ? "text-[#111111]" : tier === "PRO" ? "text-[#111111]" : "text-[#111111]" }`}
                            >
                              <Sparkles size={11} />
                              {s.planName}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 font-mono font-bold text-[#111111]">
                            ₹{Number(s.amount || 0).toLocaleString("en-IN")} / mo
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`text-[10px] font-bold ${ s.status === "ACTIVE" ? "text-[#111111]" : "text-[#111111]" }`}
                            >
                              {s.status}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-[#111111] text-[11px]">
                            {s.expiresAt ? new Date(s.expiresAt).toLocaleDateString() : "Lifetime / Never"}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => openEdit(s)}
                              className="px-3 py-1.5 rounded-lg bg-[#F7F8F7] hover:bg-[#F7F8F7] text-[#111111] border border-[#F7F8F7] text-xs font-bold transition flex items-center gap-1.5 ml-auto cursor-pointer"
                            >
                              <Edit2 size={12} />
                              Modify Plan
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
            DEALER SPECIAL OFFERS TAB
        â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
        <div className="space-y-4">
          <div className="rounded-[var(--radius-panel)] bg-white border border-[#F7F8F7] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F8F7] text-[11px] uppercase tracking-wider text-[#111111] font-bold border-b border-[#F7F8F7]">
                  <tr>
                    <th className="py-3.5 px-4">Offer Code &amp; Plan</th>
                    <th className="py-3.5 px-4">Monthly Pricing</th>
                    <th className="py-3.5 px-4">Yearly Pricing</th>
                    <th className="py-3.5 px-4">Discount</th>
                    <th className="py-3.5 px-4">Validity</th>
                    <th className="py-3.5 px-4">Redemptions</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F7F8F7]">
                  {loadingOffers ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-[#111111]">
                        <RefreshCw className="animate-spin inline-block mr-2" size={16} />
                        Loading dealer offers…
                      </td>
                    </tr>
                  ) : !dealerOffers.length ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-[var(--text-secondary)]">
                        No dealer promotional offers found. Click "Create Offer" to add one.
                      </td>
                    </tr>
                  ) : (
                    dealerOffers.map((offer) => {
                      const planName = offer.dealerPlan || offer.title || "Dealer Pro";
                      const isBasic = planName.includes("Basic");
                      const isPrem = planName.includes("Premium");
                      const mOrig = offer.monthlyOriginalPrice || (isPrem ? 499 : isBasic ? 199 : 349);
                      const yOrig = offer.yearlyOriginalPrice || (isPrem ? 5988 : isBasic ? 2388 : 4188);
                      const disc = offer.discountValue || (isPrem ? 40 : isBasic ? 20 : 30);
                      const mFinal = offer.monthlyPrice || Math.round(mOrig * (1 - disc / 100));
                      const yFinal = offer.yearlyPrice || Math.round(yOrig * (1 - disc / 100));

                      return (
                        <tr key={offer.code} className="hover:bg-[#EAF7F0] transition">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-[#111111] text-xs">
                                {offer.code}
                              </span>
                              <span className="font-bold text-[#111111]">{planName}</span>
                              {offer.badge && (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[var(--surface)] text-[var(--text-heading)] border border-[var(--ink)]">
                                  {offer.badge}
                                </span>
                              )}
                            </div>
                            {offer.description && (
                              <p className="text-[11px] text-[#111111] mt-1 line-clamp-1">
                                {offer.description}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 px-4 font-mono">
                            <span className="text-[var(--text-muted)] line-through text-[11px] mr-1.5">₹{mOrig}</span>
                            <span className="font-bold text-[#111111]">₹{mFinal}/mo</span>
                          </td>

                          <td className="py-3.5 px-4 font-mono">
                            <span className="text-[var(--text-muted)] line-through text-[11px] mr-1.5">₹{yOrig.toLocaleString("en-IN")}</span>
                            <span className="font-bold text-[#111111]">₹{yFinal.toLocaleString("en-IN")}/yr</span>
                          </td>

                          <td className="py-3.5 px-4 font-mono font-bold text-[#111111]">
                            {offer.discountType === "PERCENTAGE"
                              ? `${offer.discountValue}% OFF`
                              : `₹${Number(offer.discountValue).toLocaleString("en-IN")} FLAT OFF`}
                          </td>

                          <td className="py-3.5 px-4 text-[#111111] text-[11px]">
                            {offer.validUntil
                              ? new Date(offer.validUntil).toLocaleDateString()
                              : "Ongoing"}
                          </td>

                          <td className="py-3.5 px-4 font-mono text-[11px] text-[#111111]">
                            {offer.timesRedeemed || offer.redemptionsCount || 0}
                            {offer.maxRedemptions ? ` / ${offer.maxRedemptions}` : " uses"}
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleOfferStatus(offer)}
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                                offer.isActive
                                  ? "bg-[#EAF7F0] text-[#111111] border border-[#F7F8F7]"
                                  : "bg-[var(--canvas)] text-[var(--text-secondary)] border border-[var(--border)]"
                              }`}
                            >
                              {offer.isActive ? "ACTIVE" : "INACTIVE"}
                            </button>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => openEditOffer(offer)}
                                className="p-1.5 rounded-lg bg-[#F7F8F7] hover:bg-[#F7F8F7] text-[#111111] transition cursor-pointer"
                                title="Edit Offer"
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                onClick={() => handleDeleteOffer(offer.code)}
                                className="p-1.5 rounded-lg bg-[var(--surface)] hover:bg-[var(--surface)] text-[var(--text-heading)] transition cursor-pointer"
                                title="Delete Offer"
                              >
                                <Trash2 size={13} />
                              </button>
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
        </div>
      )}

      {/* Edit Subscription Modal */}
      {editSub && (
        <div className="fixed inset-0 bg-[#111111]/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-[var(--radius-panel)] bg-white border border-[#F7F8F7] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#111111] flex items-center gap-2">
                <CreditCard size={16} className="text-[#111111]" />
                Modify Subscription
              </h3>
              <button onClick={() => setEditSub(null)} className="text-[var(--text-secondary)] hover:text-[#111111]">
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-[#111111] mb-5">
              Subscriber: <strong className="text-[#111111]">{editSub.user?.name}</strong> ({editSub.user?.email})
            </p>

            <form onSubmit={handleSaveSub} className="space-y-4">
              {/* Plan Tier Dropdown */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#111111]">Plan Tier</label>
                <select
                  value={formTier}
                  onChange={(e) => setFormTier(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                >
                  <option value="FREE">Free Starter (₹0/mo)</option>
                  <option value="PRO">Pro Suite (₹999/mo)</option>
                  <option value="ENTERPRISE">Enterprise Business (₹2,499/mo)</option>
                </select>
              </div>

              {/* Status */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#111111]">Status</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="EXPIRED">EXPIRED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>

              {/* Expiry Date */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#111111]">Validity Expiry Date</label>
                <input
                  type="date"
                  value={formExpiry}
                  onChange={(e) => setFormExpiry(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditSub(null)}
                  className="px-4 py-2 rounded-[var(--radius-control)] bg-[#EAF7F0] text-xs font-semibold text-[#111111] hover:bg-[#F7F8F7] transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalBusy}
                  className="px-4 py-2 rounded-[var(--radius-control)] bg-[#F7F8F7] hover:bg-[#F7F8F7] text-[#111111] text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                >
                  {modalBusy ? "Saving…" : "Update Subscription"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Dealer Offer Modal */}
      {offerModalOpen && (
        <div className="fixed inset-0 bg-[#111111]/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-[var(--radius-panel)] bg-white border border-[#F7F8F7] p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#111111] flex items-center gap-2">
                <Tag size={16} className="text-[#111111]" />
                {editingOffer ? `Edit Dealer Offer: ${editingOffer.code}` : "Create Dealer Special Offer"}
              </h3>
              <button
                onClick={() => setOfferModalOpen(false)}
                className="text-[var(--text-secondary)] hover:text-[#111111] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveOffer} className="space-y-3 text-xs">
              {/* Target Plan Tier Selector */}
              <div>
                <label className="font-semibold text-[#111111]">Target Dealer Plan *</label>
                <select
                  value={offerForm.dealerPlan}
                  onChange={(e) => handlePlanSelectionChange(e.target.value)}
                  className="w-full px-3.5 py-2 mt-1 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] text-xs font-bold text-[#111111]"
                >
                  <option value="Dealer Basic">Dealer Basic (Target: ₹159/mo | ₹1,910/yr)</option>
                  <option value="Dealer Pro">Dealer Pro (Target: ₹244/mo | ₹2,932/yr)</option>
                  <option value="Dealer Premium">Dealer Premium (Target: ₹299/mo | ₹3,593/yr)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-[#111111]">Offer Promo Code *</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingOffer)}
                    value={offerForm.code}
                    onChange={(e) => setOfferForm({ ...offerForm, code: e.target.value.toUpperCase() })}
                    placeholder="e.g. DEALER30"
                    className="w-full px-3.5 py-2 mt-1 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] font-mono font-bold text-xs text-[#111111] uppercase focus:outline-none focus:border-[#111111] disabled:bg-[var(--canvas)]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#111111]">Badge Text</label>
                  <input
                    type="text"
                    value={offerForm.badge}
                    onChange={(e) => setOfferForm({ ...offerForm, badge: e.target.value })}
                    placeholder="e.g. Most Popular"
                    className="w-full px-3.5 py-2 mt-1 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] text-xs text-[#111111]"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#111111]">Offer Title *</label>
                <input
                  type="text"
                  required
                  value={offerForm.title}
                  onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                  placeholder="e.g. Dealer Pro Plan"
                  className="w-full px-3.5 py-2 mt-1 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                />
              </div>

              {/* Monthly & Yearly Original Pricing */}
              <div className="p-3 rounded-[var(--radius-control)] bg-[var(--canvas)] border border-[var(--border)] space-y-2">
                <p className="font-bold text-[var(--text-heading)] text-[11px]">Base Pricing &amp; Dealer Discount</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-[var(--text-secondary)] font-medium">Monthly Original (₹)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={offerForm.monthlyOriginalPrice}
                      onChange={(e) => setOfferForm({ ...offerForm, monthlyOriginalPrice: e.target.value })}
                      className="w-full px-2.5 py-1.5 mt-0.5 rounded-lg bg-white border border-[var(--border)] font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[var(--text-secondary)] font-medium">Yearly Original (₹)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={offerForm.yearlyOriginalPrice}
                      onChange={(e) => setOfferForm({ ...offerForm, yearlyOriginalPrice: e.target.value })}
                      className="w-full px-2.5 py-1.5 mt-0.5 rounded-lg bg-white border border-[var(--border)] font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[var(--text-secondary)] font-medium">Discount (%)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="100"
                      value={offerForm.discountValue}
                      onChange={(e) => setOfferForm({ ...offerForm, discountValue: e.target.value })}
                      className="w-full px-2.5 py-1.5 mt-0.5 rounded-lg bg-white border border-[var(--border)] font-mono text-xs font-bold text-[var(--text-heading)]"
                    />
                  </div>
                </div>

                {/* Computed Final Preview */}
                <div className="pt-2 border-t border-[var(--border)] grid grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-white p-2 rounded-lg border border-[var(--border)]">
                    <p className="text-[var(--text-secondary)] text-[10px]">Monthly Payable (excl. GST):</p>
                    <p className="font-bold text-[var(--text-heading)] font-mono text-xs">
                      ₹{Math.round(Number(offerForm.monthlyOriginalPrice || 0) * (1 - Number(offerForm.discountValue || 0) / 100))}/mo
                    </p>
                    <p className="text-[10px] text-[var(--text-heading)]">
                      Savings: ₹{Math.round(Number(offerForm.monthlyOriginalPrice || 0) * (Number(offerForm.discountValue || 0) / 100))}/mo
                    </p>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-[var(--border)]">
                    <p className="text-[var(--text-secondary)] text-[10px]">Yearly Payable (excl. GST):</p>
                    <p className="font-bold text-[var(--text-heading)] font-mono text-xs">
                      ₹{Math.round(Number(offerForm.yearlyOriginalPrice || 0) * (1 - Number(offerForm.discountValue || 0) / 100))}/yr
                    </p>
                    <p className="text-[10px] text-[var(--text-heading)]">
                      Savings: ₹{Math.round(Number(offerForm.yearlyOriginalPrice || 0) * (Number(offerForm.discountValue || 0) / 100))}/yr
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="font-semibold text-[#111111]">Description</label>
                <input
                  type="text"
                  value={offerForm.description}
                  onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })}
                  placeholder="e.g. Exclusive wholesale rebate for partners"
                  className="w-full px-3.5 py-2 mt-1 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label className="font-semibold text-[#111111]">Included Features (One per line)</label>
                <textarea
                  rows={4}
                  value={offerForm.dealerBenefits}
                  onChange={(e) => setOfferForm({ ...offerForm, dealerBenefits: e.target.value })}
                  placeholder="Enter features, one per line..."
                  className="w-full px-3.5 py-2 mt-1 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] text-xs text-[#111111] font-sans leading-relaxed focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-[#111111]">Valid Until Date</label>
                  <input
                    type="date"
                    value={offerForm.validUntil}
                    onChange={(e) => setOfferForm({ ...offerForm, validUntil: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] text-xs text-[#111111]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-[#111111]">Max Redemptions</label>
                  <input
                    type="number"
                    value={offerForm.maxRedemptions}
                    onChange={(e) => setOfferForm({ ...offerForm, maxRedemptions: e.target.value })}
                    placeholder="Unlimited"
                    className="w-full px-3 py-2 mt-1 rounded-[var(--radius-control)] bg-[#EAF7F0] border border-[#F7F8F7] text-xs text-[#111111]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="offerActiveCheck"
                  checked={offerForm.isActive}
                  onChange={(e) => setOfferForm({ ...offerForm, isActive: e.target.checked })}
                  className="rounded border-[var(--border)] text-[var(--text-heading)]"
                />
                <label htmlFor="offerActiveCheck" className="font-semibold text-[#111111]">
                  Offer is currently Active &amp; Redeemable
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setOfferModalOpen(false)}
                  className="px-4 py-2 rounded-[var(--radius-control)] bg-[#EAF7F0] text-xs font-semibold text-[#111111] hover:bg-[#F7F8F7] transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={offerModalBusy}
                  className="px-4 py-2 rounded-[var(--radius-control)] bg-[var(--light-green)] border border-[var(--light-green-border)] hover:bg-[var(--light-green-hover)] hover:border-[var(--brand-green)] text-[var(--brand-green-text)] text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                >
                  {offerModalBusy ? "Saving…" : editingOffer ? "Save Changes" : "Create Offer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
