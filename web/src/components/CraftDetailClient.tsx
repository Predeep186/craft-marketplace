"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
  Zap,
} from "lucide-react";
import {
  CraftProduct,
  formatINR,
  getCraftTitle,
  getDefaultCategoryImage,
  getStudioName,
  isCustomOrderItem,
  parsePrice,
  resolveCraftImage,
} from "@/lib/craft";
import { Navbar } from "./Navbar";

export function CraftDetailClient({ product }: { product: CraftProduct }) {
  const [imgSrc, setImgSrc] = useState(resolveCraftImage(product));
  const [quantity, setQuantity] = useState(1);
  const [pincode, setPincode] = useState("605001");
  const [couponCode, setCouponCode] = useState("");
  const [deliveryOption, setDeliveryOption] = useState<"STANDARD" | "EXPRESS">(
    product.expressEligible ? "EXPRESS" : "STANDARD"
  );
  const [expressMode, setExpressMode] = useState<"LOCAL_DELIVERY" | "STUDIO_PICKUP">(
    "LOCAL_DELIVERY"
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<{
    id: string;
    mode: string;
    total: number;
  } | null>(null);

  const title = getCraftTitle(product);
  const studio = getStudioName(product);
  const isCustom = isCustomOrderItem(product);
  const unitPrice = parsePrice(product.price);
  const availQty = Math.max(
    0,
    product.availableQuantity ?? product.totalQuantity ?? 10
  );
  const isOutOfStock = !isCustom && availQty <= 0;
  const maxQty = Math.max(1, availQty);
  const subtotal = unitPrice * quantity;

  useEffect(() => {
    fetch(`/api/products/${product.id}/view`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "BUYER", viewerId: "buyer_test_01" }),
    }).catch(() => {});
  }, [product.id]);

  const handlePlaceOrder = async () => {
    setErrorMsg(null);
    if (!pincode.trim() || pincode.trim().length < 6) {
      setErrorMsg("Please enter a valid 6-digit delivery pincode.");
      return;
    }

    setSubmitting(true);
    try {
      if (deliveryOption === "EXPRESS" && product.expressEligible) {
        const res = await fetch("/api/orders/express", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: product.id,
            quantity,
            expressFulfillmentMode: expressMode,
            buyerLat: 11.9416,
            buyerLng: 79.8083,
            buyerId: "buyer_test_01",
            deliveryPincode: pincode.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Could not place 24-Hr Express order.");
        }
        const createdId = String(data?.order?.id || data?.id || "EXPRESS");
        setOrderSuccess({
          id: createdId,
          mode:
            expressMode === "STUDIO_PICKUP"
              ? "24-Hr Express (Studio Pickup — 60m SLA)"
              : "24-Hr Express (Local Delivery — 60m SLA)",
          total: subtotal,
        });
      } else {
        const res = await fetch("/api/orders/direct", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: product.id,
            productName: title,
            sellerId: product.sellerId,
            sellerName: studio,
            unitPrice,
            quantity,
            deliveryPincode: pincode.trim(),
            buyerId: "buyer_test_01",
            couponCode: couponCode.trim() || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Could not place order.");
        }
        const createdId = String(data?.order?.id || data?.id || "ORDER");
        setOrderSuccess({
          id: createdId,
          mode: "Standard Escrow-Protected Delivery",
          total: subtotal,
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Order placement failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C6157] transition-colors hover:text-[#1F1915]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Collection
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-[#E6DDD0] bg-[#EFE7DC]">
              <img
                src={imgSrc}
                alt={title}
                onError={() => {
                  const fallback = getDefaultCategoryImage(product.category);
                  if (imgSrc !== fallback) setImgSrc(fallback);
                }}
                className="aspect-[4/4] w-full object-cover sm:aspect-[5/4]"
              />
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E6DDD0] bg-white p-4">
                <ShieldCheck className="h-4 w-4 text-[#1E4D3B]" />
                <p className="mt-2 text-xs font-semibold text-[#1F1915]">
                  Escrow Safeguard
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#6C6157]">
                  Payment releases to the studio only after safe delivery.
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6DDD0] bg-white p-4">
                <Camera className="h-4 w-4 text-[#B5492B]" />
                <p className="mt-2 text-xs font-semibold text-[#1F1915]">
                  Packing Proof Vault
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#6C6157]">
                  Pre-dispatch photo evidence protects both buyer and maker.
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6DDD0] bg-white p-4">
                <Clock className="h-4 w-4 text-[#1E4D3B]" />
                <p className="mt-2 text-xs font-semibold text-[#1F1915]">
                  Fair Return Mediation
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#6C6157]">
                  Raise return or remake claims with transparent evidence review.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-[#E6DDD0] bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C6157]">
                  <Store className="h-3.5 w-3.5 text-[#B5492B]" />
                  {studio}
                </span>
                {typeof product.sellerRating === "number" &&
                  product.sellerRating > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6F0] px-2.5 py-1 text-xs font-semibold text-[#1F1915]">
                      <Star className="h-3 w-3 fill-[#C88A2E] text-[#C88A2E]" />
                      {product.sellerRating.toFixed(1)}
                    </span>
                  )}
              </div>

              <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight text-[#1F1915]">
                {title}
              </h1>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#7D7063]">
                <span>{product.category}</span>
                {product.occasion && (
                  <>
                    <span>&bull;</span>
                    <span>{product.occasion}</span>
                  </>
                )}
              </div>

              <div className="mt-5 flex items-baseline gap-3 border-b border-[#F0E7DC] pb-5">
                {isCustom ? (
                  <span className="font-serif text-2xl font-semibold text-[#B5492B]">
                    Made to Order — Custom Quote
                  </span>
                ) : (
                  <>
                    <span className="text-3xl font-bold tracking-tight text-[#1F1915]">
                      {formatINR(unitPrice)}
                    </span>
                    {product.deal && (
                      <span className="rounded-full bg-[#FFF0EA] px-2.5 py-0.5 text-xs font-semibold text-[#B5492B]">
                        {product.deal}
                      </span>
                    )}
                  </>
                )}
              </div>

              {product.description && (
                <p className="mt-4 text-sm leading-relaxed text-[#5A4F45]">
                  {product.description}
                </p>
              )}

              {orderSuccess ? (
                <div className="mt-6 rounded-2xl border border-[#1E4D3B]/30 bg-[#EEF6F2] p-5">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1E4D3B]" />
                    <div>
                      <p className="font-semibold text-[#1E4D3B]">
                        Order Placed &amp; Protected in Escrow
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#2F5E4C]">
                        Reference #{orderSuccess.id.slice(-8)} &bull;{" "}
                        {orderSuccess.mode}
                      </p>
                      <p className="mt-2 text-sm font-semibold text-[#1F1915]">
                        Locked Amount: {formatINR(orderSuccess.total)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    <Link
                      href="/orders"
                      className="inline-flex w-full items-center justify-center rounded-full bg-[#1E4D3B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#173B2D]"
                    >
                      Track Order &amp; Escrow
                    </Link>
                    <Link
                      href="/"
                      className="inline-flex w-full items-center justify-center rounded-full border border-[#1E4D3B]/30 bg-white px-4 py-2 text-xs font-semibold text-[#1E4D3B] hover:bg-[#F4FAF7]"
                    >
                      Continue Exploring Crafts
                    </Link>
                  </div>
                </div>
              ) : isCustom ? (
                <div className="mt-6 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] p-5">
                  <p className="text-sm font-semibold text-[#1F1915]">
                    Commission directly with {studio}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#6C6157]">
                    This piece is handcrafted to order. Share your preferred
                    dimensions, engraving, or event date to receive a binding
                    quote.
                  </p>
                  <Link
                    href={`/custom?title=${encodeURIComponent(title)}&category=${encodeURIComponent(product.category)}&studio=${encodeURIComponent(studio)}`}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#B5492B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#93381F]"
                  >
                    <Sparkles className="h-4 w-4" />
                    Request Custom Quote
                  </Link>
                </div>
              ) : (
                <div className="mt-6 space-y-5">
                  {product.expressEligible && !isOutOfStock && (
                    <div>
                      <label className="text-xs font-semibold uppercase tracking-wider text-[#7D7063]">
                        Fulfillment Speed
                      </label>
                      <div className="mt-2 grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setDeliveryOption("EXPRESS")}
                          className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                            deliveryOption === "EXPRESS"
                              ? "border-[#1E4D3B] bg-[#EEF6F2]"
                              : "border-[#E6DDD0] bg-white hover:border-[#C7B8A5]"
                          }`}
                        >
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E4D3B]">
                            <Zap className="h-3.5 w-3.5" />
                            24-Hr Express
                          </span>
                          <span className="mt-0.5 text-[11px] text-[#5A4F45]">
                            60-min studio SLA
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeliveryOption("STANDARD")}
                          className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                            deliveryOption === "STANDARD"
                              ? "border-[#1F1915] bg-[#FAF6F0]"
                              : "border-[#E6DDD0] bg-white hover:border-[#C7B8A5]"
                          }`}
                        >
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F1915]">
                            <Truck className="h-3.5 w-3.5" />
                            Standard Courier
                          </span>
                          <span className="mt-0.5 text-[11px] text-[#5A4F45]">
                            Pan-India tracked
                          </span>
                        </button>
                      </div>

                      {deliveryOption === "EXPRESS" && (
                        <div className="mt-2.5 flex gap-2">
                          <button
                            type="button"
                            onClick={() => setExpressMode("LOCAL_DELIVERY")}
                            className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                              expressMode === "LOCAL_DELIVERY"
                                ? "border-[#1E4D3B] bg-[#1E4D3B] text-white"
                                : "border-[#DFD4C4] bg-white text-[#5A4F45]"
                            }`}
                          >
                            24-Hr Local Delivery
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpressMode("STUDIO_PICKUP")}
                            className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                              expressMode === "STUDIO_PICKUP"
                                ? "border-[#1E4D3B] bg-[#1E4D3B] text-white"
                                : "border-[#DFD4C4] bg-white text-[#5A4F45]"
                            }`}
                          >
                            Studio Pickup
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-[#5A4F45]">
                        Quantity ({availQty} left)
                      </label>
                      <div className="mt-1.5 flex h-11 items-center justify-between rounded-xl border border-[#DFD4C4] bg-[#FAF6F0] px-2">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="rounded-lg p-1.5 text-[#1F1915] hover:bg-white"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-sm font-semibold">{quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((q) => Math.min(maxQty, q + 1))
                          }
                          className="rounded-lg p-1.5 text-[#1F1915] hover:bg-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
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
                          onChange={(e) =>
                            setPincode(e.target.value.replace(/[^0-9]/g, ""))
                          }
                          placeholder="605001"
                          className="h-11 w-full rounded-xl border border-[#DFD4C4] bg-white pl-8 pr-3 text-sm font-medium text-[#1F1915] focus:border-[#B5492B] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {deliveryOption === "STANDARD" && (
                    <div>
                      <label className="text-xs font-semibold text-[#5A4F45]">
                        Promo Code (Optional)
                      </label>
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) =>
                          setCouponCode(e.target.value.toUpperCase())
                        }
                        placeholder="Enter studio or platform coupon"
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#DFD4C4] bg-white px-3 text-xs font-medium tracking-wide text-[#1F1915] focus:border-[#B5492B] focus:outline-none"
                      />
                    </div>
                  )}

                  {errorMsg && (
                    <p className="rounded-xl bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={isOutOfStock || submitting}
                    onClick={handlePlaceOrder}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#B5492B] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#93381F] disabled:cursor-not-allowed disabled:bg-[#C7B8A5]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {isOutOfStock
                      ? "Currently Sold Out"
                      : submitting
                      ? "Locking Escrow..."
                      : `Pay & Lock Escrow — ${formatINR(subtotal)}`}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
