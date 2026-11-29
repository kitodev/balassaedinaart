import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PaintingGrid } from "@/components/PaintingGrid";
import { pageAlternates } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getPublishedPaintings, localizePainting } from "@/lib/paintings";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: pageAlternates(locale as Locale, "/") };
}

type Promise_ = { title: string; text: string };

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  let featured = await getPublishedPaintings({ status: "for-sale", featured: true, limit: 6 });
  if (featured.length < 3) featured = await getPublishedPaintings({ status: "for-sale", limit: 6 });
  const paintings = featured.map((p) => localizePainting(p, locale as Locale));
  const promises = t.raw("promises") as Promise_[];

  return (
    <>
      <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
        <Image src="/images/hero.webp" alt="" fill priority sizes="100vw" className="-z-10 object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-paper/90 via-paper/60 to-transparent" />
        <div className="container-page flex min-h-[78vh] flex-col justify-center py-24">
          <p className="eyebrow">{t("heroEyebrow")}</p>
          <h1 id="hero-title" className="mt-4 max-w-2xl text-5xl leading-[1.05] sm:text-7xl">
            {t("heroTitle")}
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted">{t("heroText")}</p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href="/gallery" className="btn">
              {t("heroShop")}
            </Link>
            <Link href="/contact" className="btn-outline">
              {t("heroCommission")}
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="intro-title" className="container-page grid items-center gap-12 py-24 md:grid-cols-2">
        <div className="relative aspect-[4/5] overflow-hidden bg-sand">
          <Image
            src="/images/artist.webp"
            alt={t("introImageAlt", { artist: site.artist })}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div>
          <p className="eyebrow">{t("introEyebrow")}</p>
          <h2 id="intro-title" className="mt-4 text-4xl sm:text-5xl">
            {t("introTitle", { artist: site.artist })}
          </h2>
          <div className="mt-6 space-y-4 text-lg text-muted">
            <p>{t("introP1")}</p>
            <p>{t("introP2")}</p>
          </div>
          <Link href="/about" className="btn-outline mt-8">
            {t("introCta")}
          </Link>
        </div>
      </section>

      <section aria-labelledby="featured-title" className="bg-sand/50 py-24">
        <div className="container-page">
          <header className="mb-14 text-center">
            <p className="eyebrow">{t("featuredEyebrow")}</p>
            <h2 id="featured-title" className="mt-3 text-4xl sm:text-5xl">
              {t("featuredTitle")}
            </h2>
          </header>
          {paintings.length > 0 ? (
            <PaintingGrid paintings={paintings} />
          ) : (
            <p className="text-center text-muted">{t("featuredEmpty")}</p>
          )}
          <div className="mt-14 text-center">
            <Link href="/gallery" className="btn">
              {t("featuredAll")}
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="promise-title" className="container-page py-24">
        <h2 id="promise-title" className="sr-only">
          {t("promisesTitle")}
        </h2>
        <ul className="grid gap-10 text-center md:grid-cols-3">
          {promises.map((promise) => (
            <li key={promise.title}>
              <h3 className="text-2xl">{promise.title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-muted">{promise.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="commission-title" className="container-page">
        <div className="grid items-center gap-10 bg-ink px-8 py-16 text-paper md:grid-cols-[2fr_1fr] md:px-16">
          <div>
            <p className="eyebrow !text-accent-light">{t("commissionEyebrow")}</p>
            <h2 id="commission-title" className="mt-3 text-4xl">
              {t("commissionTitle")}
            </h2>
            <p className="mt-4 max-w-xl text-paper/75">{t("commissionText")}</p>
          </div>
          <div className="md:text-right">
            <Link href="/contact" className="btn bg-paper text-ink hover:bg-accent-light">
              {t("commissionButton")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
