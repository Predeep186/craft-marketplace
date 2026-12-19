"use client";

import Link from "next/link";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Camera,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Zap,
} from "lucide-react";
import { CraftProduct, getCraftTitle, getStudioName } from "@/lib/craft";
import { CraftCard } from "./CraftCard";
import { Navbar } from "./Navbar";

export function StorefrontClient({
  initialProducts,
}: {
  initialProducts: CraftProduct[];
}) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [expressOnly, setExpressOnly] = useState(false);
  const [clearanceOnly, setClearanceOnly] = useState(false);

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
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (expressOnly && !item.expressEligible) return false;
      if (
        clearanceOnly &&
        !String(item.type || "").toLowerCase().includes("clearance") &&
        !item.deal
      ) {
        return false;
      }
      if (q) {
        const hay = `${getCraftTitle(item)} ${getStudioName(item)} ${item.category} ${item.occasion || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialProducts, search, selectedCategory, expressOnly, clearanceOnly]);

  const hasFilters =
    Boolean(search.trim()) ||
    selectedCategory !== "All" ||
    expressOnly ||
    clearanceOnly;

  const resetAll = () => {
    setSearch("");
    setSelectedCategory("All");
    setExpressOnly(false);
    setClearanceOnly(false);
  };

  const jumpToExpress = () => {
    setExpressOnly(true);
    setClearanceOnly(false);
    document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0]">
      <Navbar onSelectExpress={jumpToExpress} />

      <section className="border-b border-[#E6DDD0]/80 bg-gradient-to-b from-[#F5EDE2] to-[#FAF6F0]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#DFD2C1] bg-white/80 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#93381F]">
              <Sparkles className="h-3.5 w-3.5" />
              Direct from Indian Artisan Studios
            </p>
            <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.12] tracking-tight text-[#1F1915] sm:text-5xl lg:text-[54px]">
              Objects made by human hands, never a factory line.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[#5E5349] sm:text-lg">
              Stumble onto ready-to-ship heirloom crafts, book 24-hour local
              studio pickup, or commission a bespoke piece — with every rupee
              safeguarded in escrow until it arrives safely in your hands.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#collection"
                className="inline-flex items-center gap-2 rounded-full bg-[#B5492B] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#93381F]"
              >
                Explore the Collection
                <ArrowRight className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={jumpToExpress}
                className="inline-flex items-center gap-2 rounded-full border border-[#1E4D3B]/30 bg-white px-5 py-3 text-sm font-semibold text-[#1E4D3B] transition-colors hover:bg-[#ECF4F0]"
              >
                <Zap className="h-4 w-4" />
                24-Hr Local Express
              </button>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 border-t border-[#E6DDD0] pt-7 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1E4D3B]" />
              <div>
                <p className="text-sm font-semibold text-[#1F1915]">
                  Escrow-Protected Checkout
                </p>
                <p className="text-xs leading-relaxed text-[#6C6157]">
                  Funds stay protected until your craft is safely delivered or
                  handed over.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Camera className="mt-0.5 h-5 w-5 shrink-0 text-[#B5492B]" />
              <div>
                <p className="text-sm font-semibold text-[#1F1915]">
                  Pre-Dispatch Packing Proof
                </p>
                <p className="text-xs leading-relaxed text-[#6C6157]">
                  Artisans archive packing proof before dispatch for effortless
                  dispute clarity.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Zap className="mt-0.5 h-5 w-5 shrink-0 text-[#1E4D3B]" />
              <div>
                <p className="text-sm font-semibold text-[#1F1915]">
                  60-Min Express Acceptance SLA
                </p>
                <p className="text-xs leading-relaxed text-[#6C6157]">
                  Local studios confirm within 60 minutes or your payment
                  auto-refunds instantly.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main
        id="collection"
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#1F1915] sm:text-3xl">
              Curated Studio Finds
            </h2>
            <p className="mt-1 text-sm text-[#6C6157]">
              Showing {filtered.length} handcrafted{" "}
              {filtered.length === 1 ? "piece" : "pieces"}
            </p>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7B6B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brass, silk, pottery, studio..."
              className="w-full rounded-full border border-[#DFD4C4] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1F1915] placeholder:text-[#9A8C7D] focus:border-[#B5492B] focus:outline-none focus:ring-2 focus:ring-[#B5492B]/15"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-[#E6DDD0]/80 pb-6">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-[#1F1915] text-[#FAF6F0]"
                    : "border border-[#E2D8CA] bg-white text-[#5A4F45] hover:border-[#B5492B]/40 hover:text-[#1F1915]"
                }`}
              >
                {cat}
              </button>
            );
          })}

          <span className="mx-1 hidden h-4 w-px bg-[#DFD4C4] sm:inline-block" />

          <button
            type="button"
            onClick={() => setExpressOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              expressOnly
                ? "bg-[#1E4D3B] text-white"
                : "border border-[#1E4D3B]/30 bg-white text-[#1E4D3B] hover:bg-[#ECF4F0]"
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            24-Hr Express
          </button>

          <button
            type="button"
            onClick={() => setClearanceOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              clearanceOnly
                ? "bg-[#B5492B] text-white"
                : "border border-[#B5492B]/30 bg-white text-[#B5492B] hover:bg-[#FFF3EE]"
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            Studio Offers
          </button>

          {hasFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#6C6157] hover:text-[#B5492B]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-[#D8CBB8] bg-white/70 px-6 py-16 text-center">
            <p className="font-serif text-xl font-medium text-[#1F1915]">
              No matching crafts in stock right now
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#6C6157]">
              Try clearing your filters, or commission our artisan studios to
              craft a custom piece tailored to your occasion.
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="mt-6 rounded-full bg-[#1F1915] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#B5492B]"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((item) => (
              <CraftCard key={item.id} item={item} />
            ))}
          </div>
        )}

        <section
          id="bespoke"
          className="mt-20 overflow-hidden rounded-3xl border border-[#E2D6C5] bg-[#1F1915] px-6 py-12 text-[#FAF6F0] sm:px-12 sm:py-14"
        >
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E6A47E]">
                Bespoke Commissions
              </p>
              <h3 className="mt-3 font-serif text-3xl font-medium leading-tight">
                Have a specific wedding favor, engraving, or color story in mind?
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#CFC4B6]">
                Share your brief once and our Staggered Wave Engine routes it to
                top-rated nearby studios specializing in your craft — so you can
                compare genuine quotes before locking escrow.
              </p>
            </div>
            <div className="shrink-0">
              <Link
                href="/custom"
                className="inline-flex items-center gap-2 rounded-full bg-[#FAF6F0] px-6 py-3.5 text-sm font-semibold text-[#1F1915] transition-colors hover:bg-[#E6A47E]"
              >
                <Sparkles className="h-4 w-4 text-[#B5492B]" />
                Start a Bespoke Brief
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-12 border-t border-[#E6DDD0] bg-[#F5EFE6]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-8 text-xs text-[#6C6157] sm:flex-row sm:px-6 lg:px-8">
          <span className="font-serif text-base font-semibold text-[#1F1915]">
            Craftfully Yours
          </span>
          <span>
            Handcrafted with heart, protected by escrow &bull; Pilot Preview
          </span>
        </div>
      </footer>
    </div>
  );
}
