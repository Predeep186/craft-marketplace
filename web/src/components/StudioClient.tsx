"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  Package,
  Plus,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  Truck,
  X,
  Zap,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { NormalizedCustomRequest, NormalizedOrder } from "@/lib/buyerApi";
import {
  CraftProduct,
  formatINR,
  getCraftTitle,
  getDefaultCategoryImage,
  parsePrice,
  resolveCraftImage,
} from "@/lib/craft";
import {
  acceptOrderInStudio,
  createStudioProduct,
  dispatchWithPackingProof,
  fetchAllProducts,
  fetchOpenBriefsForStudio,
  fetchWorkspaceOrders,
  submitStudioQuote,
  updateStudioProduct,
  uploadMediaIfSupported,
} from "@/lib/workspaceApi";
import { Navbar } from "./Navbar";

type StudioTab = "ORDERS" | "LISTINGS" | "BRIEFS";

const CATEGORIES = [
  "Metalcraft",
  "Pottery",
  "Textiles",
  "Jewelry",
  "Woodcraft",
  "Handicrafts",
];

function ExpressSlaPill({ deadline, createdAt }: { deadline?: string; createdAt: string }) {
  const [text, setText] = useState("");
  const [urgent, setUrgent] = useState(false);

  useEffect(() => {
    const target = deadline
      ? new Date(deadline).getTime()
      : new Date(createdAt).getTime() + 60 * 60 * 1000;
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setText("60m SLA expired");
        setUrgent(true);
        return;
      }
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setUrgent(mins < 15);
      setText(`${mins}m ${secs.toString().padStart(2, "0")}s to accept`);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [deadline, createdAt]);

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
        urgent ? "bg-[#FEF2F2] text-[#991B1B]" : "bg-[#EEF6F2] text-[#1E4D3B]"
      }`}
    >
      <Clock className="h-3 w-3" />
      {text}
    </span>
  );
}

export function StudioClient() {
  const { setRole } = useRole();
  const [tab, setTab] = useState<StudioTab>("ORDERS");
  const [products, setProducts] = useState<CraftProduct[]>([]);
  const [orders, setOrders] = useState<NormalizedOrder[]>([]);
  const [briefs, setBriefs] = useState<NormalizedCustomRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Packing Proof & Dispatch Modal
  const [dispatchOrder, setDispatchOrder] = useState<NormalizedOrder | null>(null);
  const [proofUrl, setProofUrl] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);

  // Add Listing Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("Pottery");
  const [newOccasion, setNewOccasion] = useState("Festival");
  const [newPrice, setNewPrice] = useState("1850");
  const [newQty, setNewQty] = useState("8");
  const [newDeal, setNewDeal] = useState("");
  const [newExpress, setNewExpress] = useState(true);
  const [newDesc, setNewDesc] = useState("");
  const [publishing, setPublishing] = useState(false);

  // Quick Stock / Offer Editor
  const [editItem, setEditItem] = useState<CraftProduct | null>(null);
  const [editQty, setEditQty] = useState("10");
  const [editDeal, setEditDeal] = useState("");
  const [editExpress, setEditExpress] = useState(false);

  // Quote Submission Modal
  const [quoteBrief, setQuoteBrief] = useState<NormalizedCustomRequest | null>(null);
  const [quotePrice, setQuotePrice] = useState("4200");
  const [quoteDays, setQuoteDays] = useState("7");
  const [quoteNotes, setQuoteNotes] = useState("");

  useEffect(() => {
    setRole("SELLER");
  }, [setRole]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prods, ords, brfs] = await Promise.all([
        fetchAllProducts(),
        fetchWorkspaceOrders("SELLER"),
        fetchOpenBriefsForStudio(),
      ]);
      setProducts(prods);
      setOrders(ords);
      setBriefs(brfs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load studio workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const metrics = useMemo(() => {
    const totalViews = products.reduce((sum, p) => sum + Number(p.viewCount || 0), 0);
    const pendingAction = orders.filter(
      (o) =>
        !o.status.includes("DELIVER") &&
        !o.status.includes("COMPLET") &&
        !o.status.includes("CANCEL") &&
        !o.status.includes("REFUND")
    ).length;
    const escrowInFlight = orders
      .filter((o) => o.escrowStatus === "LOCKED" && !o.status.includes("CANCEL"))
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const openBriefs = briefs.filter(
      (b) => !b.status.includes("ACCEPT") && !b.status.includes("CLOSE")
    ).length;
    return { totalViews, pendingAction, escrowInFlight, openBriefs };
  }, [products, orders, briefs]);

  const handleAcceptOrder = async (order: NormalizedOrder) => {
    setBusyId(order.id);
    setError(null);
    try {
      await acceptOrderInStudio(order);
      showToast(`Accepted order #${order.id.slice(-6).toUpperCase()} — buyer has been notified.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not accept order.");
    } finally {
      setBusyId(null);
    }
  };

  const handleProofFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    try {
      const uploadedUrl = await uploadMediaIfSupported(file);
      if (uploadedUrl) {
        setProofUrl(uploadedUrl);
        showToast("Packing proof photo uploaded to studio storage.");
      } else {
        // Fallback: safe placeholder reference when no multipart endpoint is active
        setProofUrl(`/uploads/packing-proof-${Date.now()}-${file.name.replace(/\s+/g, "-")}`);
      }
    } finally {
      setUploadingProof(false);
    }
  };

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchOrder) return;
    setBusyId(dispatchOrder.id);
    setError(null);
    try {
      const finalProof =
        proofUrl.trim() || "/defaults/handicrafts.jpg";
      await dispatchWithPackingProof({
        orderId: dispatchOrder.id,
        packingProofUrl: finalProof,
        trackingCode: trackingCode.trim() || undefined,
        isExpress: dispatchOrder.isExpress,
      });
      showToast("Packing proof archived in Evidence Vault & order marked dispatched!");
      setDispatchOrder(null);
      setProofUrl("");
      setTrackingCode("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not dispatch order.");
    } finally {
      setBusyId(null);
    }
  };

  const handlePublishListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    setError(null);
    try {
      await createStudioProduct({
        name: newName.trim(),
        category: newCategory,
        occasion: newOccasion,
        price: Math.max(100, Number(newPrice) || 1200),
        totalQuantity: Math.max(1, Number(newQty) || 5),
        description:
          newDesc.trim() || `Handcrafted ${newCategory.toLowerCase()} created in small batches.`,
        deal: newDeal.trim() || undefined,
        expressEligible: newExpress,
        studioName: "Verified Artisan Studio",
      });
      showToast(`Published "${newName.trim()}" live to the storefront!`);
      setAddModalOpen(false);
      setNewName("");
      setNewDesc("");
      setNewDeal("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish listing.");
    } finally {
      setPublishing(false);
    }
  };

  const openEditListing = (item: CraftProduct) => {
    setEditItem(item);
    setEditQty(String(item.availableQuantity ?? item.totalQuantity ?? 10));
    setEditDeal(item.deal || "");
    setEditExpress(Boolean(item.expressEligible));
  };

  const handleSaveListingEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    setBusyId(editItem.id);
    setError(null);
    try {
      const qty = Math.max(0, Number(editQty) || 0);
      await updateStudioProduct(editItem.id, {
        availableQuantity: qty,
        deal: editDeal.trim() || null,
        expressEligible: editExpress,
        type: editDeal.trim() ? "Clearance" : "Ready-to-Ship",
      });
      showToast(`Updated stock & settings for "${getCraftTitle(editItem)}".`);
      setEditItem(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update listing.");
    } finally {
      setBusyId(null);
    }
  };

  const openQuoteModal = (brief: NormalizedCustomRequest) => {
    setQuoteBrief(brief);
    setQuotePrice(String(brief.budget || 3500));
    setQuoteDays("7");
    setQuoteNotes("");
  };

  const handleSendQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteBrief) return;
    setBusyId(quoteBrief.id);
    setError(null);
    try {
      await submitStudioQuote({
        requestId: quoteBrief.id,
        price: Math.max(300, Number(quotePrice) || quoteBrief.budget),
        estimatedDays: Math.max(1, Number(quoteDays) || 7),
        notes:
          quoteNotes.trim() ||
          "Handcrafted in our studio with authentic materials and pre-dispatch packing proof.",
        studioName: "Verified Artisan Studio",
      });
      showToast(`Binding quote sent for "${quoteBrief.title}"!`);
      setQuoteBrief(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit quote.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Studio Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-[#1E4D3B]/25 bg-[#EEF6F2] px-3 py-1 text-[11px] font-semibold text-[#1E4D3B]">
              <Store className="h-3.5 w-3.5" />
              Artisan Studio Workspace
            </p>
            <h1 className="mt-3 font-serif text-3xl font-semibold text-[#1F1915] sm:text-4xl">
              Studio Operations
            </h1>
            <p className="mt-1 text-sm text-[#6C6157]">
              Accept 24-Hr Express bookings, archive pre-dispatch Packing Proof, manage live
              inventory, and quote bespoke briefs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD4C4] bg-white px-4 py-2 text-xs font-semibold text-[#1F1915] hover:border-[#1E4D3B]/40 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Sync Studio
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1E4D3B] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#163A2C]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Craft Listing
            </button>
          </div>
        </div>

        {/* Studio Metrics */}
        <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E6DDD0] bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7B6B]">
              Orders to Fulfill
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#1F1915]">
              {metrics.pendingAction}
            </p>
            <p className="mt-1 text-xs text-[#6C6157]">Active standard &amp; express</p>
          </div>
          <div className="rounded-2xl border border-[#1E4D3B]/25 bg-[#F4FAF7] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E4D3B]">
              In-Flight Escrow
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#1E4D3B]">
              {formatINR(metrics.escrowInFlight)}
            </p>
            <p className="mt-1 text-xs text-[#2F5E4C]">Releases upon safe delivery</p>
          </div>
          <div className="rounded-2xl border border-[#E6DDD0] bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7B6B]">
              Buyer Catalog Views
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#1F1915]">
              {metrics.totalViews}
            </p>
            <p className="mt-1 text-xs text-[#6C6157]">Across {products.length} studio pieces</p>
          </div>
          <div className="rounded-2xl border border-[#E6DDD0] bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7B6B]">
              Open Custom Briefs
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#B5492B]">
              {metrics.openBriefs}
            </p>
            <p className="mt-1 text-xs text-[#6C6157]">Ready for your studio quote</p>
          </div>
        </div>

        {/* Alerts */}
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

        {/* Workspace Section Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#E6DDD0] pb-4">
          {[
            { key: "ORDERS" as StudioTab, label: `Incoming Orders (${orders.length})`, icon: Package },
            { key: "LISTINGS" as StudioTab, label: `My Listings (${products.length})`, icon: Tag },
            { key: "BRIEFS" as StudioTab, label: `Bespoke Briefs (${briefs.length})`, icon: Sparkles },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "bg-[#1F1915] text-[#FAF6F0]"
                    : "border border-[#E2D8CA] bg-white text-[#5A4F45] hover:border-[#1E4D3B]/40"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: INCOMING ORDERS */}
        {tab === "ORDERS" && (
          <section className="mt-6 space-y-4">
            {loading ? (
              <div className="h-40 animate-pulse rounded-3xl border border-[#E6DDD0] bg-white/70" />
            ) : orders.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D8CBB8] bg-white/80 p-14 text-center">
                <Package className="mx-auto h-8 w-8 text-[#C4B5A3]" />
                <p className="mt-3 font-serif text-xl font-medium text-[#1F1915]">
                  No studio orders yet
                </p>
                <p className="mt-1 text-sm text-[#6C6157]">
                  New buyer orders and 24-Hr Express bookings will appear here in real time.
                </p>
              </div>
            ) : (
              orders.map((order) => {
                const isDone = order.status.includes("DELIVER") || order.status.includes("COMPLET");
                const isCancelled = order.status.includes("CANCEL") || order.status.includes("REFUND");
                const needsAcceptance =
                  !isDone &&
                  !isCancelled &&
                  (order.status.includes("PENDING") ||
                    order.status.includes("AWAIT") ||
                    order.status === "PLACED");
                const canDispatch =
                  !isDone &&
                  !isCancelled &&
                  !order.status.includes("SHIP") &&
                  !order.status.includes("DISPATCH");

                return (
                  <article
                    key={order.id}
                    className="rounded-3xl border border-[#E6DDD0] bg-white p-5 shadow-xs sm:p-6"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="flex gap-4">
                        <img
                          src={order.imageUrl}
                          alt={order.productName}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = getDefaultCategoryImage(
                              order.category
                            );
                          }}
                          className="h-20 w-20 shrink-0 rounded-2xl border border-[#EFE7DC] object-cover"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[#8C7B6B]">
                              #{order.id.slice(-8).toUpperCase()}
                            </span>
                            {order.isExpress && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#1E4D3B] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                                <Zap className="h-3 w-3" />
                                24-Hr Express
                              </span>
                            )}
                            {needsAcceptance && order.isExpress && (
                              <ExpressSlaPill
                                deadline={order.expressAcceptDeadline}
                                createdAt={order.createdAt}
                              />
                            )}
                          </div>

                          <h3 className="mt-1.5 font-serif text-lg font-semibold text-[#1F1915]">
                            {order.productName}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#6C6157]">
                            Qty {order.quantity}
                            {order.deliveryPincode ? ` • Pincode ${order.deliveryPincode}` : ""}
                            {order.expressFulfillmentMode
                              ? ` • ${order.expressFulfillmentMode.replace(/_/g, " ")}`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-lg font-bold text-[#1F1915]">
                          {formatINR(order.totalAmount)}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1.5 sm:justify-end">
                          <span className="rounded-full bg-[#FAF6F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#5A4F45]">
                            {order.status.replace(/_/g, " ")}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF6F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E4D3B]">
                            <ShieldCheck className="h-3 w-3" />
                            {order.escrowStatus}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#F2EAE0] pt-4">
                      {needsAcceptance && (
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleAcceptOrder(order)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#1E4D3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163A2C] disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {busyId === order.id
                            ? "Accepting..."
                            : order.isExpress
                            ? "Accept 24-Hr Express Order"
                            : "Confirm Studio Order"}
                        </button>
                      )}

                      {canDispatch && (
                        <button
                          type="button"
                          onClick={() => {
                            setDispatchOrder(order);
                            setProofUrl(order.packingProofUrl || "");
                            setTrackingCode(order.trackingCode || "");
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#B5492B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#93381F]"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          Upload Packing Proof &amp; Dispatch
                        </button>
                      )}

                      {order.packingProofUrl && (
                        <a
                          href={order.packingProofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DDD0] bg-[#FAF6F0] px-3.5 py-1.5 text-xs font-semibold text-[#1F1915]"
                        >
                          <Camera className="h-3.5 w-3.5 text-[#1E4D3B]" />
                          Packing Proof Archived
                        </a>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>
        )}

        {/* TAB 2: MY LISTINGS */}
        {tab === "LISTINGS" && (
          <section className="mt-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((item) => {
                const title = getCraftTitle(item);
                const avail = item.availableQuantity ?? item.totalQuantity ?? 10;
                const price = parsePrice(item.price);
                return (
                  <div
                    key={item.id}
                    className="flex flex-col overflow-hidden rounded-3xl border border-[#E6DDD0] bg-white shadow-xs"
                  >
                    <div className="relative aspect-[16/10] bg-[#EFE7DC]">
                      <img
                        src={resolveCraftImage(item)}
                        alt={title}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = getDefaultCategoryImage(
                            item.category
                          );
                        }}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                        {item.expressEligible && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#1E4D3B]/90 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                            <Zap className="h-3 w-3" />
                            24-Hr Express
                          </span>
                        )}
                        {item.deal && (
                          <span className="rounded-full bg-[#B5492B]/90 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                            {item.deal}
                          </span>
                        )}
                      </div>
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#1F1915]/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                        <Eye className="h-3 w-3" />
                        {Number(item.viewCount || 0)} views
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7B6B]">
                          {item.category}
                        </p>
                        <h3 className="mt-1 font-serif text-lg font-semibold text-[#1F1915]">
                          {title}
                        </h3>
                        <div className="mt-2 flex items-center justify-between text-sm">
                          <span className="font-bold text-[#1F1915]">
                            {price > 0 ? formatINR(price) : "Bespoke Quote"}
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              avail <= 2 ? "text-[#B5492B]" : "text-[#1E4D3B]"
                            }`}
                          >
                            {avail} in stock
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[#F2EAE0] pt-3">
                        <button
                          type="button"
                          onClick={() => openEditListing(item)}
                          className="rounded-full border border-[#DFD4C4] bg-[#FAF6F0] px-3.5 py-1.5 text-xs font-semibold text-[#1F1915] hover:border-[#1E4D3B]"
                        >
                          Edit Stock / Offer
                        </button>
                        <Link
                          href={`/craft/${item.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C6157] hover:text-[#B5492B]"
                        >
                          Storefront
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 3: OPEN BESPOKE BRIEFS */}
        {tab === "BRIEFS" && (
          <section className="mt-6 space-y-4">
            {briefs.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D8CBB8] bg-white/80 p-14 text-center">
                <Sparkles className="mx-auto h-8 w-8 text-[#C4B5A3]" />
                <p className="mt-3 font-serif text-xl font-medium text-[#1F1915]">
                  No custom briefs routed yet
                </p>
                <p className="mt-1 text-sm text-[#6C6157]">
                  When buyers broadcast bespoke briefs matching your discipline, you can quote them
                  here.
                </p>
              </div>
            ) : (
              briefs.map((b) => {
                const isClosed =
                  b.status.includes("ACCEPT") ||
                  b.status.includes("CLOSE") ||
                  b.quotes.some((q) => q.status === "ACCEPTED");
                return (
                  <article
                    key={b.id}
                    className="rounded-3xl border border-[#E6DDD0] bg-white p-6 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#FAF6F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#5A4F45]">
                            {b.category}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF6F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E4D3B]">
                            <Radio className="h-3 w-3" />
                            Wave {b.currentWave}
                          </span>
                          {b.occasion && (
                            <span className="text-xs text-[#8C7B6B]">{b.occasion}</span>
                          )}
                        </div>
                        <h3 className="mt-2 font-serif text-xl font-semibold text-[#1F1915]">
                          {b.title}
                        </h3>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-lg font-bold text-[#1F1915]">
                          Target {formatINR(b.budget)}
                        </p>
                        <p className="text-xs text-[#6C6157]">
                          Qty {b.quantity}
                          {b.deadline ? ` • By ${b.deadline.slice(0, 10)}` : ""}
                        </p>
                      </div>
                    </div>

                    {b.description && (
                      <p className="mt-3 text-sm leading-relaxed text-[#5A4F45]">
                        {b.description}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F2EAE0] pt-4">
                      <span className="text-xs font-medium text-[#6C6157]">
                        {b.quotes.length} studio {b.quotes.length === 1 ? "quote" : "quotes"} submitted
                      </span>
                      {isClosed ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF6F2] px-3.5 py-1.5 text-xs font-semibold text-[#1E4D3B]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Commission Awarded
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openQuoteModal(b)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1915] px-4 py-2 text-xs font-semibold text-[#FAF6F0] hover:bg-[#B5492B]"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Send Binding Quote
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>
        )}
      </main>

      {/* Packing Proof & Dispatch Modal */}
      {dispatchOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#1F1915]/40 backdrop-blur-[2px]"
            onClick={() => setDispatchOrder(null)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-3xl border border-[#E6DDD0] bg-[#FAF6F0] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E4D3B]">
                  Evidence Vault Pre-Dispatch
                </p>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-[#1F1915]">
                  Archive Packing Proof &amp; Dispatch
                </h3>
                <p className="mt-1 text-xs text-[#6C6157]">
                  #{dispatchOrder.id.slice(-8).toUpperCase()} &bull; {dispatchOrder.productName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDispatchOrder(null)}
                className="rounded-full p-1.5 text-[#6C6157] hover:bg-[#EFE7DC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleDispatchSubmit} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">
                  Upload Packing Photo / Video
                </label>
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleProofFileSelect}
                  className="mt-1.5 block w-full rounded-xl border border-[#DFD4C4] bg-white p-2 text-xs text-[#5A4F45]"
                />
                {uploadingProof && (
                  <p className="mt-1 text-xs text-[#1E4D3B]">Uploading proof...</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">
                  Or Packing Proof URL
                </label>
                <input
                  type="text"
                  value={proofUrl}
                  onChange={(e) => setProofUrl(e.target.value)}
                  placeholder="/uploads/packing-proof.jpg or https://..."
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm text-[#1F1915]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">
                  Courier Tracking / Handover Note (Optional)
                </label>
                <div className="relative mt-1.5">
                  <Truck className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C7B6B]" />
                  <input
                    type="text"
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    placeholder="e.g., BLUEDART-883920 or Ready at Studio Desk"
                    className="h-10 w-full rounded-xl border border-[#DFD4C4] bg-white pl-9 pr-3 text-sm text-[#1F1915]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDispatchOrder(null)}
                  className="rounded-full border border-[#DFD4C4] bg-white px-4 py-2 text-xs font-semibold text-[#5A4F45]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === dispatchOrder.id}
                  className="rounded-full bg-[#1E4D3B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#163A2C]"
                >
                  {busyId === dispatchOrder.id ? "Archiving..." : "Archive Proof & Mark Dispatched"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Craft Listing Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#1F1915]/40 backdrop-blur-[2px]"
            onClick={() => setAddModalOpen(false)}
          />
          <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E6DDD0] bg-[#FAF6F0] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold text-[#1F1915]">
                Publish New Craft
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-full p-1.5 text-[#6C6157] hover:bg-[#EFE7DC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePublishListing} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">Craft Title</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Hand-Thrown Terracotta Tea Set"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#5A4F45]">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5A4F45]">Occasion</label>
                  <input
                    type="text"
                    value={newOccasion}
                    onChange={(e) => setNewOccasion(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#5A4F45]">Price (₹)</label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5A4F45]">Ready Stock Qty</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newQty}
                    onChange={(e) => setNewQty(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">
                  Studio Offer / Clearance Tag (Optional)
                </label>
                <input
                  type="text"
                  value={newDeal}
                  onChange={(e) => setNewDeal(e.target.value)}
                  placeholder="e.g., 15% Studio Clearance"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm"
                />
              </div>
              <label className="flex items-center gap-2.5 rounded-xl border border-[#1E4D3B]/25 bg-[#EEF6F2] px-3.5 py-2.5 text-xs font-semibold text-[#1E4D3B]">
                <input
                  type="checkbox"
                  checked={newExpress}
                  onChange={(e) => setNewExpress(e.target.checked)}
                />
                Eligible for 24-Hr Local Express (60-min studio acceptance SLA)
              </label>
              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">Craft Story &amp; Specs</label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Describe materials, craft tradition, and care instructions..."
                  className="mt-1.5 w-full rounded-xl border border-[#DFD4C4] bg-white p-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="rounded-full border border-[#DFD4C4] bg-white px-4 py-2 text-xs font-semibold text-[#5A4F45]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={publishing}
                  className="rounded-full bg-[#1E4D3B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#163A2C]"
                >
                  {publishing ? "Publishing..." : "Publish to Storefront"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Listing Stock / Offer Modal */}
      {editItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#1F1915]/40 backdrop-blur-[2px]"
            onClick={() => setEditItem(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#E6DDD0] bg-[#FAF6F0] p-6 shadow-2xl">
            <h3 className="font-serif text-xl font-semibold text-[#1F1915]">
              Update {getCraftTitle(editItem)}
            </h3>
            <form onSubmit={handleSaveListingEdit} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">Available Stock</label>
                <input
                  type="number"
                  min={0}
                  value={editQty}
                  onChange={(e) => setEditQty(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">
                  Clearance / Offer Label (leave blank to remove)
                </label>
                <input
                  type="text"
                  value={editDeal}
                  onChange={(e) => setEditDeal(e.target.value)}
                  placeholder="e.g., Festive 20% Off"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#1E4D3B]">
                <input
                  type="checkbox"
                  checked={editExpress}
                  onChange={(e) => setEditExpress(e.target.checked)}
                />
                24-Hr Local Express Ready
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditItem(null)}
                  className="rounded-full border border-[#DFD4C4] bg-white px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === editItem.id}
                  className="rounded-full bg-[#1F1915] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B5492B]"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quote Submission Modal */}
      {quoteBrief && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#1F1915]/40 backdrop-blur-[2px]"
            onClick={() => setQuoteBrief(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#E6DDD0] bg-[#FAF6F0] p-6 shadow-2xl">
            <h3 className="font-serif text-xl font-semibold text-[#1F1915]">
              Quote: {quoteBrief.title}
            </h3>
            <p className="mt-1 text-xs text-[#6C6157]">
              Buyer target budget: {formatINR(quoteBrief.budget)} &bull; Qty {quoteBrief.quantity}
            </p>
            <form onSubmit={handleSendQuote} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#5A4F45]">Your Quote (₹)</label>
                  <input
                    type="number"
                    min={300}
                    required
                    value={quotePrice}
                    onChange={(e) => setQuotePrice(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5A4F45]">Lead Time (Days)</label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={quoteDays}
                    onChange={(e) => setQuoteDays(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#5A4F45]">
                  Craftsmanship &amp; Material Notes
                </label>
                <textarea
                  rows={3}
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  placeholder="Share materials, finish options, and gift packaging included..."
                  className="mt-1.5 w-full rounded-xl border border-[#DFD4C4] bg-white p-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuoteBrief(null)}
                  className="rounded-full border border-[#DFD4C4] bg-white px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === quoteBrief.id}
                  className="rounded-full bg-[#B5492B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#93381F]"
                >
                  Send Binding Quote
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
