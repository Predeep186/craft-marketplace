"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, RotateCcw, Search } from "lucide-react";
import {
  CraftProduct,
  getCraftTitle,
  getStudioName,
  isCustomOrderItem,
  parsePrice,
} from "@/lib/craft";
import { CraftCard } from "./CraftCard";
import { Navbar } from "./Navbar";

type QuickFilter =
  | "ALL"
  | "HOUSEWARMING"
  | "WEDDING"
  | "UNDER_1500"
  | "UNDER_3000"
  | "READY_TO_SHIP";

const QUICK_FILTERS: { id: QuickFilter; label: string }[] = [
  { id: "ALL", label: "All Gifts" },
  { id: "HOUSEWARMING", label: "Housewarming" },
  { id: "WEDDING", label: "Wedding" },
  { id: "UNDER_1500", label: "Under ₹1,500" },
  { id: "UNDER_3000", label: "Under ₹3,000" },
  { id: "READY_TO_SHIP", label: "Ready to Ship" },
];

export function StorefrontClient({
  initialProducts,
}: {
  initialProducts: CraftProduct[];
}) {
  const [search, setSearch] = useState("");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("ALL");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = useMemo(() => {
    const set = new Set<string>();
    initialProducts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ["All", ...Array.from(set)];
  }, [initialProducts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialProducts.filter((item) => {
      const numericPrice = parsePrice(item.price);
      const availQty = Math.max(
        0,
        item.availableQuantity ?? item.totalQuantity ?? 10
      );
      const isCustom = isCustomOrderItem(item);
      const hayOccasion = `${item.occasion || ""} ${getCraftTitle(item)} ${
        item.category || ""
      }`.toLowerCase();

      if (quickFilter === "HOUSEWARMING" && !hayOccasion.includes("housewarming") && !hayOccasion.includes("home") && !hayOccasion.includes("decor")) {
        return false;
      }
      if (quickFilter === "WEDDING" && !hayOccasion.includes("wedding") && !hayOccasion.includes("bridal") && !hayOccasion.includes("festive")) {
        return false;
      }
      if (quickFilter === "UNDER_1500" && (isCustom || numericPrice > 1500)) {
        return false;
      }
      if (quickFilter === "UNDER_3000" && (isCustom || numericPrice > 3000)) {
        return false;
      }
      if (quickFilter === "READY_TO_SHIP" && (isCustom || availQty <= 0)) {
        return false;
      }

      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }

      if (q) {
        const hay = `${getCraftTitle(item)} ${getStudioName(item)} ${
          item.category
        } ${item.occasion || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialProducts, search, quickFilter, selectedCategory]);

  const hasFilters =
    Boolean(search.trim()) ||
    quickFilter !== "ALL" ||
    selectedCategory !== "All";

  const resetAll = () => {
    setSearch("");
    setQuickFilter("ALL");
    setSelectedCategory("All");
  };

  const jumpToReady = () => {
    setQuickFilter("READY_TO_SHIP");
    setSelectedCategory("All");
    document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1F1915]">
      <Navbar onSelectExpress={jumpToReady} />

      {/* Editorial Hero */}
      <section className="border-b border-[#E6DDD0]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#93381F]">
              Curated Indian Gifting &bull; Direct from the Maker
            </p>
            <h1 className="mt-5 font-serif text-4xl font-normal leading-[1.12] tracking-[-0.02em] text-[#1F1915] sm:text-5xl lg:text-[56px]">
              Thoughtful, ready-to-ship gifts—shaped by human hands.
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-[#6C6157] sm:text-base">
              Skip the generic gift hampers. Every piece here is handcrafted in
              small batches by verified Indian artisans, gift-wrapped on
              request, and protected in escrow until it arrives safely.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-5">
              <a
                href="#collection"
                className="inline-flex items-center gap-2.5 rounded-[3px] bg-[#A64B2A] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-[#FAF6F0] transition-colors hover:bg-[#8C3B1E]"
              >
                Shop Gifts
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={jumpToReady}
                className="border-b border-[#1F1915]/40 pb-1 text-xs font-medium uppercase tracking-[0.14em] text-[#1F1915] transition-colors hover:border-[#A64B2A] hover:text-[#A64B2A]"
              >
                Ships in 24 Hours
              </button>
            </div>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 border-t border-[#E6DDD0] pt-7 text-xs text-[#6C6157] sm:grid-cols-3">
            <div>
              <p className="font-medium uppercase tracking-[0.14em] text-[#1F1915]">
                In Stock &bull; 24-Hr Dispatch
              </p>
              <p className="mt-1 leading-relaxed">
                Ready-to-ship pieces leave the artisan&apos;s bench within 24
                hours—no weeks of waiting.
              </p>
            </div>
            <div>
              <p className="font-medium uppercase tracking-[0.14em] text-[#1F1915]">
                Complimentary Gift Note
              </p>
              <p className="mt-1 leading-relaxed">
                Add a personal message at checkout and we&apos;ll tuck a printed
                card inside the box.
              </p>
            </div>
            <div>
              <p className="font-medium uppercase tracking-[0.14em] text-[#1F1915]">
                Escrow-Protected
              </p>
              <p className="mt-1 leading-relaxed">
                Your payment stays safeguarded until the gift arrives intact in
                your hands.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Collection & Occasion/Budget Navigation */}
      <main
        id="collection"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#7D7063]">
              Shop by Occasion &amp; Budget
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-normal text-[#1F1915]">
              Ready-to-Gift Finds
            </h2>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7B6B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brass, pottery, housewarming..."
              className="w-full border-b border-[#D8CBB8] bg-transparent py-2 pl-6 pr-2 text-sm text-[#1F1915] placeholder:text-[#9A8C7D] focus:border-[#1F1915] focus:outline-none"
            />
          </div>
        </div>

        {/* Primary Occasion & Budget Bar */}
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-[#E6DDD0] pb-4">
          {QUICK_FILTERS.map((f) => {
            const active = quickFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setQuickFilter(f.id)}
                className={`pb-1 text-xs font-medium uppercase tracking-[0.13em] transition-colors ${
                  active
                    ? "border-b-2 border-[#A64B2A] text-[#1F1915]"
                    : "text-[#6C6157] hover:text-[#1F1915]"
                }`}
              >
                {f.label}
              </button>
            );
          })}

          {hasFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="ml-auto inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#6C6157] hover:text-[#A64B2A]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>

        {/* Quiet Secondary Craft Category Strip */}
        {categories.length > 2 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#7D7063]">
            <span className="mr-1 text-[11px] uppercase tracking-[0.14em]">
              Craft:
            </span>
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-[3px] px-2.5 py-1 transition-colors ${
                    active
                      ? "bg-[#EFE8DC] font-medium text-[#1F1915]"
                      : "hover:text-[#1F1915]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
            <span className="ml-auto text-[11px] text-[#8C7B6B]">
              {filtered.length} {filtered.length === 1 ? "piece" : "pieces"}
            </span>
          </div>
        )}

        {/* Borderless Editorial Grid */}
        {filtered.length === 0 ? (
          <div className="mt-14 border border-[#E6DDD0] bg-[#F3ECE2]/50 px-6 py-16 text-center">
            <p className="font-serif text-2xl font-normal text-[#1F1915]">
              No matching gifts in stock right now
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#6C6157]">
              Try clearing your filters, or commission an artisan directly for a
              custom gift.
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="mt-6 rounded-[3px] bg-[#1F1915] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#FAF6F0] hover:bg-[#A64B2A]"
            >
              View All Gifts
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-8 sm:gap-y-14 lg:grid-cols-3">
            {filtered.map((item) => (
              <CraftCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {/* Quiet Editorial Bespoke Strip */}
        <section
          id="bespoke"
          className="mt-24 border-y border-[#E6DDD0] bg-[#F3ECE2]/70 px-6 py-14 sm:px-12"
        >
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#93381F]">
                Bespoke Gifting
              </p>
              <h3 className="mt-2.5 font-serif text-3xl font-normal leading-snug text-[#1F1915]">
                Planning wedding favours, monograms, or a custom colour story?
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#6C6157]">
                Share your brief once and we&apos;ll route it directly to
                verified artisan studios specializing in your craft—compare
                real quotes before locking escrow.
              </p>
            </div>
            <div className="shrink-0">
              <Link
                href="/custom"
                className="inline-flex items-center gap-2 rounded-[3px] border border-[#1F1915] bg-[#1F1915] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-[#FAF6F0] transition-colors hover:bg-[#A64B2A] hover:border-[#A64B2A]"
              >
                Start a Bespoke Brief
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-12 border-t border-[#E6DDD0]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-8 text-xs text-[#6C6157] sm:flex-row sm:px-6 lg:px-8">
          <span className="font-serif text-base text-[#1F1915]">
            Craftfully Yours
          </span>
          <span className="tracking-wide">
            Handcrafted in India &bull; Protected by Escrow
          </span>
        </div>
      </footer>
    </div>
  );
}
