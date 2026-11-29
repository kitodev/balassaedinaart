import { ADMIN_EMAIL, ADMIN_PASSWORD, BACKEND_URL, PAYPAL_URL } from "./env";
import type { MockPayPalState } from "../support/mock-paypal";

/** Small client for the Medusa admin API, used to check and reset the shop between tests. */
let token: string | null = null;

async function adminToken(): Promise<string> {
  if (token) return token;
  const response = await fetch(`${BACKEND_URL}/auth/user/emailpass`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  token = ((await response.json()) as { token: string }).token;
  return token;
}

export async function admin<T = Record<string, unknown>>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${await adminToken()}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`);
  return response.json() as Promise<T>;
}

type Order = {
  id: string;
  status: string;
  payment_status: string;
  total: number;
  email: string;
  items: { product_handle: string; variant_title: string }[];
};

export async function orders(): Promise<Order[]> {
  const { orders } = await admin<{ orders: Order[] }>(
    "/admin/orders?limit=100&order=-created_at&fields=id,status,payment_status,total,email,*items",
  );
  return orders;
}

/** The orders placed in the current test (earlier tests' orders are cancelled by the reset). */
export const openOrders = async () => (await orders()).filter((order) => order.status !== "canceled");

export const latestOrder = async () => (await orders())[0];

/** How many pieces of the painting can still be sold (all its frame variants share one inventory item). */
export async function stock(handle: string): Promise<number> {
  const { inventory_items } = await admin<{
    inventory_items: { location_levels: { available_quantity: number }[] }[];
  }>(`/admin/inventory-items?sku=${handle}&fields=id,*location_levels`);
  return inventory_items[0]?.location_levels.reduce((sum, level) => sum + level.available_quantity, 0) ?? 0;
}

/** Back to the seeded state: open orders cancelled (releases their reservations), every painting but one in stock. */
export async function resetShop(sold = ["midnight-gold"]) {
  for (const order of await orders()) {
    if (order.status !== "canceled") await admin(`/admin/orders/${order.id}/cancel`, {});
  }
  const { inventory_items } = await admin<{
    inventory_items: { id: string; sku: string; location_levels: { location_id: string }[] }[];
  }>("/admin/inventory-items?limit=100&fields=id,sku,*location_levels");
  for (const item of inventory_items) {
    for (const level of item.location_levels) {
      await admin(`/admin/inventory-items/${item.id}/location-levels/${level.location_id}`, {
        stocked_quantity: sold.includes(item.sku) ? 0 : 1,
      });
    }
  }
  await fetch(`${PAYPAL_URL}/__reset`, { method: "POST" });
}

/** Sets how many pieces of a painting are in stock (e.g. several prints of one motif). */
export async function setStock(handle: string, quantity: number) {
  const { inventory_items } = await admin<{
    inventory_items: { id: string; location_levels: { location_id: string }[] }[];
  }>(`/admin/inventory-items?sku=${handle}&fields=id,*location_levels`);
  const [item] = inventory_items;
  await admin(`/admin/inventory-items/${item.id}/location-levels/${item.location_levels[0].location_id}`, {
    stocked_quantity: quantity,
  });
}

export async function contactMessages() {
  const { messages } = await admin<{ messages: { name: string; subject: string; body: string; locale: string }[] }>(
    "/admin/contact-messages",
  );
  return messages;
}

export const paypalState = async (): Promise<MockPayPalState> => (await fetch(`${PAYPAL_URL}/__state`)).json();
