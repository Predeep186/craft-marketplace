export interface CraftProduct {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  category: string;
  occasion?: string;
  type?: string;
  price: string | number;
  deal?: string | null;
  imageUrl?: string | null;
  sellerId?: string;
  sellerName?: string;
  studioName?: string;
  sellerRating?: number;
  totalQuantity?: number;
  availableQuantity?: number;
  bookedPercent?: number;
  activeBookingsCount?: number;
  expressEligible?: boolean;
  viewCount?: number;
}

export function getCraftTitle(item: CraftProduct): string {
  return String(item.name || item.title || "Handcrafted Piece").trim();
}

export function getStudioName(item: CraftProduct): string {
  return String(item.studioName || item.sellerName || "Verified Artisan Studio").trim();
}

export function parsePrice(price: string | number | undefined): number {
  if (typeof price === "number") return Number.isFinite(price) ? price : 0;
  const cleaned = String(price || "").replace(/[^0-9.]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function isCustomOrderItem(item: CraftProduct): boolean {
  return (
    String(item.type || "").toLowerCase().includes("custom") ||
    parsePrice(item.price) <= 0
  );
}

export function getDefaultCategoryImage(category?: string): string {
  const c = String(category || "").toLowerCase();
  if (c.includes("jewel")) return "/defaults/jewelry.jpg";
  if (c.includes("pottery") || c.includes("ceramic") || c.includes("clay"))
    return "/defaults/pottery.jpg";
  if (c.includes("metal") || c.includes("brass")) return "/defaults/metalcraft.jpg";
  if (c.includes("textile") || c.includes("silk") || c.includes("fabric"))
    return "/defaults/textiles.jpg";
  if (c.includes("wood")) return "/defaults/woodcraft.jpg";
  return "/defaults/handicrafts.jpg";
}

export function resolveCraftImage(item: CraftProduct): string {
  const raw = String(item.imageUrl || "").trim();
  if (!raw) return getDefaultCategoryImage(item.category);
  if (raw.startsWith("http://localhost:5000/")) {
    return raw.replace("http://localhost:5000", "");
  }
  if (raw.startsWith("http://127.0.0.1:5000/")) {
    return raw.replace("http://127.0.0.1:5000", "");
  }
  return raw;
}

export function extractProductsList(payload: unknown): CraftProduct[] {
  if (Array.isArray(payload)) return payload as CraftProduct[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.products)) return obj.products as CraftProduct[];
    if (Array.isArray(obj.items)) return obj.items as CraftProduct[];
  }
  return [];
}
