"use server";

import { headers } from "next/headers";
import type { Locale } from "@/i18n/routing";
import { CART_FIELDS, getCart } from "@/lib/cart";
import {
  completeCart,
  completionError,
  completionUrl,
  enabledPaymentMethods,
  type CheckoutError,
} from "@/lib/checkout";
import { localeUrl } from "@/lib/config";
import { customerHeaders, getCustomer } from "@/lib/customer";
import { checkoutLimiter } from "@/lib/limiters";
import { MEDUSA_LOCALE, localeHeaders, medusa } from "@/lib/medusa";
import { clientKey } from "@/lib/rate-limit";
import { PAYMENT_PROVIDER, checkoutSchema, splitName } from "@/lib/validation/checkout";

export type CheckoutResult =
  | { type: "order"; orderId: string }
  | { type: "redirect"; url: string }
  | { type: "stripe"; clientSecret: string }
  | { type: "error"; error: CheckoutError | "rate" };

/**
 * Step 1 of the checkout: stores the customer's details on the Medusa cart, picks the shipping and starts the
 * payment. Bank transfer orders are placed right away; PayPal returns a redirect, card payments a Stripe secret.
 */
export async function placeOrder(locale: Locale, input: unknown): Promise<CheckoutResult> {
  if (!checkoutLimiter.hit(clientKey(await headers())).allowed) return { type: "error", error: "rate" };

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { type: "error", error: "invalid" };
  const data = parsed.data;

  if (!(await enabledPaymentMethods()).includes(data.paymentMethod)) return { type: "error", error: "method" };

  const cart = await getCart(locale);
  if (!cart?.items?.length) return { type: "error", error: "empty" };

  try {
    // A logged-in customer's order goes into their account: the cart is linked to it and uses its e-mail address.
    const customer = await getCustomer();
    if (customer && cart.customer_id !== customer.id) {
      await medusa.store.cart.transferCart(cart.id, {}, await customerHeaders());
    }
    const address = {
      ...splitName(data.name),
      phone: data.phone,
      address_1: data.address,
      postal_code: data.zip,
      city: data.city,
      country_code: data.country,
    };
    await medusa.store.cart.update(
      cart.id,
      {
        email: customer?.email ?? data.email,
        locale: MEDUSA_LOCALE[locale],
        shipping_address: address,
        billing_address: address,
        metadata: { note: data.note },
      },
      {},
      localeHeaders(locale),
    );

    const { shipping_options } = await medusa.store.fulfillment.listCartOptions({ cart_id: cart.id });
    if (!shipping_options[0]) return { type: "error", error: "failed" };
    const { cart: shipped } = await medusa.store.cart.addShippingMethod(
      cart.id,
      { option_id: shipping_options[0].id },
      { fields: CART_FIELDS },
      localeHeaders(locale),
    );

    const providerData =
      data.paymentMethod === "paypal"
        ? {
            return_url: completionUrl(locale),
            cancel_url: localeUrl(locale, "/cart", { payment: "cancelled" }),
          }
        : {};
    const { payment_collection } = await medusa.store.payment.initiatePaymentSession(shipped, {
      provider_id: PAYMENT_PROVIDER[data.paymentMethod],
      data: providerData,
    });
    const session = payment_collection.payment_sessions?.find(
      (entry) => entry.provider_id === PAYMENT_PROVIDER[data.paymentMethod],
    );

    switch (data.paymentMethod) {
      case "transfer": {
        const completed = await completeCart(locale);
        return completed.ok ? { type: "order", orderId: completed.orderId } : { type: "error", error: completed.error };
      }
      case "paypal": {
        const url = session?.data?.approval_url;
        return typeof url === "string" ? { type: "redirect", url } : { type: "error", error: "failed" };
      }
      case "card": {
        const secret = session?.data?.client_secret;
        return typeof secret === "string"
          ? { type: "stripe", clientSecret: secret }
          : { type: "error", error: "failed" };
      }
    }
  } catch (error) {
    return { type: "error", error: completionError(error) };
  }
}

/** Step 2 for card payments that were confirmed in the page (no redirect): turns the cart into an order. */
export async function completeCardCheckout(locale: Locale): Promise<CheckoutResult> {
  const completed = await completeCart(locale);
  return completed.ok ? { type: "order", orderId: completed.orderId } : { type: "error", error: completed.error };
}
