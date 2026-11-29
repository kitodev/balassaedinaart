import "server-only";
import type { Locale } from "@/i18n/routing";
import { cartId, forgetCart } from "@/lib/cart";
import { siteUrl } from "@/lib/config";
import { getRegion, localeHeaders, medusa } from "@/lib/medusa";
import { CATALOG_TTL_SECONDS, forget, forgetShared, remember } from "@/lib/memo";
import { CATALOG_KEY } from "@/lib/paintings/queries";
import { methodsFromProviders, type PaymentMethod } from "@/lib/validation/checkout";

/** Where PayPal and redirecting card methods send the customer back to (completes the cart, opens the order). */
export const completionUrl = (locale: Locale) => `${siteUrl()}/api/checkout/complete?locale=${locale}`;

export type CheckoutError = "invalid" | "empty" | "unavailable" | "method" | "failed";

export type CompletionResult = { ok: true; orderId: string } | { ok: false; error: CheckoutError };

/** The payment methods the region offers (configured in Medusa: Settings → Regions → Payment providers). */
export function enabledPaymentMethods(): Promise<PaymentMethod[]> {
  return remember(
    "payment-methods",
    async () => {
      const region = await getRegion();
      const { payment_providers } = await medusa.store.payment.listPaymentProviders({ region_id: region.id });
      return methodsFromProviders(payment_providers.map((provider) => provider.id));
    },
    // Changes only when the shop owner edits the region; footer and every painting page show it.
    CATALOG_TTL_SECONDS > 0 ? 300 : 0,
    { shared: true },
  );
}

/** Medusa explains a failed completion in the error message; inventory problems mean someone else was faster. */
export function completionError(error: unknown): CheckoutError {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /inventory|stock|reserv/i.test(message) ? "unavailable" : "failed";
}

/**
 * Turns the visitor's cart into an order (after the payment was approved, or right away for bank transfer).
 * Only callable from a server action or route handler, because it clears the cart cookie.
 */
export async function completeCart(locale: Locale): Promise<CompletionResult> {
  const id = await cartId();
  if (!id) return { ok: false, error: "empty" };
  try {
    const result = await medusa.store.cart.complete(id, {}, localeHeaders(locale));
    if (result.type !== "order") {
      return { ok: false, error: completionError(result.error?.message) };
    }
    await forgetCart();
    // The order took pieces out of stock: show the new stock (or "sold") right away.
    forget(CATALOG_KEY);
    forgetShared();
    return { ok: true, orderId: result.order.id };
  } catch (error) {
    return { ok: false, error: completionError(error) };
  }
}
