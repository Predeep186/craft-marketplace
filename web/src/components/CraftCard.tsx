"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Star, Tag, Zap } from "lucide-react";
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

export function CraftCard({ item }: { item: CraftProduct }) {
  const [imgSrc, setImgSrc] = useState(resolveCraftImage(item));
  const title = getCraftTitle(item);
  const studio = getStudioName(item);
  const isCustom = isCustomOrderItem(item);
  const numericPrice = parsePrice(item.price);
  const availQty = Math.max(0, item.availableQuantity ?? item.totalQuantity ?? 10);
  const totalQty = Math.max(1, item.totalQuantity ?? 10, availQty);
  const bookedPct =
    item.bookedPercent ?? Math.round(((totalQty - availQty) / totalQty) * 100);
  const isOutOfStock = !isCustom && availQty <= 0;
  const isLowStock = !isCustom && !isOutOfStock && (availQty <= 3 || bookedPct >= 75);
  const isClearance =
    String(item.type || "").toLowerCase().includes("clearance") ||
    Boolean(item.deal);

  return (
    <Link
      href={`/craft/${item.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#E6DDD0]/80 bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D5C6B3] hover:shadow-[0_14px_34px_-16px_rgba(31,25,21,0.18)]"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#EFE7DC]">
        <img
          src={imgSrc}
          alt={title}
          onError={() => {
            const fallback = getDefaultCategoryImage(item.category);
            if (imgSrc !== fallback) setImgSrc(fallback);
          }}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {item.expressEligible && !isOutOfStock && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1E4D3B]/92 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              <Zap className="h-3 w-3" />
              24-Hr Express
            </span>
          )}
          {isClearance && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#B5492B]/92 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              <Tag className="h-3 w-3" />
              {item.deal || "Studio Offer"}
            </span>
          )}
        </div>

        {isOutOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#1F1915]/45 backdrop-blur-[1px]">
            <span className="rounded-full bg-white px-3.5 py-1 text-xs font-semibold tracking-wide text-[#1F1915]">
              Sold Out
            </span>
          </div>
        )}

        {isLowStock && (
          <span className="absolute bottom-3 left-3 rounded-full bg-[#FAF6F0]/95 px-2.5 py-1 text-[11px] font-semibold text-[#93381F] shadow-sm">
            Only {availQty} left
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#7D7063]">
            <span className="truncate font-medium">{studio}</span>
            {typeof item.sellerRating === "number" && item.sellerRating > 0 && (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[#5A4F45]">
                <Star className="h-3 w-3 fill-[#C88A2E] text-[#C88A2E]" />
                {item.sellerRating.toFixed(1)}
              </span>
            )}
          </div>

          <h3 className="mt-1.5 line-clamp-2 font-serif text-[17px] font-medium leading-snug text-[#1F1915] transition-colors group-hover:text-[#B5492B]">
            {title}
          </h3>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#F2EAE0] pt-3">
          {isCustom ? (
            <span className="text-sm font-semibold text-[#B5492B]">
              Bespoke Quote
            </span>
          ) : (
            <span className="text-base font-semibold tracking-tight text-[#1F1915]">
              {formatINR(numericPrice)}
            </span>
          )}

          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6C6157] transition-colors group-hover:text-[#1F1915]">
            {isCustom ? "Commission" : "View"}
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
