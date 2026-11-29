import { defineRouting } from "next-intl/routing";

/** German is the default language and lives at the root; English lives under /en. */
export const routing = defineRouting({
  locales: ["de", "en"],
  defaultLocale: "de",
  localePrefix: "as-needed",
  // German is the default for everybody; visitors switch to English with the language switcher.
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];

export const isLocale = (value: string | undefined | null): value is Locale =>
  routing.locales.some((locale) => locale === value);

/** The path of a page in the given language (German has no prefix). */
export function localePath(locale: Locale, path: string): string {
  if (locale === routing.defaultLocale) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

export const intlLocaleTag: Record<Locale, string> = { de: "de-CH", en: "en-CH" };
