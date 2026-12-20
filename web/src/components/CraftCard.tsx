"use client";

import Link from "next/link";
import { useState } from "react";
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

  return (
    <Link href={`/craft/${item.id}`} className="group flex flex-col">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[3px] bg-[#EFE8DC]">
        <img
          src={imgSrc}
          alt={title}
          onError={() => {
            const fallback = getDefaultCategoryImage(item.category);
            if (imgSrc !== fallback) setImgSrc(fallback);
          }}
          className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] ${
            isOutOfStock ? "opacity-60 grayscale-[30%]" : ""
          }`}
        />

        {isOutOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#1F1915]/25">
            <span className="border border-[#FAF6F0]/80 bg-[#FAF6F0]/95 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#1F1915]">
              Sold Out
            </span>
          </div>
        )}

        {!isOutOfStock && isLowStock && (
          <span className="absolute left-3 top-3 bg-[#FAF6F0]/92 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#93381F]">
            {availQty === 1 ? "1 of 1" : `Only ${availQty} left`}
          </span>
        )}
      </div>

      <div className="mt-3.5 flex flex-1 flex-col justify-between">
        <div>
          <p className="truncate text-[11px] font-medium uppercase tracking-[0.14em] text-[#7D7063]">
            {studio}
          </p>
          <h3 className="mt-1 line-clamp-2 font-serif text-[18px] font-normal leading-snug text-[#1F1915] transition-colors group-hover:text-[#B5492B]">
            {title}
          </h3>
        </div>

        <div className="mt-2.5 flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2">
            {isCustom ? (
              <span className="text-sm font-medium text-[#B5492B]">
                Bespoke Quote
              </span>
            ) : (
              <span className="text-[15px] font-medium tracking-tight text-[#1F1915]">
                {formatINR(numericPrice)}
              </span>
            )}
          </div>

          {!isCustom && !isOutOfStock && (
            <p className="inline-flex items-center gap-1.5 text-[12px] text-[#1E4D3B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1E4D3B]" />
              In stock &bull; Ships in 24 hrs
            </p>
          )}
          {!isCustom && isOutOfStock && (
            <p className="text-[12px] text-[#8C7B6B]">Currently sold out</p>
          )}
          {isCustom && (
            <p className="text-[12px] text-[#6C6157]">Made to order by artisan</p>
          )}
        </div>
      </div>
    </Link>
  );
}
