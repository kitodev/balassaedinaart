import "server-only";
import type { Locale } from "@/i18n/routing";
import { getRegion, localeHeaders, medusa } from "@/lib/medusa";
import { remember } from "@/lib/memo";
import { PRODUCT_FIELDS, toPainting, type Painting } from "./map";

export type PaintingFilter = { status?: "for-sale" | "sold"; featured?: boolean; limit?: number };

/** Cache key prefix of the catalogue (cleared after an order, see lib/checkout.ts). */
export const CATALOG_KEY = "paintings:";

/**
 * All published paintings in one language, in one request (a painter's catalogue is small).
 * Remembered for a few seconds: every page needs it, and Medusa checks the stock again when adding to the cart.
 */
function allPaintings(locale: Locale): Promise<Painting[]> {
  return remember(
    CATALOG_KEY + locale,
    async () => {
      const region = await getRegion();
      const { products } = await medusa.store.product.list(
        { region_id: region.id, fields: PRODUCT_FIELDS, limit: 500, order: "created_at" },
        localeHeaders(locale),
      );
      return products.map(toPainting);
    },
    undefined,
    { shared: true },
  );
}

export async function getPaintings(locale: Locale, filter: PaintingFilter = {}): Promise<Painting[]> {
  let paintings = await allPaintings(locale);
  if (filter.status === "for-sale") paintings = paintings.filter((painting) => painting.available);
  if (filter.status === "sold") paintings = paintings.filter((painting) => !painting.available);
  if (filter.featured) paintings = paintings.filter((painting) => painting.featured);
  return filter.limit ? paintings.slice(0, filter.limit) : paintings;
}

export async function getPaintingByHandle(handle: string, locale: Locale): Promise<Painting | null> {
  return (await allPaintings(locale)).find((painting) => painting.handle === handle) ?? null;
}
