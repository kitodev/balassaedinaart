import type { Metadata } from "next";
import { pageAlternates } from "@/i18n/metadata";
import { routing, type Locale } from "@/i18n/routing";
import { localeUrl } from "@/lib/config";
import type { Painting } from "@/lib/paintings/map";
import { site } from "@/lib/site";

/** Shared preview picture (1200×630) for links on social media and chat apps when a page has no own picture. */
export const DEFAULT_SHARE_IMAGE = { url: "/images/og.jpg", width: 1200, height: 630 };

const OG_LOCALE: Record<Locale, string> = { de: "de_CH", en: "en_GB" };

type PageSeo = {
  locale: Locale;
  /** The path without the language prefix, e.g. "/gallery" */
  path: string;
  title: string;
  description?: string;
  images?: { url: string; width?: number; height?: number; alt?: string }[];
  /** Keep the page out of search results (cart, account …) */
  noIndex?: boolean;
};

/**
 * Everything search engines and social networks read from a page: title, description, canonical URL,
 * the other language versions (hreflang) and the Open Graph / Twitter preview.
 */
export function pageMetadata({ locale, path, title, description, images, noIndex }: PageSeo): Metadata {
  const shareImages = images?.length ? images : [{ ...DEFAULT_SHARE_IMAGE, alt: site.name }];
  return {
    title,
    description,
    alternates: pageAlternates(locale, path),
    openGraph: {
      type: "website",
      siteName: site.name,
      url: localeUrl(locale, path),
      title,
      description,
      locale: OG_LOCALE[locale],
      alternateLocale: routing.locales.filter((other) => other !== locale).map((other) => OG_LOCALE[other]),
      images: shareImages,
    },
    twitter: { card: "summary_large_image", title, description, images: shareImages.map((image) => image.url) },
    ...(noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

/* ---------- Structured data (schema.org JSON-LD) ---------- */

export const organizationId = () => `${site.url}/#organization`;
export const artistId = () => `${site.url}/#artist`;
export const websiteId = () => `${site.url}/#website`;

export function websiteJsonLd(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": websiteId(),
    name: site.name,
    url: localeUrl(locale, "/"),
    inLanguage: routing.locales.map((entry) => (entry === "de" ? "de-CH" : "en")),
    publisher: { "@id": organizationId() },
  };
}

/** The breadcrumb trail shown on the page, so search results can show it instead of the URL. */
export function breadcrumbJsonLd(locale: Locale, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: localeUrl(locale, item.path),
    })),
  };
}

/** A page that lists paintings (shop, past works). */
export function collectionJsonLd(
  locale: Locale,
  page: { path: string; name: string; description?: string },
  paintings: Painting[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: page.name,
    description: page.description,
    url: localeUrl(locale, page.path),
    inLanguage: locale === "de" ? "de-CH" : "en",
    isPartOf: { "@id": websiteId() },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: paintings.length,
      itemListElement: paintings.map((painting, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: localeUrl(locale, `/gallery/${painting.handle}`),
        name: painting.title,
      })),
    },
  };
}

/** The artist (about page). */
export function artistJsonLd(locale: Locale, jobTitle: string, description?: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: localeUrl(locale, "/about"),
    mainEntity: {
      "@type": "Person",
      "@id": artistId(),
      name: site.artist,
      jobTitle,
      description,
      image: `${site.url}/images/artist.webp`,
      url: localeUrl(locale, "/about"),
      sameAs: [site.instagram, site.pinterest],
      worksFor: { "@id": organizationId() },
    },
  };
}

export function contactJsonLd(locale: Locale, name: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name,
    url: localeUrl(locale, "/contact"),
    mainEntity: {
      "@id": organizationId(),
      "@type": "Organization",
      name: site.name,
      email: site.email,
      contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: site.email },
    },
  };
}
