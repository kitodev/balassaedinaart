import "server-only";
import type { HttpTypes } from "@medusajs/types";
import { cookies } from "next/headers";
import type { Locale } from "@/i18n/routing";
import { customerHeaders } from "@/lib/customer";
import { MEDUSA_LOCALE, getRegion, isNotFound, localeHeaders, medusa } from "@/lib/medusa";

/** The id of the visitor's Medusa cart lives in an http-only cookie; the cart itself is stored in Medusa. */
export const CART_COOKIE = "bea_cart";
/** The number of pieces in the cart, so the header badge needs no backend call on every page view. */
export const CART_COUNT_COOKIE = "bea_cart_count";
const CART_MAX_AGE = 60 * 60 * 24 * 30;

export const CART_FIELDS = [
  "id",
  "email",
  "customer_id",
  "locale",
  "currency_code",
  "completed_at",
  "total",
  "item_total",
  "shipping_total",
  "*items",
  "*shipping_address",
  "*shipping_methods",
  "*payment_collection",
  "*payment_collection.payment_sessions",
].join(",");

export type CartLine = {
  id: string;
  productId: string;
  variantId: string;
  handle: string;
  title: string;
  /** The frame (variant) name in the cart's language */
  frame: string;
  image: string | null;
  quantity: number;
  unitPrice: number;
  total: number;
};

export type CartView = {
  id: string;
  lines: CartLine[];
  itemTotal: number;
  shipping: number;
  total: number;
  currency: string;
};

export function toCartView(cart: HttpTypes.StoreCart): CartView {
  return {
    id: cart.id,
    lines: (cart.items ?? []).map((item) => ({
      id: item.id,
      productId: item.product_id ?? "",
      variantId: item.variant_id ?? "",
      handle: item.product_handle ?? "",
      title: item.product_title ?? item.title,
      frame: item.variant_title ?? "",
      image: item.thumbnail ?? null,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      total: item.total ?? item.unit_price * item.quantity,
    })),
    itemTotal: cart.item_total ?? 0,
    shipping: cart.shipping_total ?? 0,
    total: cart.total ?? 0,
    currency: (cart.currency_code ?? "chf").toUpperCase(),
  };
}

export async function cartId(): Promise<string | undefined> {
  return (await cookies()).get(CART_COOKIE)?.value;
}

/** Only callable from a server action or route handler (cookies can only be changed there). */
export async function rememberCart(id: string) {
  (await cookies()).set(CART_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_MAX_AGE,
  });
}

export async function forgetCart() {
  const jar = await cookies();
  jar.delete(CART_COOKIE);
  jar.delete(CART_COUNT_COOKIE);
}

/** Stores the badge number after a cart change. Only callable from a server action or route handler. */
export async function rememberCartCount(count: number) {
  (await cookies()).set(CART_COUNT_COOKIE, String(count), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_MAX_AGE,
  });
}

/** The visitor's open cart, or null (no cart yet, a completed or an unknown one). */
export async function getCart(locale: Locale): Promise<HttpTypes.StoreCart | null> {
  const id = await cartId();
  if (!id) return null;
  try {
    const { cart } = await medusa.store.cart.retrieve(id, { fields: CART_FIELDS }, localeHeaders(locale));
    return cart.completed_at ? null : cart;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

/**
 * The cart in the requested language. Medusa stores line item titles in the cart's language, so when the
 * visitor switched languages the cart is switched too (the item titles follow).
 */
export async function getCartInLanguage(locale: Locale): Promise<HttpTypes.StoreCart | null> {
  const cart = await getCart(locale);
  // `locale` is not in the StoreCart type of this Medusa version yet, but the API returns it.
  if (!cart || (cart as { locale?: string | null }).locale === MEDUSA_LOCALE[locale]) return cart;
  const { cart: updated } = await medusa.store.cart.update(
    cart.id,
    { locale: MEDUSA_LOCALE[locale] },
    { fields: CART_FIELDS },
    localeHeaders(locale),
  );
  return updated;
}

export async function createCart(locale: Locale): Promise<HttpTypes.StoreCart> {
  const region = await getRegion();
  const { cart } = await medusa.store.cart.create(
    // The country is known up front (the shop ships within Switzerland), so the shipping price can be shown in the cart.
    { region_id: region.id, locale: MEDUSA_LOCALE[locale], shipping_address: { country_code: "ch" } },
    { fields: CART_FIELDS },
    // A logged-in customer's cart is linked to their account right away.
    { ...localeHeaders(locale), ...(await customerHeaders()) },
  );
  await rememberCart(cart.id);
  return cart;
}

/** The number of pieces in a cart (the header badge). */
export const itemCount = (cart: HttpTypes.StoreCart | null) =>
  (cart?.items ?? []).reduce((sum, item) => sum + item.quantity, 0);

export async function cartCount(locale: Locale): Promise<number> {
  const jar = await cookies();
  if (!jar.get(CART_COOKIE)) return 0;
  // Written by the cart actions; the cart page corrects it if the cart changed elsewhere.
  const remembered = Number(jar.get(CART_COUNT_COOKIE)?.value);
  if (Number.isInteger(remembered) && remembered >= 0) return remembered;
  try {
    return itemCount(await getCart(locale));
  } catch {
    // The header must render even if the backend is briefly unreachable.
    return 0;
  }
}

/** The price of the shop's shipping option for this cart (null when none applies). */
export async function shippingPrice(cart: HttpTypes.StoreCart, locale: Locale): Promise<number | null> {
  try {
    const { shipping_options } = await medusa.store.fulfillment.listCartOptions(
      { cart_id: cart.id },
      localeHeaders(locale),
    );
    const amount = shipping_options[0]?.amount;
    return typeof amount === "number" ? amount : null;
  } catch {
    return null;
  }
}
