import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { artistJsonLd, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/about",
    title: t("metaTitle"),
    description: t("metaDescription", { artist: site.artist }),
  });
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const jsonLd = await getTranslations("jsonld");

  return (
    <article className="container-page py-16">
      <header className="mb-14 text-center">
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">{site.artist}</h1>
      </header>

      <div className="grid items-start gap-12 md:grid-cols-2">
        <figure className="relative aspect-[4/5] overflow-hidden bg-sand">
          <Image
            src="/images/artist.webp"
            alt={t("imageAlt", { artist: site.artist })}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
            priority
          />
        </figure>
        <div className="prose-art text-lg text-muted">
          {/* Replace these texts with Edina's own story */}
          <p>{t("intro", { artist: site.artist })}</p>
          <h2 className="text-ink">{t("techniqueTitle")}</h2>
          <p>{t("techniqueText")}</p>
          <h2 className="text-ink">{t("uniqueTitle")}</h2>
          <p>{t("uniqueText")}</p>
          <Link href="/gallery" className="btn mt-4">
            {t("cta")}
          </Link>
        </div>
      </div>
      <JsonLd
        data={artistJsonLd(locale as Locale, jsonLd("jobTitle"), t("metaDescription", { artist: site.artist }))}
      />
    </article>
  );
}
