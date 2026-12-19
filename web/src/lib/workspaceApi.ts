import { WORKSPACE_ENDPOINTS } from "./workspaceEndpoints";
import { getActiveUserId, getAuthHeaders } from "./authCache";
import { CraftProduct, extractProductsList } from "./craft";
import {
  fillPathParams,
  normalizeCustomRequest,
  NormalizedCustomRequest,
  NormalizedOrder,
  normalizeOrder,
} from "./buyerApi";

export const DEFAULT_SELLER_ID = "seller_test_01";

export interface StudioProfile {
  id: string;
  name: string;
  city?: string;
  category?: string;
  rating?: number;
  verified: boolean;
  listingsCount: number;
  ordersCount: number;
  revenue: number;
}

export interface PlatformCoupon {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  minOrderValue?: number;
  isActive: boolean;
  usageCount?: number;
}

async function fetchJsonSafe(url: string, init?: RequestInit) {
  const mergedHeaders = getAuthHeaders((init?.headers as Record<string, string>) || {});
  const res = await fetch(url, { ...init, headers: mergedHeaders });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }
  return { ok: res.ok, status: res.status, data };
}

function asArray(payload: unknown, keys: string[]): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const k of keys) {
      if (Array.isArray(obj[k])) return obj[k] as Record<string, unknown>[];
    }
  }
  return [];
}

function extractError(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (obj.error) return String(obj.error);
    if (obj.message) return String(obj.message);
  }
  return fallback;
}

// --- Products / Studio Listings ---
export async function fetchAllProducts(): Promise<CraftProduct[]> {
  const res = await fetchJsonSafe(WORKSPACE_ENDPOINTS.listProducts.path, { cache: "no-store" });
  if (!res.ok) return [];
  return extractProductsList(res.data);
}

export async function createStudioProduct(input: {
  name: string;
  category: string;
  occasion: string;
  price: number;
  totalQuantity: number;
  description: string;
  deal?: string;
  expressEligible: boolean;
  imageUrl?: string;
  studioName: string;
}): Promise<void> {
  const ep = WORKSPACE_ENDPOINTS.createProduct;
  const res = await fetchJsonSafe(ep.path, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: input.name,
      title: input.name,
      category: input.category,
      occasion: input.occasion,
      type: input.deal ? "Clearance" : "Ready-to-Ship",
      price: input.price,
      totalQuantity: input.totalQuantity,
      availableQuantity: input.totalQuantity,
      description: input.description,
      deal: input.deal || null,
      expressEligible: input.expressEligible,
      imageUrl: input.imageUrl || null,
      sellerId: getActiveUserId("seller_test_01"),
      sellerName: input.studioName,
      studioName: input.studioName,
    }),
  });
  if (!res.ok) throw new Error(extractError(res.data, "Could not publish new craft listing."));
}

export async function updateStudioProduct(
  id: string,
  patch: {
    price?: number;
    availableQuantity?: number;
    totalQuantity?: number;
    deal?: string | null;
    expressEligible?: boolean;
    type?: string;
  }
): Promise<void> {
  const ep = WORKSPACE_ENDPOINTS.updateProduct;
  const url = fillPathParams(ep.path, { id });
  const res = await fetchJsonSafe(url, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error(extractError(res.data, "Could not update listing."));
}

// --- Orders (Seller & Admin views) ---
export async function fetchWorkspaceOrders(role: "SELLER" | "ADMIN"): Promise<NormalizedOrder[]> {
  const basePath = WORKSPACE_ENDPOINTS.listAllOrders.path;
  const qUrl =
    role === "SELLER"
      ? `${basePath}?role=SELLER&sellerId=${getActiveUserId("seller_test_01")}`
      : `${basePath}?role=ADMIN`;

  let res = await fetchJsonSafe(qUrl, { cache: "no-store" });
  let list = res.ok ? asArray(res.data, ["orders", "data", "items"]) : [];
  if (list.length === 0) {
    res = await fetchJsonSafe(basePath, { cache: "no-store" });
    if (res.ok) list = asArray(res.data, ["orders", "data", "items"]);
  }
  return list
    .map(normalizeOrder)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function acceptOrderInStudio(order: NormalizedOrder): Promise<void> {
  const ep = order.isExpress
    ? WORKSPACE_ENDPOINTS.acceptExpressOrder
    : WORKSPACE_ENDPOINTS.updateOrderStatus;
  const url = fillPathParams(ep.path, { id: order.id, orderId: order.id });
  const res = await fetchJsonSafe(url, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      orderId: order.id,
      sellerId: getActiveUserId("seller_test_01"),
      status: "CONFIRMED",
      action: "ACCEPT",
      accepted: true,
    }),
  });
  if (!res.ok) throw new Error(extractError(res.data, "Could not accept order."));
}

export async function uploadMediaIfSupported(file: File): Promise<string | null> {
  const ep = WORKSPACE_ENDPOINTS.uploadFile;
  if (!ep) return null;
  const form = new FormData();
  form.append("file", file);
  form.append("image", file);
  const res = await fetch(ep.path, { method: ep.method, body: form });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const url = data.url || data.imageUrl || data.fileUrl || data.path;
  return url ? String(url) : null;
}

export async function dispatchWithPackingProof(input: {
  orderId: string;
  packingProofUrl: string;
  trackingCode?: string;
  isExpress?: boolean;
}): Promise<void> {
  const ep = WORKSPACE_ENDPOINTS.uploadPackingProof;
  const url = fillPathParams(ep.path, { id: input.orderId, orderId: input.orderId });
  const res = await fetchJsonSafe(url, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      orderId: input.orderId,
      sellerId: getActiveUserId("seller_test_01"),
      packingProofUrl: input.packingProofUrl,
      packingPhotoUrl: input.packingProofUrl,
      evidenceUrl: input.packingProofUrl,
      trackingNumber: input.trackingCode || undefined,
      trackingCode: input.trackingCode || undefined,
      status: input.isExpress ? "READY_FOR_HANDOVER" : "SHIPPED",
    }),
  });
  if (!res.ok) {
    // Fallback to status endpoint if proof route rejected payload
    const stEp = WORKSPACE_ENDPOINTS.updateOrderStatus;
    if (stEp.path !== ep.path) {
      const stUrl = fillPathParams(stEp.path, { id: input.orderId, orderId: input.orderId });
      const res2 = await fetchJsonSafe(stUrl, {
        method: stEp.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: input.isExpress ? "READY_FOR_HANDOVER" : "SHIPPED",
          packingProofUrl: input.packingProofUrl,
          trackingNumber: input.trackingCode || undefined,
        }),
      });
      if (res2.ok) return;
    }
    throw new Error(extractError(res.data, "Could not archive packing proof & dispatch order."));
  }
}

// --- Custom Briefs & Seller Quotes ---
export async function fetchOpenBriefsForStudio(): Promise<NormalizedCustomRequest[]> {
  const basePath = WORKSPACE_ENDPOINTS.listCustomRequests.path;
  let res = await fetchJsonSafe(`${basePath}?role=SELLER&sellerId=${getActiveUserId("seller_test_01")}`, {
    cache: "no-store",
  });
  let list = res.ok
    ? asArray(res.data, ["requests", "customRequests", "customOrders", "items", "data"])
    : [];
  if (list.length === 0) {
    res = await fetchJsonSafe(basePath, { cache: "no-store" });
    if (res.ok) {
      list = asArray(res.data, ["requests", "customRequests", "customOrders", "items", "data"]);
    }
  }
  return list
    .map(normalizeCustomRequest)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function submitStudioQuote(input: {
  requestId: string;
  price: number;
  estimatedDays: number;
  notes: string;
  studioName: string;
}): Promise<void> {
  const ep = WORKSPACE_ENDPOINTS.submitQuote;
  const url = fillPathParams(ep.path, { id: input.requestId, requestId: input.requestId });
  const res = await fetchJsonSafe(url, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      requestId: input.requestId,
      customRequestId: input.requestId,
      sellerId: getActiveUserId("seller_test_01"),
      sellerName: input.studioName,
      studioName: input.studioName,
      price: input.price,
      quotedPrice: input.price,
      amount: input.price,
      estimatedDays: input.estimatedDays,
      turnaroundDays: input.estimatedDays,
      deliveryDays: input.estimatedDays,
      notes: input.notes,
      message: input.notes,
    }),
  });
  if (!res.ok) throw new Error(extractError(res.data, "Could not send studio quote."));
}

// --- Admin: Mediation, Escrow, Studios, Coupons ---
export async function resolveDisputeAsAdmin(input: {
  orderId: string;
  decision: "APPROVE_REFUND" | "APPROVE_REMAKE" | "REJECT_RELEASE";
  adminNotes: string;
}): Promise<void> {
  const ep = WORKSPACE_ENDPOINTS.resolveReturn;
  const url = fillPathParams(ep.path, { id: input.orderId, orderId: input.orderId });
  const mappedStatus =
    input.decision === "APPROVE_REFUND"
      ? "REFUNDED"
      : input.decision === "APPROVE_REMAKE"
      ? "REMAKE_APPROVED"
      : "DELIVERED";

  const res = await fetchJsonSafe(url, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      orderId: input.orderId,
      decision: input.decision,
      resolution: input.decision,
      action: input.decision,
      status: mappedStatus,
      adminNotes: input.adminNotes,
      notes: input.adminNotes,
      role: "ADMIN",
    }),
  });
  if (!res.ok) throw new Error(extractError(res.data, "Could not apply mediation decision."));
}

export async function adminForceReleaseEscrow(orderId: string): Promise<void> {
  const ep = WORKSPACE_ENDPOINTS.adminReleaseEscrow;
  const url = fillPathParams(ep.path, { id: orderId, orderId });
  const res = await fetchJsonSafe(url, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      orderId,
      role: "ADMIN",
      status: "DELIVERED",
      escrowStatus: "RELEASED",
      confirmDelivery: true,
    }),
  });
  if (!res.ok) throw new Error(extractError(res.data, "Could not release escrow."));
}

export async function fetchAdminSellers(
  products: CraftProduct[],
  orders: NormalizedOrder[]
): Promise<StudioProfile[]> {
  if (WORKSPACE_ENDPOINTS.listSellers) {
    const res = await fetchJsonSafe(WORKSPACE_ENDPOINTS.listSellers.path, { cache: "no-store" });
    if (res.ok) {
      const rows = asArray(res.data, ["sellers", "artisans", "studios", "data"]);
      if (rows.length > 0) {
        return rows.map((r) => {
          const id = String(r.id || r._id || r.sellerId || r.name || "studio");
          const name = String(r.studioName || r.name || "Artisan Studio");
          const matchingProducts = products.filter(
            (p) => p.sellerId === id || p.studioName === name || p.sellerName === name
          );
          const matchingOrders = orders.filter((o) => o.studioName === name);
          return {
            id,
            name,
            city: r.city ? String(r.city) : r.location ? String(r.location) : "India",
            category: r.category ? String(r.category) : r.craftSpecialty ? String(r.craftSpecialty) : undefined,
            rating: typeof r.rating === "number" ? r.rating : undefined,
            verified: Boolean(r.verified ?? r.isVerified ?? r.kycVerified ?? true),
            listingsCount: matchingProducts.length,
            ordersCount: matchingOrders.length,
            revenue: matchingOrders.reduce((acc, o) => acc + o.totalAmount, 0),
          };
        });
      }
    }
  }

  // Derive studios cleanly from active catalog & orders if no dedicated sellers table endpoint
  const map = new Map<string, StudioProfile>();
  for (const p of products) {
    const name = String(p.studioName || p.sellerName || "Verified Artisan Studio");
    const id = String(p.sellerId || name);
    const existing = map.get(name) || {
      id,
      name,
      city: "Puducherry & Pan-India",
      category: p.category,
      rating: p.sellerRating,
      verified: true,
      listingsCount: 0,
      ordersCount: 0,
      revenue: 0,
    };
    existing.listingsCount += 1;
    map.set(name, existing);
  }
  for (const o of orders) {
    const name = o.studioName || "Verified Artisan Studio";
    const existing = map.get(name) || {
      id: name,
      name,
      city: "India",
      verified: true,
      listingsCount: 0,
      ordersCount: 0,
      revenue: 0,
    };
    existing.ordersCount += 1;
    if (!o.status.includes("CANCEL") && !o.status.includes("REFUND")) {
      existing.revenue += o.totalAmount;
    }
    map.set(name, existing);
  }
  return Array.from(map.values());
}

export async function toggleSellerVerification(sellerId: string, verified: boolean): Promise<void> {
  if (!WORKSPACE_ENDPOINTS.verifySeller) {
    throw new Error("Seller verification toggle endpoint is not configured on this backend.");
  }
  const ep = WORKSPACE_ENDPOINTS.verifySeller;
  const url = fillPathParams(ep.path, { id: sellerId, sellerId });
  const res = await fetchJsonSafe(url, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ verified, isVerified: verified, kycVerified: verified }),
  });
  if (!res.ok) throw new Error(extractError(res.data, "Could not update verification status."));
}

export async function fetchCoupons(): Promise<PlatformCoupon[]> {
  if (!WORKSPACE_ENDPOINTS.listCoupons) return [];
  const res = await fetchJsonSafe(WORKSPACE_ENDPOINTS.listCoupons.path, { cache: "no-store" });
  if (!res.ok) return [];
  const rows = asArray(res.data, ["coupons", "promos", "data"]);
  return rows.map((r) => ({
    id: String(r.id || r._id || r.code),
    code: String(r.code || "PROMO").toUpperCase(),
    discountType: String(r.discountType || r.type || "PERCENT").toUpperCase(),
    discountValue: Number(r.discountValue ?? r.value ?? r.discountPercent ?? r.amount ?? 10),
    minOrderValue: Number(r.minOrderValue ?? r.minOrder ?? 0) || undefined,
    isActive: Boolean(r.isActive ?? r.active ?? true),
    usageCount: Number(r.usageCount ?? r.usedCount ?? 0),
  }));
}

export async function createPlatformCoupon(input: {
  code: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  minOrderValue?: number;
}): Promise<void> {
  if (!WORKSPACE_ENDPOINTS.createCoupon) {
    throw new Error("Coupon creation endpoint is not configured on this backend.");
  }
  const ep = WORKSPACE_ENDPOINTS.createCoupon;
  const res = await fetchJsonSafe(ep.path, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code: input.code.toUpperCase(),
      discountType: input.discountType,
      type: input.discountType,
      discountValue: input.discountValue,
      value: input.discountValue,
      discountPercent: input.discountType === "PERCENT" ? input.discountValue : undefined,
      minOrderValue: input.minOrderValue || 0,
      isActive: true,
    }),
  });
  if (!res.ok) throw new Error(extractError(res.data, "Could not create promo coupon."));
}
