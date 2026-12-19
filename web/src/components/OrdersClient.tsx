"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Package,
  RefreshCw,
  ShieldCheck,
  Store,
  Truck,
  X,
  Zap,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import {
  cancelBuyerOrder,
  confirmOrderDelivery,
  fetchBuyerOrders,
  NormalizedOrder,
  submitOrderClaim,
} from "@/lib/buyerApi";
import { formatINR, getDefaultCategoryImage } from "@/lib/craft";
import { Navbar } from "./Navbar";

type FilterTab = "ALL" | "ACTIVE" | "EXPRESS" | "DELIVERED" | "CLAIMS";

function getStepIndex(order: NormalizedOrder): number {
  const s = order.status;
  if (s.includes("DELIVER") || s.includes("COMPLET") || order.escrowStatus === "RELEASED") {
    return 4;
  }
  if (s.includes("SHIP") || s.includes("DISPATCH") || s.includes("READY") || s.includes("OUT_FOR")) {
    return 3;
  }
  if (s.includes("ACCEPT") || s.includes("CONFIRM") || s.includes("PACK") || s.includes("PROCESS")) {
    return 2;
  }
  return 1;
}

function formatStatusLabel(status: string): string {
  return status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ExpressCountdown({ deadline, createdAt }: { deadline?: string; createdAt: string }) {
  const [remaining, setRemaining] = useState<string>("");

  useEffect(() => {
    const targetMs = deadline
      ? new Date(deadline).getTime()
      : new Date(createdAt).getTime() + 60 * 60 * 1000;

    const tick = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        setRemaining("SLA window elapsed — auto-refund protection active");
        return;
      }
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setRemaining(`${mins}m ${secs.toString().padStart(2, "0")}s left for studio acceptance`);
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [deadline, createdAt]);

  return (
    <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#1E4D3B]/25 bg-[#EEF6F2] px-3.5 py-2 text-xs font-medium text-[#1E4D3B]">
      <Clock className="h-3.5 w-3.5 shrink-0" />
      <span>{remaining}</span>
    </div>
  );
}

export function OrdersClient() {
  const { setRole } = useRole();
  const [orders, setOrders] = useState<NormalizedOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<FilterTab>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Claim / Return Modal state
  const [claimOrder, setClaimOrder] = useState<NormalizedOrder | null>(null);
  const [claimReason, setClaimReason] = useState("Damaged in Transit");
  const [claimNotes, setClaimNotes] = useState("");
  const [claimEvidenceUrl, setClaimEvidenceUrl] = useState("");
  const [submittingClaim, setSubmittingClaim] = useState(false);

  useEffect(() => {
    setRole("BUYER");
  }, [setRole]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchBuyerOrders();
      setOrders(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const stats = useMemo(() => {
    let activeCount = 0;
    let escrowLockedTotal = 0;
    let completedCount = 0;

    for (const o of orders) {
      const isCancelled = o.status.includes("CANCEL") || o.status.includes("REFUND");
      const isDone = o.status.includes("DELIVER") || o.status.includes("COMPLET") || o.escrowStatus === "RELEASED";
      if (isDone) {
        completedCount += 1;
      } else if (!isCancelled) {
        activeCount += 1;
        escrowLockedTotal += o.totalAmount;
      }
    }
    return { activeCount, escrowLockedTotal, completedCount };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const isDone = o.status.includes("DELIVER") || o.status.includes("COMPLET");
      const isCancelled = o.status.includes("CANCEL") || o.status.includes("REFUND");
      const hasClaim = Boolean(o.returnStatus) || o.status.includes("RETURN") || o.status.includes("DISPUTE");

      if (tab === "ACTIVE") return !isDone && !isCancelled;
      if (tab === "EXPRESS") return o.isExpress;
      if (tab === "DELIVERED") return isDone;
      if (tab === "CLAIMS") return hasClaim;
      return true;
    });
  }, [orders, tab]);

  const handleConfirmDelivery = async (order: NormalizedOrder) => {
    setBusyId(order.id);
    setError(null);
    try {
      await confirmOrderDelivery(order.id);
      showToast(`Delivery confirmed! Escrow for "${order.productName}" released to ${order.studioName}.`);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to confirm delivery.");
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (order: NormalizedOrder) => {
    setBusyId(order.id);
    setError(null);
    try {
      await cancelBuyerOrder(order.id);
      showToast(`Order #${order.id.slice(-6)} cancelled and escrow refund initiated.`);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel order.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimOrder) return;
    setSubmittingClaim(true);
    setError(null);
    try {
      await submitOrderClaim({
        orderId: claimOrder.id,
        reason: claimReason,
        notes: claimNotes.trim() || claimReason,
        evidenceUrl: claimEvidenceUrl.trim() || undefined,
      });
      showToast("Return / remake claim logged in the Evidence Vault. Escrow payout is paused for review.");
      setClaimOrder(null);
      setClaimNotes("");
      setClaimEvidenceUrl("");
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit claim.");
    } finally {
      setSubmittingClaim(false);
    }
  };

  const tabs: { key: FilterTab; label: string }[] = [
    { key: "ALL", label: `All (${orders.length})` },
    { key: "ACTIVE", label: `In Progress (${stats.activeCount})` },
    { key: "EXPRESS", label: "24-Hr Express" },
    { key: "DELIVERED", label: "Delivered" },
    { key: "CLAIMS", label: "Returns & Claims" },
  ];

  return (
    <div className="min-h-screen bg-[#FAF6F0]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C6157] hover:text-[#1F1915]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Storefront
            </Link>
            <h1 className="mt-3 font-serif text-3xl font-semibold text-[#1F1915] sm:text-4xl">
              My Orders &amp; Escrow
            </h1>
            <p className="mt-1.5 text-sm text-[#6C6157]">
              Every rupee remains protected in escrow until your craft arrives safely in your hands.
            </p>
          </div>

          <button
            type="button"
            onClick={loadOrders}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full border border-[#DFD4C4] bg-white px-4 py-2 text-xs font-semibold text-[#1F1915] transition-colors hover:border-[#B5492B]/40 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Orders
          </button>
        </div>

        {/* Summary Metrics */}
        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E6DDD0] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8C7B6B]">
              In-Progress Orders
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#1F1915]">
              {stats.activeCount}
            </p>
            <p className="mt-1 text-xs text-[#6C6157]">Awaiting studio dispatch or handover</p>
          </div>
          <div className="rounded-2xl border border-[#1E4D3B]/25 bg-[#F4FAF7] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1E4D3B]">
              Protected in Escrow
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#1E4D3B]">
              {formatINR(stats.escrowLockedTotal)}
            </p>
            <p className="mt-1 text-xs text-[#2F5E4C]">Released only after delivery confirmation</p>
          </div>
          <div className="rounded-2xl border border-[#E6DDD0] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8C7B6B]">
              Completed &amp; Released
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#1F1915]">
              {stats.completedCount}
            </p>
            <p className="mt-1 text-xs text-[#6C6157]">Safely delivered heirloom pieces</p>
          </div>
        </div>

        {/* Toast & Error Alerts */}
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

        {/* Filter Pills */}
        <div className="mt-7 flex flex-wrap gap-2 border-b border-[#E6DDD0] pb-4">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                tab === t.key
                  ? "bg-[#1F1915] text-[#FAF6F0]"
                  : "border border-[#E2D8CA] bg-white text-[#5A4F45] hover:border-[#B5492B]/40"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="mt-8 space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-3xl border border-[#E6DDD0] bg-white/70"
              />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-[#D8CBB8] bg-white/80 px-6 py-16 text-center">
            <Package className="mx-auto h-9 w-9 text-[#C4B5A3]" />
            <h2 className="mt-4 font-serif text-xl font-medium text-[#1F1915]">
              {orders.length === 0 ? "No orders placed yet" : "No orders match this filter"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#6C6157]">
              {orders.length === 0
                ? "Explore curated crafts or commission a bespoke piece — your escrow-protected orders will appear here."
                : "Switch tabs to view your other active or completed craft orders."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/"
                className="rounded-full bg-[#B5492B] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#93381F]"
              >
                Explore Crafts
              </Link>
              <Link
                href="/custom"
                className="rounded-full border border-[#DFD4C4] bg-white px-5 py-2.5 text-xs font-semibold text-[#1F1915] hover:border-[#B5492B]/40"
              >
                Start a Bespoke Brief
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {filteredOrders.map((order) => {
              const step = getStepIndex(order);
              const isCancelled = order.status.includes("CANCEL") || order.status.includes("REFUND");
              const isDelivered = step === 4;
              const isAwaitingExpress =
                order.isExpress &&
                (order.status.includes("PENDING") ||
                  order.status.includes("AWAIT") ||
                  order.status === "PLACED");
              const canConfirm = !isCancelled && !isDelivered;
              const canCancel =
                !isCancelled &&
                !isDelivered &&
                (order.status.includes("PENDING") ||
                  order.status.includes("AWAIT") ||
                  order.status === "PLACED");

              return (
                <article
                  key={order.id}
                  className="overflow-hidden rounded-3xl border border-[#E6DDD0] bg-white shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row">
                    {/* Craft Image */}
                    <div className="h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-[#EFE7DC] bg-[#F3ECE2]">
                      <img
                        src={order.imageUrl}
                        alt={order.productName}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = getDefaultCategoryImage(
                            order.category
                          );
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    {/* Core Order Details */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[#8C7B6B]">
                              #{order.id.slice(-8).toUpperCase()}
                            </span>
                            <span className="text-xs text-[#C4B5A3]">&bull;</span>
                            <span className="text-xs text-[#6C6157]">
                              {formatDate(order.createdAt)}
                            </span>
                            {order.isExpress && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#1E4D3B] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                                <Zap className="h-3 w-3" />
                                {order.expressFulfillmentMode === "STUDIO_PICKUP"
                                  ? "24-Hr Studio Pickup"
                                  : "24-Hr Local Express"}
                              </span>
                            )}
                          </div>

                          <h2 className="mt-1.5 font-serif text-xl font-semibold text-[#1F1915]">
                            {order.productName}
                          </h2>

                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#6C6157]">
                            <span className="inline-flex items-center gap-1 font-medium">
                              <Store className="h-3.5 w-3.5 text-[#B5492B]" />
                              {order.studioName}
                            </span>
                            <span>Qty: {order.quantity}</span>
                            {order.deliveryPincode && (
                              <span>Pincode: {order.deliveryPincode}</span>
                            )}
                          </div>
                        </div>

                        <div className="text-left sm:text-right">
                          <p className="text-xl font-bold tracking-tight text-[#1F1915]">
                            {formatINR(order.totalAmount)}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5 sm:justify-end">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                isCancelled
                                  ? "bg-[#F3ECE2] text-[#6C6157]"
                                  : isDelivered
                                  ? "bg-[#EEF6F2] text-[#1E4D3B]"
                                  : "bg-[#FFF3EE] text-[#B5492B]"
                              }`}
                            >
                              {formatStatusLabel(order.status)}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#1E4D3B]/25 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#1E4D3B]">
                              <ShieldCheck className="h-3 w-3" />
                              Escrow {formatStatusLabel(order.escrowStatus)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* 60-Min SLA Timer for pending Express orders */}
                      {isAwaitingExpress && (
                        <ExpressCountdown
                          deadline={order.expressAcceptDeadline}
                          createdAt={order.createdAt}
                        />
                      )}

                      {/* 4-Step Escrow Progress Bar */}
                      {!isCancelled && (
                        <div className="mt-5 grid grid-cols-4 gap-2">
                          {[
                            { n: 1, label: "Escrow Locked" },
                            { n: 2, label: "Studio Confirmed" },
                            { n: 3, label: order.isExpress ? "Ready / Out" : "Dispatched" },
                            { n: 4, label: "Delivered" },
                          ].map((st) => {
                            const reached = step >= st.n;
                            return (
                              <div key={st.n}>
                                <div
                                  className={`h-1.5 rounded-full transition-colors ${
                                    reached ? "bg-[#1E4D3B]" : "bg-[#EAE2D6]"
                                  }`}
                                />
                                <p
                                  className={`mt-1.5 text-[11px] font-medium ${
                                    reached ? "text-[#1F1915]" : "text-[#9A8C7D]"
                                  }`}
                                >
                                  {st.label}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Packing Proof Vault / Tracking / Return Info */}
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        {order.packingProofUrl && (
                          <a
                            href={order.packingProofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DDD0] bg-[#FAF6F0] px-3 py-1.5 text-xs font-semibold text-[#1F1915] hover:border-[#B5492B]/40"
                          >
                            <Camera className="h-3.5 w-3.5 text-[#B5492B]" />
                            View Pre-Dispatch Packing Proof
                            <ExternalLink className="h-3 w-3 opacity-70" />
                          </a>
                        )}
                        {order.trackingCode && (
                          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAF6F0] px-3 py-1.5 text-xs font-medium text-[#5A4F45]">
                            <Truck className="h-3.5 w-3.5 text-[#1E4D3B]" />
                            Tracking: {order.trackingCode}
                          </span>
                        )}
                        {order.returnStatus && (
                          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#991B1B]">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Claim: {formatStatusLabel(order.returnStatus)}
                            {order.returnReason ? ` (${order.returnReason})` : ""}
                          </span>
                        )}
                      </div>

                      {/* Buyer Actions */}
                      <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#F2EAE0] pt-4">
                        {canConfirm && (
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => handleConfirmDelivery(order)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#1E4D3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#163A2C] disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {busyId === order.id
                              ? "Releasing Escrow..."
                              : "Confirm Delivery & Release Escrow"}
                          </button>
                        )}

                        {!isCancelled && !order.returnStatus && (
                          <button
                            type="button"
                            onClick={() => setClaimOrder(order)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD4C4] bg-white px-4 py-2 text-xs font-semibold text-[#5A4F45] transition-colors hover:border-[#B5492B]/50 hover:text-[#B5492B]"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Raise Return / Remake Claim
                          </button>
                        )}

                        {canCancel && (
                          <button
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => handleCancel(order)}
                            className="ml-auto text-xs font-semibold text-[#7D7063] hover:text-[#991B1B]"
                          >
                            Cancel Order
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Evidence Vault Return / Remake Modal */}
      {claimOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#1F1915]/40 backdrop-blur-[2px]"
            onClick={() => setClaimOrder(null)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-3xl border border-[#E6DDD0] bg-[#FAF6F0] p-6 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B5492B]">
                  Evidence Vault Mediation
                </p>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-[#1F1915]">
                  Raise Return or Remake Claim
                </h3>
                <p className="mt-1 text-xs text-[#6C6157]">
                  Order #{claimOrder.id.slice(-8).toUpperCase()} &bull; {claimOrder.productName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClaimOrder(null)}
                className="rounded-full p-1.5 text-[#6C6157] hover:bg-[#EFE7DC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitClaim} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">Issue Category</label>
                <select
                  value={claimReason}
                  onChange={(e) => setClaimReason(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm text-[#1F1915] focus:border-[#B5492B] focus:outline-none"
                >
                  <option value="Damaged in Transit">Damaged in Transit</option>
                  <option value="Different from Listing">Significantly Different from Photos</option>
                  <option value="Request Remake">Request Artisan Remake / Adjustment</option>
                  <option value="Missing Item">Missing Item or Incomplete Quantity</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">
                  What happened?
                </label>
                <textarea
                  required
                  rows={3}
                  value={claimNotes}
                  onChange={(e) => setClaimNotes(e.target.value)}
                  placeholder="Describe the issue clearly so our mediation team can compare with the studio's pre-dispatch Packing Proof..."
                  className="mt-1.5 w-full rounded-xl border border-[#DFD4C4] bg-white p-3 text-sm text-[#1F1915] placeholder:text-[#9A8C7D] focus:border-[#B5492B] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">
                  Unboxing Photo / Video Link (Optional)
                </label>
                <input
                  type="url"
                  value={claimEvidenceUrl}
                  onChange={(e) => setClaimEvidenceUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm text-[#1F1915] focus:border-[#B5492B] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setClaimOrder(null)}
                  className="rounded-full border border-[#DFD4C4] bg-white px-4 py-2 text-xs font-semibold text-[#5A4F45]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingClaim}
                  className="rounded-full bg-[#B5492B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#93381F] disabled:opacity-60"
                >
                  {submittingClaim ? "Submitting..." : "Pause Escrow & Submit Claim"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
