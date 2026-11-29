import type { HttpTypes } from "@medusajs/types";
import { describe, expect, it } from "vitest";
import { UNLIMITED, frameSurcharge, toPainting } from "@/lib/paintings/map";

function variant(frame: string, price: number, title: string, stock = 1, color: string | null = null) {
  return {
    id: `variant_${frame}`,
    title,
    manage_inventory: true,
    inventory_quantity: stock,
    metadata: { frame, color },
    calculated_price: { calculated_amount: price, currency_code: "chf" },
  } as unknown as HttpTypes.StoreProductVariant;
}

function product(overrides: Partial<HttpTypes.StoreProduct> = {}): HttpTypes.StoreProduct {
  return {
    id: "prod_1",
    handle: "golden-dawn",
    title: "Golden Dawn",
    subtitle: "Warm earth tones",
    description: "Layers of acrylic",
    material: "Acrylic on canvas",
    width: 80,
    height: 100,
    length: 3.8,
    thumbnail: "http://localhost:9000/static/a.webp",
    metadata: { year: 2026 },
    images: [
      { id: "img_1", url: "http://localhost:9000/static/a.webp" },
      { id: "img_2", url: "http://localhost:9000/static/b.webp" },
    ],
    collection: { handle: "featured" },
    variants: [
      variant("oak", 540, "Natural oak", 1, "#c49a6c"),
      variant("none", 480, "Without frame"),
      variant("black", 540, "Black", 1, "#1c1c1c"),
    ],
    ...overrides,
  } as unknown as HttpTypes.StoreProduct;
}

describe("toPainting", () => {
  it("maps the Medusa product fields", () => {
    expect(toPainting(product())).toMatchObject({
      id: "prod_1",
      handle: "golden-dawn",
      title: "Golden Dawn",
      subtitle: "Warm earth tones",
      technique: "Acrylic on canvas",
      widthCm: 80,
      heightCm: 100,
      depthCm: 3.8,
      year: 2026,
      featured: true,
      available: true,
      currency: "CHF",
    });
  });

  it("orders the frames: without frame first, then black, white, oak; the price is the unframed one", () => {
    const painting = toPainting(product());
    expect(painting.frames.map((frame) => frame.frame)).toEqual(["none", "black", "oak"]);
    expect(painting.price).toBe(480);
    expect(frameSurcharge(painting, painting.frames[1])).toBe(60);
    expect(painting.frames[1]).toMatchObject({ label: "Black", color: "#1c1c1c", variantId: "variant_black" });
  });

  it("reports the stock: per frame and for the painting (shared inventory, e.g. 3 prints)", () => {
    const prints = toPainting(
      product({ variants: [variant("none", 90, "Without frame", 3), variant("black", 120, "Black", 3)] }),
    );
    expect(prints.stock).toBe(3);
    expect(prints.frames.map((frame) => frame.stock)).toEqual([3, 3]);
  });

  it("a variant without inventory management counts as plenty in stock", () => {
    const unmanaged = { ...variant("none", 100, "x", 0), manage_inventory: false } as HttpTypes.StoreProductVariant;
    expect(toPainting(product({ variants: [unmanaged] })).stock).toBe(UNLIMITED);
  });

  it("a painting is sold when no variant has stock left (they share one inventory item)", () => {
    const sold = product({ variants: [variant("none", 480, "Without frame", 0), variant("black", 540, "Black", 0)] });
    expect(toPainting(sold).available).toBe(false);
  });

  it("a variant without inventory management counts as available", () => {
    const unmanaged = product({
      variants: [{ ...variant("none", 100, "x", 0), manage_inventory: false } as HttpTypes.StoreProductVariant],
    });
    expect(toPainting(unmanaged).available).toBe(true);
  });

  it("falls back to the thumbnail when there are no images, and tolerates missing fields", () => {
    const painting = toPainting(
      product({ images: [], metadata: null, collection: null, width: null, subtitle: null, material: null }),
    );
    expect(painting.images).toEqual([{ url: "http://localhost:9000/static/a.webp", alt: "Golden Dawn" }]);
    expect(painting).toMatchObject({ year: null, featured: false, widthCm: null, subtitle: "", technique: "" });
  });

  it("an unknown frame key in the metadata is treated as 'without frame'", () => {
    const painting = toPainting(product({ variants: [variant("gold", 500, "Gold")] }));
    expect(painting.frames[0].frame).toBe("none");
  });
});
