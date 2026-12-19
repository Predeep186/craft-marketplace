"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Camera,
  CheckCircle2,
  ExternalLink,
  Gavel,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Shield,
  ShieldCheck,
  Store,
  Tag,
  Zap,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { NormalizedOrder } from "@/lib/buyerApi";
import { CraftProduct, formatINR } from "@/lib/craft";
import {
  adminForceReleaseEscrow,
  createPlatformCoupon,
  fetchAdminSellers,
  fetchAllProducts,
  fetchCoupons,
  fetchWorkspaceOrders,
  PlatformCoupon,
  resolveDisputeAsAdmin,
  StudioProfile,
  toggleSellerVerification,
} from "@/lib/workspaceApi";
import { WORKSPACE_ENDPOINTS } from "@/lib/workspaceEndpoints";
import { Navbar } from "./Navbar";

type AdminTab = "MEDIATION" | "ESCROW" | "STUDIOS" | "COUPONS";

export function AdminClient() {
  const { setRole } = useRole();
  const [tab, setTab] = useState<AdminTab>("MEDIATION");
  const [orders, setOrders] = useState<NormalizedOrder[]>([]);
  const [products, setProducts] = useState<CraftProduct[]>([]);
  const [studios, setStudios] = useState<StudioProfile[]>([]);
  const [coupons, setCoupons] = useState<PlatformCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Mediation notes per order
  const [notesByOrder, setNotesByOrder] = useState<Record<string, string>>({});

  // New coupon form
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"PERCENT" | "FLAT">("PERCENT");
  const [couponValue, setCouponValue] = useState("10");
  const [couponMinOrder, setCouponMinOrder] = useState("1000");

  useEffect(() => {
    setRole("ADMIN");
  }, [setRole]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ords, prods, coups] = await Promise.all([
        fetchWorkspaceOrders("ADMIN"),
        fetchAllProducts(),
        fetchCoupons(),
      ]);
      const stds = await fetchAdminSellers(prods, ords);
      setOrders(ords);
      setProducts(prods);
      setCoupons(coups);
      setStudios(stds);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load admin telemetry.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const disputedOrders = useMemo(() => {
    return orders.filter(
      (o) =>
        Boolean(o.returnStatus) ||
        o.status.includes("RETURN") ||
        o.status.includes("DISPUTE") ||
        o.status.includes("CLAIM")
    );
  }, [orders]);

  const metrics = useMemo(() => {
    const gmv = orders
      .filter((o) => !o.status.includes("CANCEL") && !o.status.includes("REFUND"))
      .reduce((s, o) => s + o.totalAmount, 0);
    const lockedEscrow = orders
      .filter((o) => o.escrowStatus === "LOCKED" && !o.status.includes("CANCEL"))
      .reduce((s, o) => s + o.totalAmount, 0);
    const expressOrders = orders.filter((o) => o.isExpress).length;
    return { gmv, lockedEscrow, expressOrders, openClaims: disputedOrders.length };
  }, [orders, disputedOrders]);

  const filteredEscrowOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((o) =>
      `${o.id} ${o.productName} ${o.studioName} ${o.status} ${o.escrowStatus}`
        .toLowerCase()
        .includes(q)
    );
  }, [orders, search]);

  const handleResolve = async (
    order: NormalizedOrder,
    decision: "APPROVE_REFUND" | "APPROVE_REMAKE" | "REJECT_RELEASE"
  ) => {
    setBusyId(order.id);
    setError(null);
    try {
      await resolveDisputeAsAdmin({
        orderId: order.id,
        decision,
        adminNotes:
          notesByOrder[order.id]?.trim() ||
          (decision === "APPROVE_REFUND"
            ? "Buyer claim verified against Evidence Vault — refund issued."
            : decision === "APPROVE_REMAKE"
            ? "Artisan remake approved; escrow remains protected."
            : "Pre-dispatch Packing Proof verified — escrow released to studio."),
      });
      showToast(`Mediation decision (${decision.replace(/_/g, " ")}) applied to #${order.id.slice(-6).toUpperCase()}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resolve claim.");
    } finally {
      setBusyId(null);
    }
  };

  const handleForceRelease = async (order: NormalizedOrder) => {
    setBusyId(order.id);
    setError(null);
    try {
      await adminForceReleaseEscrow(order.id);
      showToast(`Escrow released for order #${order.id.slice(-6).toUpperCase()}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not release escrow.");
    } finally {
      setBusyId(null);
    }
  };

  const handleVerifyStudio = async (studio: StudioProfile) => {
    setBusyId(studio.id);
    setError(null);
    try {
      await toggleSellerVerification(studio.id, !studio.verified);
      showToast(`Updated verification badge for ${studio.name}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update studio verification.");
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setBusyId("NEW_COUPON");
    setError(null);
    try {
      await createPlatformCoupon({
        code: couponCode.trim().toUpperCase(),
        discountType: couponType,
        discountValue: Math.max(1, Number(couponValue) || 10),
        minOrderValue: Math.max(0, Number(couponMinOrder) || 0),
      });
      showToast(`Promo code ${couponCode.trim().toUpperCase()} is now live!`);
      setCouponCode("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create coupon.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1915] px-3 py-1 text-[11px] font-semibold text-[#FAF6F0]">
              <Shield className="h-3.5 w-3.5 text-[#E6A47E]" />
              Platform Operations &amp; Mediation
            </p>
            <h1 className="mt-3 font-serif text-3xl font-semibold text-[#1F1915] sm:text-4xl">
              Craftfully Yours Control Desk
            </h1>
            <p className="mt-1 text-sm text-[#6C6157]">
              Evidence Vault dispute mediation, escrow ledger oversight, studio verification, and
              platform promo governance.
            </p>
          </div>

          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD4C4] bg-white px-4 py-2 text-xs font-semibold text-[#1F1915] hover:border-[#1F1915]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Telemetry
          </button>
        </div>

        {/* KPI Cards */}
        <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E6DDD0] bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7B6B]">
              Platform GMV
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#1F1915]">
              {formatINR(metrics.gmv)}
            </p>
            <p className="mt-1 text-xs text-[#6C6157]">{orders.length} total orders</p>
          </div>
          <div className="rounded-2xl border border-[#1E4D3B]/25 bg-[#F4FAF7] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E4D3B]">
              Escrow Held
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#1E4D3B]">
              {formatINR(metrics.lockedEscrow)}
            </p>
            <p className="mt-1 text-xs text-[#2F5E4C]">{metrics.expressOrders} 24-Hr Express</p>
          </div>
          <div className="rounded-2xl border border-[#B5492B]/25 bg-[#FFF6F2] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B5492B]">
              Evidence Vault Claims
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#B5492B]">
              {metrics.openClaims}
            </p>
            <p className="mt-1 text-xs text-[#7D4B3B]">Awaiting mediation review</p>
          </div>
          <div className="rounded-2xl border border-[#E6DDD0] bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7B6B]">
              Active Catalog
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#1F1915]">
              {products.length}
            </p>
            <p className="mt-1 text-xs text-[#6C6157]">{studios.length} artisan studio(s)</p>
          </div>
        </div>

        {toast && (
          <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-[#1E4D3B]/30 bg-[#EEF6F2] px-4 py-3 text-sm font-medium text-[#1E4D3B]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}
        {error && (
          <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-[#B5492B]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Section Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#E6DDD0] pb-4">
          {[
            {
              key: "MEDIATION" as AdminTab,
              label: `Evidence Vault Mediation (${disputedOrders.length})`,
              icon: Scale,
            },
            {
              key: "ESCROW" as AdminTab,
              label: `Escrow & SLA Ledger (${orders.length})`,
              icon: ShieldCheck,
            },
            {
              key: "STUDIOS" as AdminTab,
              label: `Studios (${studios.length})`,
              icon: Store,
            },
            {
              key: "COUPONS" as AdminTab,
              label: `Promo Coupons (${coupons.length})`,
              icon: Tag,
            },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                  tab === t.key
                    ? "bg-[#1F1915] text-[#FAF6F0]"
                    : "border border-[#E2D8CA] bg-white text-[#5A4F45] hover:border-[#1F1915]/40"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: EVIDENCE VAULT MEDIATION */}
        {tab === "MEDIATION" && (
          <section className="mt-6 space-y-5">
            {disputedOrders.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D8CBB8] bg-white/80 p-14 text-center">
                <Gavel className="mx-auto h-8 w-8 text-[#C4B5A3]" />
                <p className="mt-3 font-serif text-xl font-medium text-[#1F1915]">
                  No active disputes in the Evidence Vault
                </p>
                <p className="mt-1 text-sm text-[#6C6157]">
                  When a buyer raises a return or remake claim, side-by-side Packing Proof and buyer
                  evidence will appear here for one-click mediation.
                </p>
              </div>
            ) : (
              disputedOrders.map((order) => (
                <article
                  key={order.id}
                  className="rounded-3xl border border-[#B5492B]/25 bg-white p-6 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#991B1B]">
                        Claim: {(order.returnStatus || order.status).replace(/_/g, " ")}
                      </span>
                      <h3 className="mt-2 font-serif text-xl font-semibold text-[#1F1915]">
                        #{order.id.slice(-8).toUpperCase()} &bull; {order.productName}
                      </h3>
                      <p className="text-xs text-[#6C6157]">
                        Studio: {order.studioName} &bull; Amount in Escrow:{" "}
                        <span className="font-semibold text-[#1F1915]">
                          {formatINR(order.totalAmount)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Side-by-side Evidence Comparison */}
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E4D3B]">
                        Artisan Pre-Dispatch Packing Proof
                      </p>
                      {order.packingProofUrl ? (
                        <a
                          href={order.packingProofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E4D3B] hover:underline"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          Inspect Archived Packing Proof
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <p className="mt-2 text-xs text-[#8C7B6B]">
                          No packing proof archived by studio prior to dispatch.
                        </p>
                      )}
                    </div>

                    <div className="rounded-2xl border border-[#E6DDD0] bg-[#FFF8F6] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B5492B]">
                        Buyer Return / Remake Claim
                      </p>
                      <p className="mt-1.5 text-xs font-medium text-[#1F1915]">
                        {order.returnReason || "Buyer requested mediation review."}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <input
                      type="text"
                      value={notesByOrder[order.id] || ""}
                      onChange={(e) =>
                        setNotesByOrder((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      placeholder="Add mediation note for buyer & studio audit log..."
                      className="h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3.5 text-xs text-[#1F1915]"
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleResolve(order, "APPROVE_REFUND")}
                      className="rounded-full bg-[#B5492B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#93381F]"
                    >
                      Approve Refund to Buyer
                    </button>
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleResolve(order, "APPROVE_REMAKE")}
                      className="rounded-full border border-[#1F1915] bg-white px-4 py-2 text-xs font-semibold text-[#1F1915] hover:bg-[#FAF6F0]"
                    >
                      Approve Artisan Remake
                    </button>
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleResolve(order, "REJECT_RELEASE")}
                      className="rounded-full bg-[#1E4D3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163A2C]"
                    >
                      Reject Claim &amp; Release Escrow
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {/* TAB 2: ESCROW & SLA LEDGER */}
        {tab === "ESCROW" && (
          <section className="mt-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="relative w-full max-w-sm">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7B6B]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by order ID, craft, studio, status..."
                  className="w-full rounded-full border border-[#DFD4C4] bg-white py-2 pl-10 pr-4 text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-[#E6DDD0] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E6DDD0] bg-[#FAF6F0] text-[11px] uppercase tracking-wider text-[#8C7B6B]">
                  <tr>
                    <th className="px-4 py-3.5">Order</th>
                    <th className="px-4 py-3.5">Studio</th>
                    <th className="px-4 py-3.5">Mode</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Escrow</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EAE0]">
                  {filteredEscrowOrders.map((o) => {
                    const canRelease =
                      o.escrowStatus === "LOCKED" &&
                      !o.status.includes("CANCEL") &&
                      !o.status.includes("REFUND");
                    return (
                      <tr key={o.id} className="hover:bg-[#FAF6F0]/50">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#1F1915]">{o.productName}</p>
                          <p className="text-[11px] text-[#8C7B6B]">#{o.id.slice(-8).toUpperCase()}</p>
                        </td>
                        <td className="px-4 py-3.5 text-[#5A4F45]">{o.studioName}</td>
                        <td className="px-4 py-3.5">
                          {o.isExpress ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF6F2] px-2 py-0.5 text-[10px] font-semibold text-[#1E4D3B]">
                              <Zap className="h-3 w-3" />
                              Express
                            </span>
                          ) : (
                            <span className="text-[#6C6157]">Standard</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-[#1F1915]">
                          {formatINR(o.totalAmount)}
                        </td>
                        <td className="px-4 py-3.5">{o.status.replace(/_/g, " ")}</td>
                        <td className="px-4 py-3.5 font-semibold text-[#1E4D3B]">
                          {o.escrowStatus}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {canRelease ? (
                            <button
                              type="button"
                              disabled={busyId === o.id}
                              onClick={() => handleForceRelease(o)}
                              className="rounded-full border border-[#1E4D3B]/40 bg-white px-3 py-1 text-[11px] font-semibold text-[#1E4D3B] hover:bg-[#1E4D3B] hover:text-white"
                            >
                              Release Escrow
                            </button>
                          ) : (
                            <span className="text-[#9A8C7D]">Settled</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 3: STUDIOS */}
        {tab === "STUDIOS" && (
          <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {studios.map((s) => (
              <div
                key={s.id}
                className="flex flex-col justify-between rounded-3xl border border-[#E6DDD0] bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-lg font-semibold text-[#1F1915]">{s.name}</h3>
                    {s.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF6F2] px-2.5 py-0.5 text-[10px] font-semibold text-[#1E4D3B]">
                        <BadgeCheck className="h-3 w-3" />
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#6C6157]">
                    {s.city || "India"}
                    {s.category ? ` • ${s.category}` : ""}
                  </p>
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-[#FAF6F0] p-3 text-center">
                    <div>
                      <p className="text-sm font-bold text-[#1F1915]">{s.listingsCount}</p>
                      <p className="text-[10px] text-[#8C7B6B]">Crafts</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#1F1915]">{s.ordersCount}</p>
                      <p className="text-[10px] text-[#8C7B6B]">Orders</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#1E4D3B]">{formatINR(s.revenue)}</p>
                      <p className="text-[10px] text-[#8C7B6B]">Volume</p>
                    </div>
                  </div>
                </div>

                {WORKSPACE_ENDPOINTS.verifySeller && (
                  <button
                    type="button"
                    disabled={busyId === s.id}
                    onClick={() => handleVerifyStudio(s)}
                    className="mt-4 w-full rounded-full border border-[#DFD4C4] bg-white py-2 text-xs font-semibold text-[#1F1915] hover:border-[#1E4D3B]"
                  >
                    {s.verified ? "Revoke Verification" : "Approve & Verify Studio"}
                  </button>
                )}
              </div>
            ))}
          </section>
        )}

        {/* TAB 4: PROMO COUPONS */}
        {tab === "COUPONS" && (
          <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleCreateCoupon}
              className="rounded-3xl border border-[#E6DDD0] bg-white p-6 shadow-xs lg:col-span-5"
            >
              <h3 className="font-serif text-xl font-semibold text-[#1F1915]">
                Create Platform Coupon
              </h3>
              <p className="mt-1 text-xs text-[#6C6157]">
                Buyers can apply active promo codes during checkout on any standard craft order.
              </p>

              <div className="mt-4 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-[#5A4F45]">Coupon Code</label>
                  <input
                    type="text"
                    required
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="e.g., CRAFT15 or DIWALI250"
                    className="mt-1 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm font-semibold tracking-wide"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#5A4F45]">Discount Type</label>
                    <select
                      value={couponType}
                      onChange={(e) => setCouponType(e.target.value as "PERCENT" | "FLAT")}
                      className="mt-1 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm"
                    >
                      <option value="PERCENT">Percentage (%)</option>
                      <option value="FLAT">Flat INR (₹)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#5A4F45]">Value</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={couponValue}
                      onChange={(e) => setCouponValue(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5A4F45]">
                    Minimum Order Value (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={couponMinOrder}
                    onChange={(e) => setCouponMinOrder(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busyId === "NEW_COUPON" || !WORKSPACE_ENDPOINTS.createCoupon}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1F1915] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#B5492B] disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {WORKSPACE_ENDPOINTS.createCoupon
                    ? "Activate Promo Code"
                    : "No Coupon API Detected"}
                </button>
              </div>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {coupons.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#D8CBB8] bg-white/80 p-12 text-center">
                  <Tag className="mx-auto h-7 w-7 text-[#C4B5A3]" />
                  <p className="mt-2 font-serif text-lg font-medium text-[#1F1915]">
                    No active platform coupons
                  </p>
                  <p className="mt-1 text-xs text-[#6C6157]">
                    Create a launch or festive coupon on the left to test checkout discounts.
                  </p>
                </div>
              ) : (
                coupons.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-2xl border border-[#E6DDD0] bg-white p-4"
                  >
                    <div>
                      <span className="rounded-lg bg-[#FAF6F0] px-2.5 py-1 font-mono text-xs font-bold text-[#B5492B]">
                        {c.code}
                      </span>
                      <p className="mt-1.5 text-xs text-[#5A4F45]">
                        {c.discountType === "PERCENT"
                          ? `${c.discountValue}% off`
                          : `${formatINR(c.discountValue)} off`}
                        {c.minOrderValue ? ` • Min order ${formatINR(c.minOrderValue)}` : ""}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        c.isActive
                          ? "bg-[#EEF6F2] text-[#1E4D3B]"
                          : "bg-[#F3ECE2] text-[#6C6157]"
                      }`}
                    >
                      {c.isActive ? "Active" : "Paused"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
