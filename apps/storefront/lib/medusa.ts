import "server-only";
import Medusa from "@medusajs/js-sdk";
import type { HttpTypes } from "@medusajs/types";
import type { Locale } from "@/i18n/routing";

/**
 * Where the Medusa backend is reached.
 * - On Vercel: BACKEND_URL, the private address of the `backend` service, injected by the binding in vercel.json
 *   (available at runtime in server code, not during the build and not in middleware).
 * - Elsewhere: MEDUSA_BACKEND_URL, or the local development server.
 */
export const BACKEND_URL = process.env.BACKEND_URL ?? process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000";

/** The Medusa backend. Only the server talks to it; the browser never sees the publishable key. */
export const medusa = new Medusa({
  baseUrl: BACKEND_URL,
  publishableKey: process.env.MEDUSA_PUBLISHABLE_KEY,
});

/** The storefront languages mapped to the Medusa locales (Swiss German is the base content). */
export const MEDUSA_LOCALE: Record<Locale, string> = { de: "de-CH", en: "en-GB" };

/** Asks Medusa for the translated content (products, frames, shipping) of a language. */
export const localeHeaders = (locale: Locale) => ({ "x-medusa-locale": MEDUSA_LOCALE[locale] });

let regionRequest: Promise<HttpTypes.StoreRegion> | null = null;

/** The shop's single region (Switzerland, CHF). Cached for the lifetime of the server process. */
export function getRegion(): Promise<HttpTypes.StoreRegion> {
  regionRequest ??= medusa.store.region
    .list({ limit: 1 })
    .then(({ regions }) => {
      if (!regions[0]) throw new Error("The Medusa store has no region. Run `medusa db:migrate` in the backend.");
      return regions[0];
    })
    .catch((error) => {
      regionRequest = null;
      throw error;
    });
  return regionRequest;
}

/** True when the error is Medusa's "not found" answer. */
export function isNotFound(error: unknown): boolean {
  return typeof error === "object" && error !== null && "status" in error && error.status === 404;
}
