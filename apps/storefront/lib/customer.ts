import "server-only";
import type { HttpTypes } from "@medusajs/types";
import { cookies } from "next/headers";
import type { Locale } from "@/i18n/routing";
import { isNotFound, localeHeaders, medusa } from "@/lib/medusa";

/** The customer's Medusa session token lives in an http-only cookie; the browser never sees it. */
export const CUSTOMER_COOKIE = "bea_customer";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export async function customerToken(): Promise<string | undefined> {
  return (await cookies()).get(CUSTOMER_COOKIE)?.value;
}

/** Headers for a Medusa request on behalf of the logged-in customer (empty when nobody is logged in). */
export async function customerHeaders(): Promise<Record<string, string>> {
  const token = await customerToken();
  return token ? { authorization: `Bearer ${token}` } : {};
}

/** Only callable from a server action or route handler. */
export async function rememberCustomer(token: string) {
  (await cookies()).set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function forgetCustomer() {
  (await cookies()).delete(CUSTOMER_COOKIE);
}

/** The logged-in customer, or null (not logged in, or the session expired). */
export async function getCustomer(): Promise<HttpTypes.StoreCustomer | null> {
  const headers = await customerHeaders();
  if (!headers.authorization) return null;
  try {
    const { customer } = await medusa.store.customer.retrieve({}, headers);
    return customer;
  } catch {
    return null;
  }
}

export type CustomerOrder = {
  id: string;
  number: number;
  date: string;
  total: number;
  currency: string;
  status: "open" | "paid" | "cancelled";
};

/** The customer's orders, newest first. */
export async function getCustomerOrders(locale: Locale): Promise<CustomerOrder[]> {
  const headers = await customerHeaders();
  if (!headers.authorization) return [];
  try {
    const { orders } = await medusa.store.order.list(
      { limit: 50, order: "-created_at", fields: "id,display_id,created_at,total,currency_code,status,payment_status" },
      { ...headers, ...localeHeaders(locale) },
    );
    return orders.map((order) => ({
      id: order.id,
      number: order.display_id ?? 0,
      date: String(order.created_at),
      total: order.total,
      currency: order.currency_code.toUpperCase(),
      status:
        order.status === "canceled"
          ? ("cancelled" as const)
          : order.payment_status === "captured"
            ? ("paid" as const)
            : ("open" as const),
    }));
  } catch (error) {
    if (isNotFound(error)) return [];
    throw error;
  }
}
