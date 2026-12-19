import { API_ENDPOINTS, ApiEndpoint } from "./endpoints";
import { getActiveUserId, getAuthHeaders } from "./authCache";
import { getDefaultCategoryImage, parsePrice } from "./craft";

export const DEFAULT_BUYER_ID = "buyer_test_01";

export interface NormalizedOrder {
  id: string;
  productId?: string;
  productName: string;
  category: string;
  imageUrl: string;
  studioName: string;
  quantity: number;
  totalAmount: number;
  status: string;
  escrowStatus: string;
  isExpress: boolean;
  expressFulfillmentMode?: string;
  expressAcceptDeadline?: string;
  deliveryPincode?: string;
  packingProofUrl?: string;
  trackingCode?: string;
  returnStatus?: string;
  returnReason?: string;
  createdAt: string;
  raw: Record<string, unknown>;
}

export interface NormalizedQuote {
  id: string;
  requestId?: string;
  sellerId?: string;
  studioName: string;
  sellerRating?: number;
  price: number;
  estimatedDays?: number;
  notes?: string;
  status: string;
  createdAt?: string;
}

export interface NormalizedCustomRequest {
  id: string;
  title: string;
  category: string;
  occasion?: string;
  description: string;
  budget: number;
  quantity: number;
  deadline?: string;
  deliveryPincode?: string;
  status: string;
  currentWave: number;
  quotes: NormalizedQuote[];
  createdAt: string;
}

export function fillPathParams(
  template: string,
  params: Record<string, string | undefined>
): string {
  return template.replace(/:([a-zA-Z0-9_]+)/g, (_, key: string) => {
    const lower = key.toLowerCase();
    if (params[key]) return encodeURIComponent(params[key]!);
    if (lower.includes("buyer")) return encodeURIComponent(params.buyerId || getActiveUserId("buyer_test_01"));
    if (lower.includes("order")) return encodeURIComponent(params.orderId || params.id || "");
    if (lower.includes("quote") || lower.includes("bid")) {
      return encodeURIComponent(params.quoteId || params.id || "");
    }
    if (lower.includes("request") || lower.includes("custom")) {
      return encodeURIComponent(params.requestId || params.id || "");
    }
    if (template.toLowerCase().includes("quote") || template.toLowerCase().includes("bid")) {
      return encodeURIComponent(params.quoteId || params.id || "");
    }
    return encodeURIComponent(params.id || params.orderId || params.requestId || "");
  });
}

function cleanMediaUrl(raw?: unknown): string | undefined {
  const s = String(raw || "").trim();
  if (!s) return undefined;
  if (s.startsWith("http://localhost:5000/")) return s.replace("http://localhost:5000", "");
  if (s.startsWith("http://127.0.0.1:5000/")) return s.replace("http://127.0.0.1:5000", "");
  return s;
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

export function normalizeOrder(raw: Record<string, unknown>): NormalizedOrder {
  const product = (raw.product || {}) as Record<string, unknown>;
  const seller = (raw.seller || {}) as Record<string, unknown>;
  const category = String(raw.category || product.category || "Handicrafts");
  const media =
    cleanMediaUrl(raw.imageUrl) ||
    cleanMediaUrl(product.imageUrl) ||
    getDefaultCategoryImage(category);

  const qty = Math.max(1, Number(raw.quantity || 1));
  const unit = parsePrice((raw.unitPrice ?? product.price) as string | number | undefined);
  const total =
    parsePrice((raw.totalAmount ?? raw.totalPrice ?? raw.amount ?? raw.finalAmount) as string | number | undefined) ||
    unit * qty;

  const status = String(raw.status || raw.orderStatus || "PLACED").toUpperCase();
  const escrowStatus = String(
    raw.escrowStatus ||
      raw.paymentStatus ||
      (status.includes("DELIVER") || status.includes("COMPLET")
        ? "RELEASED"
        : status.includes("CANCEL") || status.includes("REFUND")
        ? "REFUNDED"
        : "LOCKED")
  ).toUpperCase();

  const isExpress = Boolean(
    raw.isExpress ||
      raw.expressFulfillmentMode ||
      String(raw.orderType || raw.deliveryMode || "").toUpperCase().includes("EXPRESS")
  );

  const packingProofUrl =
    cleanMediaUrl(raw.packingProofUrl) ||
    cleanMediaUrl(raw.packingPhotoUrl) ||
    cleanMediaUrl(raw.packingVideoUrl) ||
    cleanMediaUrl(raw.dispatchProofUrl) ||
    cleanMediaUrl(raw.evidenceUrl);

  const returnObj = (raw.returnRequest || raw.dispute || {}) as Record<string, unknown>;

  return {
    id: String(raw.id || raw._id || Math.random().toString(36).slice(2)),
    productId: raw.productId ? String(raw.productId) : product.id ? String(product.id) : undefined,
    productName: String(
      raw.productName || raw.title || product.name || product.title || "Handcrafted Piece"
    ),
    category,
    imageUrl: media,
    studioName: String(
      raw.studioName || raw.sellerName || seller.studioName || seller.name || "Verified Artisan Studio"
    ),
    quantity: qty,
    totalAmount: total,
    status,
    escrowStatus,
    isExpress,
    expressFulfillmentMode: raw.expressFulfillmentMode
      ? String(raw.expressFulfillmentMode)
      : undefined,
    expressAcceptDeadline: raw.expressAcceptDeadline
      ? String(raw.expressAcceptDeadline)
      : raw.slaDeadline
      ? String(raw.slaDeadline)
      : raw.acceptBy
      ? String(raw.acceptBy)
      : undefined,
    deliveryPincode: raw.deliveryPincode ? String(raw.deliveryPincode) : undefined,
    packingProofUrl,
    trackingCode: raw.trackingNumber
      ? String(raw.trackingNumber)
      : raw.trackingCode
      ? String(raw.trackingCode)
      : undefined,
    returnStatus: raw.returnStatus
      ? String(raw.returnStatus)
      : returnObj.status
      ? String(returnObj.status)
      : undefined,
    returnReason: raw.returnReason
      ? String(raw.returnReason)
      : returnObj.reason
      ? String(returnObj.reason)
      : undefined,
    createdAt: String(raw.createdAt || new Date().toISOString()),
    raw,
  };
}

export function normalizeQuote(raw: Record<string, unknown>): NormalizedQuote {
  const seller = (raw.seller || raw.artisan || {}) as Record<string, unknown>;
  return {
    id: String(raw.id || raw._id || Math.random().toString(36).slice(2)),
    requestId: raw.customRequestId
      ? String(raw.customRequestId)
      : raw.requestId
      ? String(raw.requestId)
      : undefined,
    sellerId: raw.sellerId ? String(raw.sellerId) : seller.id ? String(seller.id) : undefined,
    studioName: String(
      raw.studioName ||
        raw.sellerName ||
        raw.artisanName ||
        seller.studioName ||
        seller.name ||
        "Verified Artisan Studio"
    ),
    sellerRating:
      typeof raw.sellerRating === "number"
        ? raw.sellerRating
        : typeof seller.rating === "number"
        ? (seller.rating as number)
        : undefined,
    price: parsePrice(
      (raw.quotedPrice ?? raw.price ?? raw.amount ?? raw.totalPrice) as string | number | undefined
    ),
    estimatedDays: Number(raw.estimatedDays ?? raw.turnaroundDays ?? raw.deliveryDays ?? 0) || undefined,
    notes: raw.notes
      ? String(raw.notes)
      : raw.message
      ? String(raw.message)
      : raw.proposal
      ? String(raw.proposal)
      : undefined,
    status: String(raw.status || "PENDING").toUpperCase(),
    createdAt: raw.createdAt ? String(raw.createdAt) : undefined,
  };
}

export function normalizeCustomRequest(raw: Record<string, unknown>): NormalizedCustomRequest {
  const rawQuotes = asArray(raw.quotes ?? raw.bids ?? raw.proposals ?? [], ["quotes", "bids"]);
  return {
    id: String(raw.id || raw._id || Math.random().toString(36).slice(2)),
    title: String(raw.title || raw.itemName || raw.productName || raw.craftName || "Bespoke Craft Brief"),
    category: String(raw.category || "Handicrafts"),
    occasion: raw.occasion ? String(raw.occasion) : undefined,
    description: String(raw.description || raw.notes || raw.requirements || ""),
    budget: parsePrice((raw.budget ?? raw.targetBudget ?? raw.maxBudget) as string | number | undefined),
    quantity: Math.max(1, Number(raw.quantity || 1)),
    deadline: raw.deadline
      ? String(raw.deadline)
      : raw.deliveryDate
      ? String(raw.deliveryDate)
      : raw.neededBy
      ? String(raw.neededBy)
      : undefined,
    deliveryPincode: raw.deliveryPincode
      ? String(raw.deliveryPincode)
      : raw.pincode
      ? String(raw.pincode)
      : undefined,
    status: String(raw.status || "OPEN").toUpperCase(),
    currentWave: Math.max(1, Number(raw.currentWave ?? raw.wave ?? raw.broadcastWave ?? 1)),
    quotes: rawQuotes.map(normalizeQuote),
    createdAt: String(raw.createdAt || new Date().toISOString()),
  };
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

export async function fetchBuyerOrders(): Promise<NormalizedOrder[]> {
  const ep: ApiEndpoint = API_ENDPOINTS.listOrders;
  const basePath = fillPathParams(ep.path, { buyerId: getActiveUserId("buyer_test_01") });
  const withQuery = basePath.includes("?")
    ? basePath
    : `${basePath}?buyerId=${getActiveUserId("buyer_test_01")}&role=BUYER`;

  let res = await fetchJsonSafe(withQuery, { cache: "no-store" });
  let list = res.ok ? asArray(res.data, ["orders", "data", "items"]) : [];

  if (list.length === 0 && withQuery !== basePath) {
    res = await fetchJsonSafe(basePath, { cache: "no-store" });
    if (res.ok) list = asArray(res.data, ["orders", "data", "items"]);
  }

  return list
    .map(normalizeOrder)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function confirmOrderDelivery(orderId: string): Promise<void> {
  const ep = API_ENDPOINTS.confirmDelivery;
  const url = fillPathParams(ep.path, { id: orderId, orderId });
  const res = await fetchJsonSafe(url, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      orderId,
      buyerId: getActiveUserId("buyer_test_01"),
      status: "DELIVERED",
      confirmDelivery: true,
    }),
  });
  if (!res.ok) {
    const errObj = (res.data || {}) as Record<string, unknown>;
    throw new Error(String(errObj.error || errObj.message || "Could not confirm delivery."));
  }
}

export async function submitOrderClaim(payload: {
  orderId: string;
  reason: string;
  notes: string;
  evidenceUrl?: string;
}): Promise<void> {
  const ep = API_ENDPOINTS.raiseClaim;
  const url = fillPathParams(ep.path, { id: payload.orderId, orderId: payload.orderId });
  const res = await fetchJsonSafe(url, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      orderId: payload.orderId,
      buyerId: getActiveUserId("buyer_test_01"),
      reason: payload.reason,
      claimType: payload.reason,
      description: payload.notes,
      notes: payload.notes,
      buyerEvidenceUrl: payload.evidenceUrl || undefined,
      evidenceUrl: payload.evidenceUrl || undefined,
    }),
  });
  if (!res.ok) {
    const errObj = (res.data || {}) as Record<string, unknown>;
    throw new Error(String(errObj.error || errObj.message || "Could not submit claim."));
  }
}

export async function cancelBuyerOrder(orderId: string): Promise<void> {
  const ep = API_ENDPOINTS.cancelOrder;
  const url = fillPathParams(ep.path, { id: orderId, orderId });
  const res = await fetchJsonSafe(url, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId, buyerId: getActiveUserId("buyer_test_01"), reason: "Cancelled by buyer" }),
  });
  if (!res.ok) {
    const errObj = (res.data || {}) as Record<string, unknown>;
    throw new Error(String(errObj.error || errObj.message || "Could not cancel this order."));
  }
}

export async function fetchCustomRequests(): Promise<NormalizedCustomRequest[]> {
  const ep = API_ENDPOINTS.listCustomRequests;
  const basePath = fillPathParams(ep.path, { buyerId: getActiveUserId("buyer_test_01") });
  const withQuery = basePath.includes("?")
    ? basePath
    : `${basePath}?buyerId=${getActiveUserId("buyer_test_01")}&role=BUYER`;

  let res = await fetchJsonSafe(withQuery, { cache: "no-store" });
  let list = res.ok ? asArray(res.data, ["requests", "customRequests", "customOrders", "items", "data"]) : [];

  if (list.length === 0 && withQuery !== basePath) {
    res = await fetchJsonSafe(basePath, { cache: "no-store" });
    if (res.ok) {
      list = asArray(res.data, ["requests", "customRequests", "customOrders", "items", "data"]);
    }
  }

  const normalized = list.map(normalizeCustomRequest);

  // If a separate quotes endpoint exists and a request has no embedded quotes, fetch them gracefully
  const quoteEp = API_ENDPOINTS.listQuotesForRequest;
  if (quoteEp && quoteEp.path.includes(":")) {
    await Promise.all(
      normalized.map(async (req) => {
        if (req.quotes.length > 0) return;
        const qUrl = fillPathParams(quoteEp.path, { id: req.id, requestId: req.id });
        const qRes = await fetchJsonSafe(qUrl, { cache: "no-store" });
        if (qRes.ok) {
          req.quotes = asArray(qRes.data, ["quotes", "bids", "data"]).map(normalizeQuote);
        }
      })
    );
  }

  return normalized.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function createCustomBrief(input: {
  title: string;
  category: string;
  occasion: string;
  description: string;
  budget: number;
  quantity: number;
  deadline: string;
  pincode: string;
}): Promise<void> {
  const ep = API_ENDPOINTS.createCustomRequest;
  const res = await fetchJsonSafe(ep.path, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: input.title,
      itemName: input.title,
      productName: input.title,
      category: input.category,
      occasion: input.occasion,
      description: input.description,
      notes: input.description,
      requirements: input.description,
      budget: input.budget,
      targetBudget: input.budget,
      maxBudget: input.budget,
      quantity: input.quantity,
      deadline: input.deadline,
      deliveryDate: input.deadline,
      neededBy: input.deadline,
      deliveryPincode: input.pincode,
      pincode: input.pincode,
      buyerId: getActiveUserId("buyer_test_01"),
      buyerName: "Buyer",
      buyerLat: 11.9416,
      buyerLng: 79.8083,
    }),
  });

  if (!res.ok) {
    const errObj = (res.data || {}) as Record<string, unknown>;
    throw new Error(String(errObj.error || errObj.message || "Could not broadcast bespoke brief."));
  }
}

export async function acceptArtisanQuote(requestId: string, quoteId: string): Promise<void> {
  const ep = API_ENDPOINTS.acceptQuote;
  const url = fillPathParams(ep.path, { id: quoteId, quoteId, requestId });
  const res = await fetchJsonSafe(url, {
    method: ep.method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      requestId,
      customRequestId: requestId,
      quoteId,
      bidId: quoteId,
      buyerId: getActiveUserId("buyer_test_01"),
    }),
  });

  if (!res.ok) {
    const errObj = (res.data || {}) as Record<string, unknown>;
    throw new Error(String(errObj.error || errObj.message || "Could not accept quote into escrow."));
  }
}
