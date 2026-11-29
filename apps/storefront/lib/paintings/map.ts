import type { HttpTypes } from "@medusajs/types";

/** The frame choices; the order is the order shown on the painting page. */
export const FRAME_KEYS = ["none", "black", "white", "oak"] as const;
export type FrameKey = (typeof FRAME_KEYS)[number];

export type FrameVariant = {
  variantId: string;
  frame: FrameKey;
  /** The frame name in the requested language, e.g. "Black" / "Schwarz" (from Medusa translations) */
  label: string;
  color: string | null;
  price: number;
  /** Pieces that can still be bought (all frame variants of a painting share one stock) */
  stock: number;
};

export type PaintingImage = { url: string; alt: string };

/** A painting as the storefront shows it, built from a Medusa product in one language. */
export type Painting = {
  id: string;
  handle: string;
  title: string;
  subtitle: string;
  description: string;
  technique: string;
  widthCm: number | null;
  heightCm: number | null;
  depthCm: number | null;
  year: number | null;
  images: PaintingImage[];
  /** Still in stock */
  available: boolean;
  /** Pieces left – usually 1 for an original, more for e.g. prints. `UNLIMITED` when stock is not tracked */
  stock: number;
  featured: boolean;
  /** The price without a frame */
  price: number;
  currency: string;
  /** The frame variants; a single "none" entry when the painting cannot be framed */
  frames: FrameVariant[];
  updatedAt: string | null;
};

export const PRODUCT_FIELDS = [
  "id",
  "handle",
  "title",
  "subtitle",
  "description",
  "material",
  "width",
  "height",
  "length",
  "thumbnail",
  "metadata",
  "updated_at",
  "*images",
  "collection.handle",
  "*variants",
  "+variants.inventory_quantity",
  "+variants.metadata",
  "*variants.calculated_price",
].join(",");

export const FEATURED_COLLECTION = "featured";

/** Stands for "stock not tracked" (a variant without inventory management). */
export const UNLIMITED = 999;

const isFrameKey = (value: unknown): value is FrameKey => FRAME_KEYS.includes(value as FrameKey);

function stockOf(variant: HttpTypes.StoreProductVariant): number {
  return variant.manage_inventory === false ? UNLIMITED : Math.max(0, variant.inventory_quantity ?? 0);
}

function toFrame(variant: HttpTypes.StoreProductVariant): FrameVariant {
  const metadata = variant.metadata ?? {};
  return {
    variantId: variant.id,
    frame: isFrameKey(metadata.frame) ? metadata.frame : "none",
    label: variant.title ?? "",
    color: typeof metadata.color === "string" ? metadata.color : null,
    price: variant.calculated_price?.calculated_amount ?? 0,
    stock: stockOf(variant),
  };
}

/** Converts a Medusa product into a painting. Images without a URL are skipped; variants sorted by frame. */
export function toPainting(product: HttpTypes.StoreProduct): Painting {
  const variants = product.variants ?? [];
  const frames = variants
    .map(toFrame)
    .sort((a, b) => FRAME_KEYS.indexOf(a.frame) - FRAME_KEYS.indexOf(b.frame) || a.price - b.price);
  const year = Number(product.metadata?.year);
  const images = (product.images ?? []).filter((image) => image.url);
  const gallery = images.length ? images.map((image) => image.url) : product.thumbnail ? [product.thumbnail] : [];

  return {
    id: product.id,
    handle: product.handle ?? product.id,
    title: product.title ?? "",
    subtitle: product.subtitle ?? "",
    description: product.description ?? "",
    technique: product.material ?? "",
    widthCm: product.width ?? null,
    heightCm: product.height ?? null,
    depthCm: product.length ?? null,
    year: Number.isInteger(year) && year > 0 ? year : null,
    images: gallery.map((url) => ({ url, alt: product.title ?? "" })),
    available: frames.some((frame) => frame.stock > 0),
    stock: Math.max(0, ...frames.map((frame) => frame.stock)),
    featured: product.collection?.handle === FEATURED_COLLECTION,
    price: frames[0]?.price ?? 0,
    currency: (variants[0]?.calculated_price?.currency_code ?? "chf").toUpperCase(),
    frames,
    updatedAt: (product.updated_at as string | undefined) ?? null,
  };
}

/** The surcharge of a frame compared with the painting without a frame. */
export const frameSurcharge = (painting: Pick<Painting, "price">, frame: FrameVariant) => frame.price - painting.price;
