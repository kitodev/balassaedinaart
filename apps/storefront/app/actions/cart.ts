"use server";

import type { Locale } from "@/i18n/routing";
import { CART_FIELDS, createCart, getCart, itemCount, rememberCartCount } from "@/lib/cart";
import { localeHeaders, medusa } from "@/lib/medusa";

export type CartActionResult = { ok: true; count: number } | { ok: false; error: "unavailable" | "failed" };

const MAX_QUANTITY = 99;

/** Medusa refuses quantities above the stock ("insufficient inventory"). */
/** Keeps the header badge cookie in step with the cart. */
async function success(count: number): Promise<CartActionResult> {
  await rememberCartCount(count);
  return { ok: true, count };
}

function failure(error: unknown): CartActionResult {
  const message = error instanceof Error ? error.message : "";
  return { ok: false, error: /inventory|stock/i.test(message) ? "unavailable" : "failed" };
}

const validQuantity = (quantity: number) => Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;

/** Puts `quantity` pieces of a painting (one frame variant) into the cart; Medusa adds to an existing line. */
export async function addToCart(locale: Locale, variantId: string, quantity = 1): Promise<CartActionResult> {
  if (!validQuantity(quantity)) return { ok: false, error: "failed" };
  try {
    const cart = (await getCart(locale)) ?? (await createCart(locale));
    const { cart: updated } = await medusa.store.cart.createLineItem(
      cart.id,
      { variant_id: variantId, quantity },
      { fields: CART_FIELDS },
      localeHeaders(locale),
    );
    return success(itemCount(updated));
  } catch (error) {
    return failure(error);
  }
}

export async function updateQuantity(locale: Locale, lineId: string, quantity: number): Promise<CartActionResult> {
  if (!validQuantity(quantity)) return { ok: false, error: "failed" };
  try {
    const cart = await getCart(locale);
    if (!cart) return success(0);
    const { cart: updated } = await medusa.store.cart.updateLineItem(
      cart.id,
      lineId,
      { quantity },
      { fields: CART_FIELDS },
      localeHeaders(locale),
    );
    return success(itemCount(updated));
  } catch (error) {
    return failure(error);
  }
}

export async function removeFromCart(locale: Locale, lineId: string): Promise<CartActionResult> {
  try {
    const cart = await getCart(locale);
    if (!cart) return success(0);
    await medusa.store.cart.deleteLineItem(cart.id, lineId);
    const remaining = (cart.items ?? []).filter((item) => item.id !== lineId);
    return success(remaining.reduce((sum, item) => sum + item.quantity, 0));
  } catch {
    return { ok: false, error: "failed" };
  }
}
