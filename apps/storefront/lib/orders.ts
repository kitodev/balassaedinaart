import "server-only";
import type { Locale } from "@/i18n/routing";
import { isNotFound, localeHeaders, medusa } from "@/lib/medusa";
import { PAYMENT_PROVIDER, type PaymentMethod } from "@/lib/validation/checkout";

const ORDER_FIELDS = [
  "id",
  "display_id",
  "status",
  "payment_status",
  "currency_code",
  "total",
  "item_total",
  "shipping_total",
  "email",
  "*items",
  "*payment_collections",
  "*payment_collections.payment_sessions",
].join(",");

export type OrderState = "transfer" | "paid" | "cancelled" | "pending";

export type OrderView = {
  id: string;
  number: number;
  state: OrderState;
  method: PaymentMethod | null;
  currency: string;
  lines: { id: string; title: string; frame: string; total: number }[];
  shipping: number;
  total: number;
};

const methodOf = (providerId: string | undefined): PaymentMethod | null =>
  (Object.entries(PAYMENT_PROVIDER).find(([, id]) => id === providerId)?.[0] as PaymentMethod | undefined) ?? null;

/** What the customer should see: bank transfer still open, paid (authorized or captured), cancelled or pending. */
export function orderState(status: string, paymentStatus: string, method: PaymentMethod | null): OrderState {
  if (status === "canceled") return "cancelled";
  if (paymentStatus === "captured" || paymentStatus === "partially_captured") return "paid";
  if (method === "transfer") return "transfer";
  if (paymentStatus === "authorized") return "paid";
  return "pending";
}

/** An order by its Medusa id (the id is long and random, so it works as the customer's private link). */
export async function getOrder(id: string, locale: Locale): Promise<OrderView | null> {
  try {
    const { order } = await medusa.store.order.retrieve(id, { fields: ORDER_FIELDS }, localeHeaders(locale));
    const sessions = order.payment_collections?.flatMap((collection) => collection.payment_sessions ?? []) ?? [];
    const method = methodOf(sessions[0]?.provider_id);
    return {
      id: order.id,
      number: order.display_id ?? 0,
      state: orderState(order.status, order.payment_status, method),
      method,
      currency: order.currency_code.toUpperCase(),
      lines: (order.items ?? []).map((item) => ({
        id: item.id,
        title: item.product_title ?? item.title,
        frame: item.variant_title ?? "",
        total: item.total ?? item.unit_price * item.quantity,
      })),
      shipping: order.shipping_total ?? 0,
      total: order.total ?? 0,
    };
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}
