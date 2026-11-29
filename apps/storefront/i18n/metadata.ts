import type { Metadata } from "next";
import { localePath, routing, type Locale } from "./routing";

/** Canonical URL and hreflang alternates of a page, so search engines connect both languages. */
export function pageAlternates(locale: Locale, path: string): NonNullable<Metadata["alternates"]> {
  return {
    canonical: localePath(locale, path),
    languages: {
      ...Object.fromEntries(routing.locales.map((entry) => [entry, localePath(entry, path)])),
      "x-default": localePath(routing.defaultLocale, path),
    },
  };
}
