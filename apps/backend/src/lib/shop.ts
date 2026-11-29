/**
 * Shop-wide constants shared by the migration seed and the demo seed.
 */

/** The storefront's two languages. The product data itself is stored in German; English comes from translations. */
export const LOCALES = { german: "de-CH", english: "en-GB" } as const

export const CURRENCY = "chf"

/** Switzerland and Liechtenstein both pay in Swiss francs. */
export const COUNTRIES = ["ch", "li"]

/** Flat, insured shipping for a painting inside Switzerland / Liechtenstein, in CHF. Editable in the admin. */
export const SHIPPING_PRICE = 25

/** Bank transfer runs through Medusa's built-in manual payment provider. */
export const BANK_TRANSFER_PROVIDER = "pp_system_default"
export const STRIPE_PROVIDER = "pp_stripe_stripe"
export const PAYPAL_PROVIDER = "pp_paypal_paypal"

/**
 * The frame choices of every painting. They become the values of the product option "Rahmen" (frame),
 * one product variant each. `key` and `color` are stored in the variant metadata for the storefront's swatches.
 */
export const FRAMES = [
  { key: "none", de: "Ohne Rahmen", en: "Without frame", color: null },
  { key: "black", de: "Schwarz", en: "Black", color: "#1c1c1c" },
  { key: "white", de: "Weiss", en: "White", color: "#f4f2ee" },
  { key: "oak", de: "Eiche natur", en: "Natural oak", color: "#c49a6c" },
] as const

export type FrameKey = (typeof FRAMES)[number]["key"]
