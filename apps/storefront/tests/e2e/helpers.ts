import type { Page } from "@playwright/test";
import { expect } from "./fixtures";

export const BUYER = {
  name: "Anna Muster",
  email: "anna@example.ch",
  phone: "+41 44 123 45 67",
  zip: "8001",
  city: "Zürich",
  address: "Bahnhofstrasse 10",
};

/** The demo paintings (prices in CHF; frame surcharges as seeded). */
export const PAINTINGS = {
  dawn: { handle: "golden-dawn", title: "Golden Dawn", price: 480, frame: 60 },
  sea: { handle: "quiet-sea", title: "Quiet Sea", price: 360, frame: 50 },
  rose: { handle: "rose-garden", title: "Rose Garden", price: 260, frame: 45 },
  lavender: { handle: "lavender-dream", title: "Lavender Dream", price: 220, frame: null },
  sold: { handle: "midnight-gold", title: "Midnight Gold", price: 540, frame: 55 },
} as const;

/** The public pages are mostly tested in English (/en/...); the German default is covered in languages.spec.ts. */
export const EN = "/en";

/** An amount as the shop shows it, e.g. "CHF 1’480" (same formatting as the storefront). */
export const chf = (amount: number) =>
  new Intl.NumberFormat("de-CH", { style: "currency", currency: "CHF", maximumFractionDigits: 0 }).format(amount);

export async function addToCart(page: Page, handle: string, frame?: string) {
  await page.goto(`${EN}/gallery/${handle}`);
  if (frame) await page.getByRole("radio", { name: new RegExp(`${frame} frame`) }).check();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Added to your cart" })).toBeVisible();
}

export async function fillCheckoutForm(page: Page, method: "paypal" | "transfer") {
  await page.goto(`${EN}/checkout`);
  await page.getByLabel("Full name").fill(BUYER.name);
  await page.getByLabel("E-mail").fill(BUYER.email);
  await page.getByLabel("Phone").fill(BUYER.phone);
  await page.getByLabel("Postal code").fill(BUYER.zip);
  await page.getByLabel("City").fill(BUYER.city);
  await page.getByLabel("Street, house number").fill(BUYER.address);
  await page.getByRole("radio", { name: method === "paypal" ? /^PayPal/ : /Bank transfer/ }).check();
  await page.getByLabel(/terms and conditions/).check();
}
