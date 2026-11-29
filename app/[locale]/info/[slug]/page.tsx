import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { pageAlternates } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";
import { infoPages, site, type InfoPage } from "@/lib/site";

// IMPORTANT: these are sample texts – replace them with content checked by a lawyer / accountant before going live.

type Section = { heading: string; text: string };

const isInfoPage = (slug: string): slug is InfoPage => infoPages.some((page) => page === slug);

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => infoPages.map((slug) => ({ locale, slug })));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/info/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale) || !isInfoPage(slug)) return {};
  const t = await getTranslations({ locale, namespace: "info" });
  return { title: t(`${slug}.title`), alternates: pageAlternates(locale, `/info/${slug}`) };
}

export default async function InfoPageRoute({ params }: PageProps<"/[locale]/info/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale) || !isInfoPage(slug)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("info");
  const sections = t.raw(`${slug}.sections`) as Section[];
  const values = { site: site.name, artist: site.artist, email: site.email };

  return (
    <article className="container-page max-w-3xl py-16">
      <h1 className="mb-8 text-4xl sm:text-5xl">{t(`${slug}.title`)}</h1>
      <div className="prose-art text-muted [&_h2]:text-ink">
        {sections.map((section, index) => (
          <section key={index}>
            {section.heading && <h2>{section.heading}</h2>}
            <p>{section.text.replace(/\{(\w+)\}/g, (_, key: keyof typeof values) => values[key] ?? "")}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
