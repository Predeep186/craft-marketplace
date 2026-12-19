"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import {
  acceptArtisanQuote,
  createCustomBrief,
  fetchCustomRequests,
  NormalizedCustomRequest,
} from "@/lib/buyerApi";
import { formatINR } from "@/lib/craft";
import { Navbar } from "./Navbar";

const CATEGORIES = [
  "Metalcraft",
  "Pottery",
  "Textiles",
  "Jewelry",
  "Woodcraft",
  "Handicrafts",
];

const OCCASIONS = [
  "Wedding",
  "Housewarming",
  "Festival",
  "Corporate Gifting",
  "Anniversary",
  "Personal Heirloom",
];

function defaultDeadlineDate(): string {
  const d = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  return d.toISOString().split("T")[0];
}

export function CustomClient() {
  const { setRole } = useRole();
  const searchParams = useSearchParams();

  const [requests, setRequests] = useState<NormalizedCustomRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [acceptedBanner, setAcceptedBanner] = useState<string | null>(null);
  const [acceptingQuoteId, setAcceptingQuoteId] = useState<string | null>(null);

  // Brief Form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Metalcraft");
  const [occasion, setOccasion] = useState("Wedding");
  const [budget, setBudget] = useState("4500");
  const [quantity, setQuantity] = useState("1");
  const [deadline, setDeadline] = useState(defaultDeadlineDate());
  const [pincode, setPincode] = useState("605001");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setRole("BUYER");
  }, [setRole]);

  // Pre-fill if arriving from a bespoke craft detail page
  useEffect(() => {
    const qTitle = searchParams.get("title");
    const qCat = searchParams.get("category");
    const qStudio = searchParams.get("studio");
    if (qTitle) setTitle(`Custom ${qTitle}`);
    if (qCat && CATEGORIES.includes(qCat)) setCategory(qCat);
    if (qStudio) {
      setDescription(
        `Inspired by ${qStudio}'s listing. Looking to customize dimensions, finish, and engraving for my occasion.`
      );
    }
  }, [searchParams]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchCustomRequests();
      setRequests(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load bespoke briefs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Please describe what you want crafted.");
      return;
    }
    if (pincode.trim().length < 6) {
      setError("Please enter a valid 6-digit delivery pincode.");
      return;
    }

    setSubmitting(true);
    try {
      await createCustomBrief({
        title: title.trim(),
        category,
        occasion,
        description:
          description.trim() ||
          `Custom ${category.toLowerCase()} piece for ${occasion.toLowerCase()}.`,
        budget: Math.max(500, Number(budget) || 2500),
        quantity: Math.max(1, Number(quantity) || 1),
        deadline,
        pincode: pincode.trim(),
      });
      setToast("Brief broadcast! Wave 1 matched Indian studios have been notified.");
      setTimeout(() => setToast(null), 5000);
      setTitle("");
      setDescription("");
      await loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit bespoke brief.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptQuote = async (requestId: string, quoteId: string, studioName: string, price: number) => {
    setAcceptingQuoteId(quoteId);
    setError(null);
    try {
      await acceptArtisanQuote(requestId, quoteId);
      setAcceptedBanner(
        `Accepted quote from ${studioName} (${formatINR(price)}). Funds are locked safely in escrow.`
      );
      await loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not accept quote.");
    } finally {
      setAcceptingQuoteId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C6157] hover:text-[#1F1915]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Storefront
            </Link>
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#DFD2C1] bg-white px-3 py-1 text-[11px] font-semibold text-[#93381F]">
              <Sparkles className="h-3.5 w-3.5" />
              Staggered Wave Routing Engine
            </p>
            <h1 className="mt-3 font-serif text-3xl font-semibold text-[#1F1915] sm:text-4xl">
              Commission a Bespoke Craft
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#6C6157]">
              Share your brief once. We route it to verified artisan studios specializing in your
              craft in staggered quality waves — compare binding quotes and lock escrow when you
              find the right maker.
            </p>
          </div>

          <button
            type="button"
            onClick={loadRequests}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full border border-[#DFD4C4] bg-white px-4 py-2 text-xs font-semibold text-[#1F1915] hover:border-[#B5492B]/40 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Quotes
          </button>
        </div>

        {toast && (
          <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-[#1E4D3B]/30 bg-[#EEF6F2] px-4 py-3 text-sm font-medium text-[#1E4D3B]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {acceptedBanner && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1E4D3B]/30 bg-[#EEF6F2] px-5 py-4 text-sm text-[#1E4D3B]">
            <div className="flex items-center gap-2.5 font-medium">
              <ShieldCheck className="h-5 w-5 shrink-0" />
              <span>{acceptedBanner}</span>
            </div>
            <Link
              href="/orders"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1E4D3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163A2C]"
            >
              Track in My Orders
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {error && (
          <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-[#B5492B]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Structured Brief Form */}
          <section className="lg:col-span-5">
            <form
              onSubmit={handleBroadcast}
              className="rounded-3xl border border-[#E6DDD0] bg-white p-6 shadow-xs sm:p-7"
            >
              <h2 className="font-serif text-2xl font-semibold text-[#1F1915]">
                Share Your Brief
              </h2>
              <p className="mt-1 text-xs text-[#6C6157]">
                Artisans receive your exact specs and respond with fixed pricing &amp; lead time.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#5A4F45]">
                    What would you like crafted?
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Engraved Brass Urli Bowl or Custom Silk Saree"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DFD4C4] bg-white px-3.5 text-sm text-[#1F1915] placeholder:text-[#9A8C7D] focus:border-[#B5492B] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#5A4F45]">Craft Discipline</label>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                          category === cat
                            ? "bg-[#1F1915] text-[#FAF6F0]"
                            : "border border-[#E2D8CA] bg-[#FAF6F0]/60 text-[#5A4F45] hover:border-[#B5492B]/40"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#5A4F45]">Occasion</label>
                    <select
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm text-[#1F1915] focus:border-[#B5492B] focus:outline-none"
                    >
                      {OCCASIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#5A4F45]">Quantity</label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm text-[#1F1915] focus:border-[#B5492B] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#5A4F45]">
                      Target Budget (₹)
                    </label>
                    <input
                      type="number"
                      min={500}
                      step={100}
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-sm font-medium text-[#1F1915] focus:border-[#B5492B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#5A4F45]">
                      Delivery Pincode
                    </label>
                    <div className="relative mt-1.5">
                      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C7B6B]" />
                      <input
                        type="text"
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, ""))}
                        className="h-11 w-full rounded-xl border border-[#DFD4C4] bg-white pl-8 pr-3 text-sm text-[#1F1915] focus:border-[#B5492B] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#5A4F45]">
                    Needed By Date
                  </label>
                  <div className="relative mt-1.5">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C7B6B]" />
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[#DFD4C4] bg-white pl-9 pr-3 text-sm text-[#1F1915] focus:border-[#B5492B] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#5A4F45]">
                    Design Notes, Dimensions &amp; Engraving
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Share colors, dimensions, personalization text, or gift packaging notes..."
                    className="mt-1.5 w-full rounded-xl border border-[#DFD4C4] bg-white p-3.5 text-sm text-[#1F1915] placeholder:text-[#9A8C7D] focus:border-[#B5492B] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#B5492B] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#93381F] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Broadcasting to Studios..." : "Broadcast Brief to Artisan Studios"}
                </button>
              </div>
            </form>
          </section>

          {/* Right: Active Briefs & Studio Quotes */}
          <section className="lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#1F1915]">
                  My Bespoke Briefs &amp; Quotes
                </h2>
                <p className="text-xs text-[#6C6157]">
                  {requests.length} {requests.length === 1 ? "commission brief" : "commission briefs"}
                </p>
              </div>
            </div>

            {loading ? (
              <div className="mt-5 space-y-4">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-44 animate-pulse rounded-3xl border border-[#E6DDD0] bg-white/70"
                  />
                ))}
              </div>
            ) : requests.length === 0 ? (
              <div className="mt-5 rounded-3xl border border-dashed border-[#D8CBB8] bg-white/80 px-6 py-16 text-center">
                <Sparkles className="mx-auto h-8 w-8 text-[#C4B5A3]" />
                <p className="mt-3 font-serif text-xl font-medium text-[#1F1915]">
                  No bespoke briefs yet
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#6C6157]">
                  Fill out the brief on the left to broadcast your idea to verified Indian studios
                  and start comparing artisan quotes.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                {requests.map((req) => {
                  const isAccepted =
                    req.status.includes("ACCEPT") ||
                    req.status.includes("LOCK") ||
                    req.quotes.some((q) => q.status === "ACCEPTED");

                  return (
                    <article
                      key={req.id}
                      className="rounded-3xl border border-[#E6DDD0] bg-white p-6 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#FAF6F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#5A4F45]">
                              {req.category}
                            </span>
                            {req.occasion && (
                              <span className="text-xs text-[#8C7B6B]">{req.occasion}</span>
                            )}
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF6F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E4D3B]">
                              <Radio className="h-3 w-3" />
                              Wave {req.currentWave} Active
                            </span>
                          </div>

                          <h3 className="mt-2 font-serif text-xl font-semibold text-[#1F1915]">
                            {req.title}
                          </h3>
                        </div>

                        <div className="text-left sm:text-right">
                          <p className="text-base font-bold text-[#1F1915]">
                            Budget {formatINR(req.budget)}
                          </p>
                          <p className="text-xs text-[#6C6157]">
                            Qty {req.quantity}
                            {req.deadline ? ` • By ${req.deadline.slice(0, 10)}` : ""}
                          </p>
                        </div>
                      </div>

                      {req.description && (
                        <p className="mt-3 text-sm leading-relaxed text-[#5A4F45]">
                          {req.description}
                        </p>
                      )}

                      {/* Incoming Studio Quotes */}
                      <div className="mt-5 border-t border-[#F2EAE0] pt-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#8C7B6B]">
                          Incoming Studio Quotes ({req.quotes.length})
                        </p>

                        {req.quotes.length === 0 ? (
                          <div className="mt-3 flex items-center gap-2.5 rounded-2xl bg-[#FAF6F0] px-4 py-3 text-xs text-[#6C6157]">
                            <Clock className="h-4 w-4 shrink-0 text-[#B5492B]" />
                            <span>
                              Routed to Wave {req.currentWave} verified {req.category.toLowerCase()}{" "}
                              studios. Quotes will appear here as makers respond.
                            </span>
                          </div>
                        ) : (
                          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {req.quotes.map((q) => {
                              const quoteAccepted = q.status === "ACCEPTED";
                              return (
                                <div
                                  key={q.id}
                                  className={`flex flex-col justify-between rounded-2xl border p-4 ${
                                    quoteAccepted
                                      ? "border-[#1E4D3B] bg-[#F4FAF7]"
                                      : "border-[#E6DDD0] bg-[#FAF6F0]/60"
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F1915]">
                                        <Store className="h-3.5 w-3.5 text-[#B5492B]" />
                                        {q.studioName}
                                      </span>
                                      {typeof q.sellerRating === "number" && q.sellerRating > 0 && (
                                        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#5A4F45]">
                                          <Star className="h-3 w-3 fill-[#C88A2E] text-[#C88A2E]" />
                                          {q.sellerRating.toFixed(1)}
                                        </span>
                                      )}
                                    </div>

                                    <div className="mt-2 flex items-baseline gap-2">
                                      <span className="text-lg font-bold text-[#1F1915]">
                                        {formatINR(q.price)}
                                      </span>
                                      {q.estimatedDays && (
                                        <span className="text-xs text-[#6C6157]">
                                          &bull; {q.estimatedDays} days
                                        </span>
                                      )}
                                    </div>

                                    {q.notes && (
                                      <p className="mt-2 text-xs leading-relaxed text-[#5A4F45]">
                                        {q.notes}
                                      </p>
                                    )}
                                  </div>

                                  <div className="mt-4">
                                    {quoteAccepted ? (
                                      <Link
                                        href="/orders"
                                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1E4D3B] px-3 py-2 text-xs font-semibold text-white"
                                      >
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        Accepted — View in Orders
                                      </Link>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={isAccepted || acceptingQuoteId === q.id}
                                        onClick={() =>
                                          handleAcceptQuote(req.id, q.id, q.studioName, q.price)
                                        }
                                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1F1915] px-3 py-2 text-xs font-semibold text-[#FAF6F0] transition-colors hover:bg-[#B5492B] disabled:cursor-not-allowed disabled:opacity-45"
                                      >
                                        <ShieldCheck className="h-3.5 w-3.5" />
                                        {acceptingQuoteId === q.id
                                          ? "Locking Escrow..."
                                          : "Accept Quote & Lock Escrow"}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
