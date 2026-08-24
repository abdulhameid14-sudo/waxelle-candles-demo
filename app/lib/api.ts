const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export class ApiClientError extends Error {
  status: number;
  code: string;
  field?: string;
  constructor(status: number, code: string, message: string, field?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

interface Envelope<T> {
  data: T;
}
interface ListEnvelope<T> {
  data: T[];
  meta: { page: number; per_page: number; total: number };
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      credentials: "include",
      // Only declare a JSON content type when there's actually a body —
      // the backend's JSON body parser 400s on a Content-Type: application/
      // json request with an empty body, which every bodiless call (DELETE
      // routes, e.g. adminDeleteDiscount) was sending before this.
      headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...(init?.headers ?? {}) },
    });
  } catch {
    // A transport-level failure (offline, DNS, connection refused, CORS) —
    // not an HTTP error status — throws a raw native error whose .message
    // (e.g. "Failed to fetch") every caller's `err instanceof Error ?
    // err.message : "..."` fallback was surfacing verbatim to users. Wrap
    // it the same way an HTTP error is wrapped, so every caller's existing
    // handling gets a friendly message for free.
    throw new ApiClientError(0, "network_error", "Couldn't connect — check your connection and try again.");
  }
  const isJson = res.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await res.json().catch(() => null) : await res.text();
  if (!res.ok) {
    const err = isJson && body && typeof body === "object" && "error" in body ? (body as { error: { code: string; message: string; field?: string } }).error : null;
    throw new ApiClientError(res.status, err?.code ?? "unknown", err?.message ?? "Something went wrong.", err?.field);
  }
  return body as T;
}

/** Direct URL for a known-real upload filename — see server's known-images.ts. */
export function uploadUrl(filename: string): string {
  return `${API_URL}/uploads/${filename}`;
}

export function formatEgp(piastres: number): string {
  return `EGP ${(piastres / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

// ---------- Shared shapes ----------

export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  compareAtPrice: number | null;
  badge: string | null;
  image: string | null;
  altImage: string | null;
  ratingAverage: number;
  ratingCount: number;
  inStock: boolean;
  isLive: boolean;
}

export interface ProductVariant {
  id: string;
  name: string;
  priceDelta: number;
  stock: number;
}

export interface ProductDetail extends ProductSummary {
  scentNotes: string;
  description: string;
  burnTimeHours: number | null;
  stock: number;
  images: { url: string; alt: string }[];
  variants: ProductVariant[];
  related: ProductSummary[];
}

export interface Collection {
  slug: string;
  title: string;
  subtitle: string | null;
  heroImage: string | null;
  productCount?: number;
  products?: ProductSummary[];
}

export interface PublicReview {
  id: string;
  authorName: string;
  rating: number;
  body: string;
  photo: string | null;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface CartLine {
  productId: string;
  variantId?: string;
  qty: number;
}

export interface PricedCart {
  lines: {
    productId: string;
    variantId: string | null;
    name: string;
    unitPrice: number;
    qty: number;
    lineTotal: number;
    imageKey: string | null;
    stock: number;
  }[];
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  codFee: number;
  total: number;
  freeShippingGap: number;
  appliedDiscount: { code: string; type: string } | null;
  subtotalFormatted: string;
  shippingFormatted: string;
  discountFormatted: string;
  totalFormatted: string;
  freeShippingGapFormatted: string | null;
}

export interface OrderLineRecord {
  id: string;
  name: string;
  unitPrice: number;
  qty: number;
  imageKey: string | null;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressLine: string;
  city: string;
  governorate: string;
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  codFee: number;
  total: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  giftNote: string | null;
  isGift: boolean;
  discountCode: string | null;
  estimatedShipDate: string | null;
  estimatedDeliveryWindow: string | null;
  createdAt: string;
  lines: OrderLineRecord[];
}

// ---------- Public: collections / products / reviews ----------

export const getPublicSettings = () =>
  apiFetch<Envelope<{ contactEmail: string; studioAddress: string }>>("/api/settings/public").then((r) => r.data);

export const getCollections = () => apiFetch<Envelope<Collection[]>>("/api/collections").then((r) => r.data);
export const getCollection = (slug: string) => apiFetch<Envelope<Collection>>(`/api/collections/${slug}`).then((r) => r.data);

export const getProducts = (params: { category?: string; sort?: string; page?: number; per_page?: number } = {}) => {
  const qs = new URLSearchParams();
  if (params.category) qs.set("category", params.category);
  if (params.sort) qs.set("sort", params.sort);
  if (params.page) qs.set("page", String(params.page));
  if (params.per_page) qs.set("per_page", String(params.per_page));
  const suffix = qs.toString() ? `?${qs}` : "";
  return apiFetch<ListEnvelope<ProductSummary>>(`/api/products${suffix}`);
};

export const getProduct = (slug: string) => apiFetch<Envelope<ProductDetail>>(`/api/products/${slug}`).then((r) => r.data);

export const getReviews = (productId?: string) =>
  apiFetch<ListEnvelope<PublicReview>>(`/api/reviews${productId ? `?product=${productId}` : ""}`);

export const submitReview = (input: { productId: string; authorName: string; email: string; rating: number; body: string }) =>
  apiFetch<Envelope<{ id: string }>>("/api/reviews", { method: "POST", body: JSON.stringify(input) });

// ---------- Public: cart / checkout / orders ----------

export const priceCart = (input: { lines: CartLine[]; code?: string; email?: string; phone?: string; paymentMethod?: string }) =>
  apiFetch<Envelope<PricedCart>>("/api/cart/price", { method: "POST", body: JSON.stringify(input) }).then((r) => r.data);

export interface CheckoutInput {
  lines: CartLine[];
  code?: string;
  customer: { name: string; email: string; phone: string; addressLine: string; city: string; governorate: string };
  paymentMethod: "cod" | "card" | "instapay";
  giftNote?: string;
  isGift?: boolean;
}

export const checkout = (input: CheckoutInput, idempotencyKey: string) =>
  apiFetch<Envelope<OrderRecord>>("/api/checkout", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify(input),
  }).then((r) => r.data);

export const getOrder = (orderNumber: string, phone: string) =>
  apiFetch<Envelope<OrderRecord>>(`/api/orders/${encodeURIComponent(orderNumber)}?phone=${encodeURIComponent(phone)}`).then((r) => r.data);

export const submitEnquiry = (input: { name: string; email: string; occasion: string; message: string; quantity?: number }) =>
  apiFetch<Envelope<{ id: string }>>("/api/enquiries", { method: "POST", body: JSON.stringify(input) });

export const submitQuiz = (input: { answers: { scent: string; occasion: string; budget?: string }; email?: string }) =>
  apiFetch<Envelope<ProductSummary[]>>("/api/quiz", { method: "POST", body: JSON.stringify(input) }).then((r) => r.data);

export const subscribeNewsletter = (email: string) =>
  apiFetch<Envelope<{ subscribed: boolean }>>("/api/newsletter", { method: "POST", body: JSON.stringify({ email }) });

// ---------- Admin ----------

export const adminLogin = (email: string, password: string) =>
  apiFetch<Envelope<{ email: string; name: string | null }>>("/api/admin/login", { method: "POST", body: JSON.stringify({ email, password }) });

export const adminLogout = () => apiFetch<Envelope<{ ok: boolean }>>("/api/admin/logout", { method: "POST" });
export const adminMe = () => apiFetch<Envelope<{ email: string; name: string | null }>>("/api/admin/me");

export interface AdminDashboard {
  revenue30d: number;
  revenueDeltaPct: number | null;
  orderCount: number;
  awaitingPackCount: number;
  newCustomers: number;
  aov: number;
  salesSeries: { weekStart: string; revenue: number }[];
  topSellers: { productId: string; name: string; qty: number }[];
  lowStock: { id: string; name: string; stock: number }[];
  failedJobs: { id: string; name: string; created_on: string; output: unknown }[];
}

export const adminDashboard = () => apiFetch<Envelope<AdminDashboard>>("/api/admin/dashboard").then((r) => r.data);

export const adminOrders = (params: { status?: string; q?: string; page?: number; per_page?: number } = {}) => {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.q) qs.set("q", params.q);
  if (params.page) qs.set("page", String(params.page));
  if (params.per_page) qs.set("per_page", String(params.per_page));
  const suffix = qs.toString() ? `?${qs}` : "";
  return apiFetch<ListEnvelope<OrderRecord>>(`/api/admin/orders${suffix}`);
};

export const adminOrder = (id: string) => apiFetch<Envelope<OrderRecord>>(`/api/admin/orders/${id}`).then((r) => r.data);
export const adminOrderStatus = (id: string, status: string) =>
  apiFetch<Envelope<OrderRecord>>(`/api/admin/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }).then((r) => r.data);
export const adminOrderPackingSlipUrl = (id: string) => `${API_URL}/api/admin/orders/${id}/packing-slip`;
export const adminOrdersCsvUrl = () => `${API_URL}/api/admin/orders.csv`;

export interface AdminProduct extends ProductDetail {}

export const adminProducts = (params: { page?: number; per_page?: number } = {}) => {
  const qs = new URLSearchParams();
  if (params.page) qs.set("page", String(params.page));
  if (params.per_page) qs.set("per_page", String(params.per_page));
  const suffix = qs.toString() ? `?${qs}` : "";
  return apiFetch<ListEnvelope<AdminProduct>>(`/api/admin/products${suffix}`);
};
export const adminSetProductLive = (id: string, isLive: boolean) =>
  apiFetch<Envelope<AdminProduct>>(`/api/admin/products/${id}/live`, { method: "PATCH", body: JSON.stringify({ isLive }) }).then((r) => r.data);
export const adminSetProductStock = (id: string, stock: number) =>
  apiFetch<Envelope<AdminProduct>>(`/api/admin/products/${id}/stock`, { method: "PATCH", body: JSON.stringify({ stock }) }).then((r) => r.data);

export interface AdminReview {
  id: string;
  productId: string;
  authorName: string;
  email: string;
  rating: number;
  body: string;
  status: string;
  createdAt: string;
  product: { name: string; slug: string; image: string | null };
}

export const adminReviews = (params: { status?: string; page?: number; per_page?: number } = {}) => {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.page) qs.set("page", String(params.page));
  if (params.per_page) qs.set("per_page", String(params.per_page));
  const suffix = qs.toString() ? `?${qs}` : "";
  return apiFetch<ListEnvelope<AdminReview>>(`/api/admin/reviews${suffix}`);
};
export const adminModerateReview = (id: string, decision: "approve" | "reject") =>
  apiFetch<Envelope<AdminReview>>(`/api/admin/reviews/${id}`, { method: "PATCH", body: JSON.stringify({ decision }) }).then((r) => r.data);

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string | null;
  governorate: string | null;
  ordersCount: number;
  lifetimeSpend: number;
  segment: string;
  createdAt: string;
}

export const adminCustomers = (params: { segment?: string; q?: string; page?: number; per_page?: number } = {}) => {
  const qs = new URLSearchParams();
  if (params.segment) qs.set("segment", params.segment);
  if (params.q) qs.set("q", params.q);
  if (params.page) qs.set("page", String(params.page));
  if (params.per_page) qs.set("per_page", String(params.per_page));
  const suffix = qs.toString() ? `?${qs}` : "";
  return apiFetch<ListEnvelope<AdminCustomer>>(`/api/admin/customers${suffix}`);
};
export const adminCustomerStats = () =>
  apiFetch<Envelope<{ totalCustomers: number; repeatRate: number; topSpenders: AdminCustomer[]; bySegment: Record<string, number> }>>(
    "/api/admin/customers/stats",
  ).then((r) => r.data);

export interface AdminDiscount {
  id: string;
  code: string;
  type: string;
  value: number;
  startsAt: string | null;
  endsAt: string | null;
  minSpend: number | null;
  firstOrderOnly: boolean;
  usageLimit: number | null;
  usedCount: number;
  disabled: boolean;
  state: "scheduled" | "active" | "expired" | "disabled";
}

export const adminDiscounts = (params: { page?: number; per_page?: number } = {}) => {
  const qs = new URLSearchParams();
  if (params.page) qs.set("page", String(params.page));
  if (params.per_page) qs.set("per_page", String(params.per_page));
  const suffix = qs.toString() ? `?${qs}` : "";
  return apiFetch<ListEnvelope<AdminDiscount>>(`/api/admin/discounts${suffix}`);
};
export const adminCreateDiscount = (input: Partial<AdminDiscount> & { code: string; type: string }) =>
  apiFetch<Envelope<AdminDiscount>>("/api/admin/discounts", { method: "POST", body: JSON.stringify(input) }).then((r) => r.data);
export const adminUpdateDiscount = (id: string, input: Partial<AdminDiscount>) =>
  apiFetch<Envelope<AdminDiscount>>(`/api/admin/discounts/${id}`, { method: "PATCH", body: JSON.stringify(input) }).then((r) => r.data);
export const adminDeleteDiscount = (id: string) => apiFetch<null>(`/api/admin/discounts/${id}`, { method: "DELETE" });

export interface AdminEnquiry {
  id: string;
  name: string;
  email: string;
  occasion: string;
  message: string;
  quantity: number | null;
  status: string;
  createdAt: string;
}

export const adminEnquiries = (params: { status?: string; page?: number; per_page?: number } = {}) => {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.page) qs.set("page", String(params.page));
  if (params.per_page) qs.set("per_page", String(params.per_page));
  const suffix = qs.toString() ? `?${qs}` : "";
  return apiFetch<ListEnvelope<AdminEnquiry>>(`/api/admin/enquiries${suffix}`);
};

export interface AdminSettings {
  storeName: string;
  contactEmail: string;
  studioAddress: string;
  flatShipping: number;
  freeShippingThreshold: number;
  deliveryCairoDays: number;
  deliveryDeltaDays: number;
  deliveryUpperEgyptDays: number;
  pourDays: string[];
  acceptingOrders: boolean;
  giftNoteEnabled: boolean;
  codEnabled: boolean;
  studioPickupEnabled: boolean;
  lowStockAlerts: boolean;
  codFee: number;
  lowStockThreshold: number;
}

export const adminSettings = () => apiFetch<Envelope<AdminSettings>>("/api/admin/settings").then((r) => r.data);
export const adminUpdateSettings = (input: Partial<AdminSettings>) =>
  apiFetch<Envelope<AdminSettings>>("/api/admin/settings", { method: "PATCH", body: JSON.stringify(input) }).then((r) => r.data);
