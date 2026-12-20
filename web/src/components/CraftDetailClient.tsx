"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Gift,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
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
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftNote, setGiftNote] = useState("");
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
      const cleanGiftNote = giftNote.trim() || undefined;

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
            giftWrap,
            giftNote: cleanGiftNote,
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
            giftWrap,
            giftNote: cleanGiftNote,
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
    <div className="min-h-screen bg-[#FAF6F0] text-[#1F1915]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-[#6C6157] transition-colors hover:text-[#1F1915]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Collection
        </Link>

        <div className="mt-8 grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left: Editorial Photography */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-[3px] bg-[#EFE8DC]">
              <img
                src={imgSrc}
                alt={title}
                onError={() => {
                  const fallback = getDefaultCategoryImage(product.category);
                  if (imgSrc !== fallback) setImgSrc(fallback);
                }}
                className="aspect-[4/5] w-full object-cover sm:aspect-[5/5]"
              />
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#E6DDD0] pt-6 text-xs text-[#6C6157] sm:grid-cols-3">
              <div>
                <p className="font-medium uppercase tracking-[0.13em] text-[#1F1915]">
                  Escrow Safeguard
                </p>
                <p className="mt-1 leading-relaxed">
                  Payment releases to the studio only after safe delivery.
                </p>
              </div>
              <div>
                <p className="font-medium uppercase tracking-[0.13em] text-[#1F1915]">
                  Packing Proof Vault
                </p>
                <p className="mt-1 leading-relaxed">
                  Pre-dispatch photo evidence protects both buyer and maker.
                </p>
              </div>
              <div>
                <p className="font-medium uppercase tracking-[0.13em] text-[#1F1915]">
                  Fair Return Mediation
                </p>
                <p className="mt-1 leading-relaxed">
                  Transparent evidence review for any transit damage or return.
                </p>
              </div>
            </div>
          </div>

          {/* Right: Details & Gifting Checkout */}
          <div className="lg:col-span-5">
            <div className="border-t border-[#E6DDD0] pt-6 lg:border-t-0 lg:pt-0">
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-[#7D7063]">
                <span>{studio}</span>
                {typeof product.sellerRating === "number" &&
                  product.sellerRating > 0 && (
                    <span className="text-[#1F1915]">
                      ★ {product.sellerRating.toFixed(1)}
                    </span>
                  )}
              </div>

              <h1 className="mt-3 font-serif text-3xl font-normal leading-tight text-[#1F1915] sm:text-[34px]">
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

              <div className="mt-6 border-y border-[#E6DDD0] py-5">
                {isCustom ? (
                  <span className="font-serif text-2xl font-normal text-[#A64B2A]">
                    Made to Order — Custom Quote
                  </span>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-baseline gap-3">
                      <span className="text-2xl font-medium tracking-tight text-[#1F1915]">
                        {formatINR(unitPrice)}
                      </span>
                      {product.deal && (
                        <span className="text-xs font-medium uppercase tracking-[0.12em] text-[#A64B2A]">
                          {product.deal}
                        </span>
                      )}
                    </div>
                    {!isOutOfStock ? (
                      <p className="inline-flex items-center gap-2 text-xs font-medium text-[#1E4D3B]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#1E4D3B]" />
                        In stock &bull; Ships in 24 hrs
                      </p>
                    ) : (
                      <p className="text-xs text-[#8C7B6B]">Currently sold out</p>
                    )}
                  </div>
                )}
              </div>

              {product.description && (
                <p className="mt-5 text-sm leading-relaxed text-[#5A4F45]">
                  {product.description}
                </p>
              )}

              {orderSuccess ? (
                <div className="mt-7 border border-[#1E4D3B]/30 bg-[#EEF6F2] p-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1E4D3B]" />
                    <div>
                      <p className="font-serif text-lg text-[#1E4D3B]">
                        Order Placed &amp; Protected in Escrow
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#2F5E4C]">
                        Reference #{orderSuccess.id.slice(-8)} &bull;{" "}
                        {orderSuccess.mode}
                      </p>
                      <p className="mt-2 text-sm font-medium text-[#1F1915]">
                        Locked Amount: {formatINR(orderSuccess.total)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 flex flex-col gap-2.5">
                    <Link
                      href="/orders"
                      className="inline-flex w-full items-center justify-center rounded-[3px] bg-[#1E4D3B] px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-[#173B2D]"
                    >
                      Track Order &amp; Escrow
                    </Link>
                    <Link
                      href="/"
                      className="inline-flex w-full items-center justify-center rounded-[3px] border border-[#1E4D3B]/30 bg-white px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#1E4D3B] hover:bg-[#F4FAF7]"
                    >
                      Continue Exploring
                    </Link>
                  </div>
                </div>
              ) : isCustom ? (
                <div className="mt-7 border border-[#E6DDD0] bg-[#F3ECE2]/60 p-6">
                  <p className="font-serif text-lg text-[#1F1915]">
                    Commission directly with {studio}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6C6157]">
                    This piece is handcrafted to order. Share your preferred
                    dimensions, engraving, or event date to receive a binding
                    quote.
                  </p>
                  <Link
                    href={`/custom?title=${encodeURIComponent(title)}&category=${encodeURIComponent(product.category)}&studio=${encodeURIComponent(studio)}`}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-[3px] bg-[#A64B2A] px-5 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-[#FAF6F0] hover:bg-[#8C3B1E]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Request Custom Quote
                  </Link>
                </div>
              ) : (
                <div className="mt-7 space-y-6">
                  {product.expressEligible && !isOutOfStock && (
                    <div>
                      <label className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#7D7063]">
                        Fulfillment Speed
                      </label>
                      <div className="mt-2 grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setDeliveryOption("EXPRESS")}
                          className={`flex flex-col items-start rounded-[3px] border p-3 text-left transition-colors ${
                            deliveryOption === "EXPRESS"
                              ? "border-[#1E4D3B] bg-[#EEF6F2]"
                              : "border-[#E6DDD0] bg-transparent hover:border-[#C7B8A5]"
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E4D3B]">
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
                          className={`flex flex-col items-start rounded-[3px] border p-3 text-left transition-colors ${
                            deliveryOption === "STANDARD"
                              ? "border-[#1F1915] bg-[#F3ECE2]/60"
                              : "border-[#E6DDD0] bg-transparent hover:border-[#C7B8A5]"
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F1915]">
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
                            className={`flex-1 rounded-[3px] border px-3 py-2 text-xs font-medium transition-colors ${
                              expressMode === "LOCAL_DELIVERY"
                                ? "border-[#1E4D3B] bg-[#1E4D3B] text-white"
                                : "border-[#DFD4C4] bg-transparent text-[#5A4F45]"
                            }`}
                          >
                            24-Hr Local Delivery
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpressMode("STUDIO_PICKUP")}
                            className={`flex-1 rounded-[3px] border px-3 py-2 text-xs font-medium transition-colors ${
                              expressMode === "STUDIO_PICKUP"
                                ? "border-[#1E4D3B] bg-[#1E4D3B] text-white"
                                : "border-[#DFD4C4] bg-transparent text-[#5A4F45]"
                            }`}
                          >
                            Studio Pickup
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Quantity & Pincode */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#7D7063]">
                        Quantity ({availQty} left)
                      </label>
                      <div className="mt-2 flex h-11 items-center justify-between rounded-[3px] border border-[#DFD4C4] bg-transparent px-2">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="p-1.5 text-[#1F1915] hover:text-[#A64B2A]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-sm font-medium">{quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((q) => Math.min(maxQty, q + 1))
                          }
                          className="p-1.5 text-[#1F1915] hover:text-[#A64B2A]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#7D7063]">
                        Delivery Pincode
                      </label>
                      <div className="relative mt-2">
                        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C7B6B]" />
                        <input
                          type="text"
                          maxLength={6}
                          value={pincode}
                          onChange={(e) =>
                            setPincode(e.target.value.replace(/[^0-9]/g, ""))
                          }
                          placeholder="605001"
                          className="h-11 w-full rounded-[3px] border border-[#DFD4C4] bg-transparent pl-8 pr-3 text-sm font-medium text-[#1F1915] focus:border-[#1F1915] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Make it a Gift */}
                  <div className="rounded-[3px] border border-[#E6DDD0] bg-[#F3ECE2]/70 p-4">
                    <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.15em] text-[#1F1915]">
                      <Gift className="h-3.5 w-3.5 text-[#A64B2A]" />
                      Make it a Gift
                    </div>

                    <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-xs text-[#1F1915]">
                      <input
                        type="checkbox"
                        checked={giftWrap}
                        onChange={(e) => setGiftWrap(e.target.checked)}
                        className="h-4 w-4 accent-[#A64B2A]"
                      />
                      <span>Add complimentary gift wrapping</span>
                    </label>

                    <div className="mt-3">
                      <label className="block text-[11px] text-[#6C6157]">
                        Gift Note (Optional)
                      </label>
                      <textarea
                        rows={2}
                        maxLength={240}
                        value={giftNote}
                        onChange={(e) => setGiftNote(e.target.value)}
                        placeholder="Add a personal message—we'll include a printed card inside"
                        className="mt-1.5 w-full rounded-[3px] border border-[#DFD4C4] bg-[#FAF6F0] px-3 py-2 text-xs text-[#1F1915] placeholder:text-[#9A8C7D] focus:border-[#1F1915] focus:outline-none"
                      />
                    </div>
                  </div>

                  {deliveryOption === "STANDARD" && (
                    <div>
                      <label className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#7D7063]">
                        Promo Code (Optional)
                      </label>
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) =>
                          setCouponCode(e.target.value.toUpperCase())
                        }
                        placeholder="Enter studio or platform coupon"
                        className="mt-1.5 h-10 w-full rounded-[3px] border border-[#DFD4C4] bg-transparent px-3 text-xs font-medium tracking-wide text-[#1F1915] focus:border-[#1F1915] focus:outline-none"
                      />
                    </div>
                  )}

                  {errorMsg && (
                    <p className="border border-[#991B1B]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={isOutOfStock || submitting}
                    onClick={handlePlaceOrder}
                    className="flex w-full items-center justify-center gap-2 rounded-[3px] bg-[#A64B2A] px-6 py-4 text-xs font-medium uppercase tracking-[0.15em] text-[#FAF6F0] transition-colors hover:bg-[#8C3B1E] disabled:cursor-not-allowed disabled:bg-[#C7B8A5]"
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
