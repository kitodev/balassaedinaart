import type { MetadataRoute } from "next";
import { localeUrl } from "@/lib/config";
import { getPaintings } from "@/lib/paintings";
import { infoPages } from "@/lib/site";
import { routing } from "@/i18n/routing";

export const dynamic = "force-dynamic";

type Entry = MetadataRoute.Sitemap[number];

/** One sitemap entry per language version, each pointing at all of its alternates. */
function localized(path: string, extra: Omit<Entry, "url" | "alternates"> = {}): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(routing.locales.map((locale) => [locale, localeUrl(locale, path)]));
  return routing.locales.map((locale) => ({ url: localeUrl(locale, path), alternates: { languages }, ...extra }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paintings = await getPaintings(routing.defaultLocale).catch(() => []);
  const staticPages = ["/", "/gallery", "/sold", "/about", "/contact"].flatMap((path) =>
    localized(path, { changeFrequency: "weekly", priority: path === "/" ? 1 : 0.8 }),
  );
  const paintingPages = paintings.flatMap((painting) =>
    localized(`/gallery/${painting.handle}`, {
      lastModified: painting.updatedAt ?? undefined,
      changeFrequency: "monthly",
      priority: painting.available ? 0.9 : 0.4,
    }),
  );
  const legalPages = infoPages.flatMap((slug) => localized(`/info/${slug}`, { priority: 0.2 }));
  return [...staticPages, ...paintingPages, ...legalPages];
}
