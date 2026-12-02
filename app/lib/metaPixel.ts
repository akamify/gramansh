export const META_PIXEL_ID = "996611950188434";

// This store charges in INR; values passed to Meta are rupees, not paise.
export const META_CURRENCY = "INR";

type MetaEvent = "PageView" | "AddToCart" | "InitiateCheckout" | "AddPaymentInfo" | "Purchase";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

type TrackingItem = { id: number; price: number; qty: number };

export function commerceEventData(items: readonly TrackingItem[], value?: number) {
  return {
    content_type: "product",
    content_ids: items.map((item) => String(item.id)),
    contents: items.map((item) => ({
      id: String(item.id), quantity: item.qty, item_price: item.price,
    })),
    num_items: items.reduce((sum, item) => sum + item.qty, 0),
    value: Number((value ?? items.reduce((sum, item) => sum + item.price * item.qty, 0)).toFixed(2)),
    currency: META_CURRENCY,
  };
}

export function trackMetaEvent(event: MetaEvent, data?: Record<string, unknown>, eventId?: string) {
  if (typeof window === "undefined" || !window.fbq) return false;
  try {
    if (eventId) {
      window.fbq("track", event, data, { eventID: eventId });
    } else if (data) {
      window.fbq("track", event, data);
    } else {
      window.fbq("track", event);
    }
    return true;
  } catch {
    // Analytics must never interrupt cart or payment operations.
    return false;
  }
}

const trackedPurchases = new Set<string>();

export function trackMetaPurchase(orderId: string, data: Record<string, unknown>) {
  if (!orderId || typeof window === "undefined") return;
  const key = `meta:purchase:${META_PIXEL_ID}:${orderId}`;
  if (trackedPurchases.has(key)) return;
  try {
    if (window.localStorage.getItem(key)) return;
  } catch { /* Storage may be disabled. In-memory deduplication still applies. */ }
  if (!trackMetaEvent("Purchase", { ...data, order_id: orderId }, `purchase_${orderId}`)) return;
  trackedPurchases.add(key);
  try {
    window.localStorage.setItem(key, "1");
  } catch { /* Tracking should also work without persistent storage. */ }
}
