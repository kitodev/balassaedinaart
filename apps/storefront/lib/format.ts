import { intlLocaleTag, type Locale } from "@/i18n/routing";

/** The shop sells in Swiss francs (configured in Medusa); amounts from Medusa carry their own currency too. */
export const CURRENCY = "CHF";

/** Formats an amount in the shop currency, e.g. "CHF 480" – with Swiss number formatting ("CHF 1’480"). */
export function formatPrice(amount: number, locale: Locale = "de", currency: string = CURRENCY) {
  return new Intl.NumberFormat(intlLocaleTag[locale], {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** "80 × 100 cm" – Swiss formatting uses a decimal point in both languages ("50.5 × 60 cm"). */
export function formatSize(w: number, h: number, d?: number | null, locale: Locale = "de") {
  const format = new Intl.NumberFormat(intlLocaleTag[locale], { maximumFractionDigits: 1 });
  return `${format.format(w)} × ${format.format(h)}${d ? ` × ${format.format(d)}` : ""} cm`;
}
