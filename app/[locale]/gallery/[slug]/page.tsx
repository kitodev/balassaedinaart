import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { cache } from "react";
import { AddToCart } from "@/components/AddToCart";
import { ImageGallery } from "@/components/ImageGallery";
import { JsonLd } from "@/components/JsonLd";
import { pageAlternates } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { localeUrl } from "@/lib/config";
import { CURRENCY, formatPrice, formatSize } from "@/lib/format";
import {
  getActiveFrames,
  getPaintingBySlug,
  imageUrl,
  localizeFrame,
  localizePainting,
  type LocalizedPainting,
} from "@/lib/paintings";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

const load = cache(async (slug: string, locale: Locale): Promise<LocalizedPainting | null> => {
  const painting = await getPaintingBySlug(slug);
  return painting ? localizePainting(painting, locale) : null;
});

export async function generateMetadata({ params }: PageProps<"/[locale]/gallery/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "painting" });
  const p = await load(slug, locale as Locale);
  if (!p) return { title: (await getTranslations({ locale, namespace: "notFound" }))("title") };

  const description =
    p.short_desc ||
    t("metaDescription", {
      title: p.title,
      technique: p.technique,
      size: formatSize(p.width_cm, p.height_cm, null, locale as Locale),
      artist: site.artist,
    });
  const image = p.images[0];
  const path = `/gallery/${p.slug}`;
  return {
    title: t("metaTitle", { title: p.title }),
    description,
    alternates: pageAlternates(locale as Locale, path),
    openGraph: {
      type: "website",
      title: p.title,
      description,
      url: localeUrl(locale as Locale, path),
      images: image
        ? [{ url: imageUrl(image.filename), width: image.width, height: image.height, alt: image.alt || p.title }]
        : [],
    },
  };
}

export default async function PaintingPage({ params }: PageProps<"/[locale]/gallery/[slug]">) {
  const { locale: rawLocale, slug } = await params;
  const locale = rawLocale as Locale;
  setRequestLocale(locale);
  const p = await load(slug, locale);
  if (!p) notFound();

  const t = await getTranslations("painting");
  const frames = p.frame_price !== null ? await getActiveFrames() : [];
  const size = formatSize(p.width_cm, p.height_cm, p.depth_cm, locale);
  const details = t.raw("details") as string[];
  const detailValues = { size, technique: p.technique || "–" };
  const fill = (line: string) => line.replace(/\{(\w+)\}/g, (_, key: keyof typeof detailValues) => detailValues[key]);
  const available = p.status === "available";

  return (
    <article className="container-page py-12">
      <nav aria-label={t("breadcrumb")} className="mb-8 text-sm text-muted">
        <ol className="flex flex-wrap gap-2">
          <li>
            <Link href="/" className="hover:text-ink">
              {t("home")}
            </Link>{" "}
            /
          </li>
          <li>
            <Link href="/gallery" className="hover:text-ink">
              {t("shop")}
            </Link>{" "}
            /
          </li>
          <li aria-current="page" className="text-ink">
            {p.title}
          </li>
        </ol>
      </nav>

      <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
        <ImageGallery
          title={p.title}
          images={p.images.map((image) => ({
            src: imageUrl(image.filename),
            alt: image.alt || p.title,
            width: image.width,
            height: image.height,
          }))}
        />

        <div className="lg:sticky lg:top-28 lg:self-start">
          <header>
            <h1 className="text-3xl tracking-wide uppercase sm:text-4xl">{p.title}</h1>
            <p className="mt-4 text-2xl">
              {p.status === "sold" ? <span className="text-muted">{t("soldOut")}</span> : formatPrice(p.price, locale)}
            </p>
            {p.status !== "sold" && <p className="mt-1 text-sm text-muted">{t("priceNote")}</p>}
            {available && <p className="mt-3 text-sm tracking-wide">{t("onlyOne")}</p>}
          </header>

          {available ? (
            <AddToCart
              painting={{
                paintingId: p.id,
                slug: p.slug,
                title: p.title,
                image: p.images[0] ? imageUrl(p.images[0].filename) : null,
                widthCm: p.width_cm,
                heightCm: p.height_cm,
                basePrice: p.price,
              }}
              framePrice={p.frame_price}
              frames={frames.map((frame) => {
                const [de, en] = [localizeFrame(frame, "de").name, localizeFrame(frame, "en").name];
                return { id: frame.id, name: { de, en }, color: frame.color_hex };
              })}
            />
          ) : (
            <div className="mt-8 rounded-md bg-sand p-5">
              <p>{p.status === "sold" ? t("soldNotice") : t("reservedNotice")}</p>
              <Link href="/contact" className="mt-3 inline-block underline underline-offset-4 hover:text-accent">
                {t("requestSimilar")}
              </Link>
            </div>
          )}

          {p.short_desc && <p className="mt-8 text-lg text-muted">{p.short_desc}</p>}

          <section aria-labelledby="details-title" className="mt-8 border-t border-line pt-6">
            <h2 id="details-title" className="text-lg tracking-wide uppercase">
              {t("detailsTitle", { title: p.title })}
            </h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
              {details.map((line) => (
                <li key={line}>{fill(line)}</li>
              ))}
              {p.year && (
                <li>
                  {t("year")}: {p.year}
                </li>
              )}
            </ul>
          </section>

          {p.technique_desc && (
            <section aria-labelledby="technique-title" className="mt-8">
              <h2 id="technique-title" className="text-2xl">
                {t("aboutTechnique")}
              </h2>
              <p className="mt-2 whitespace-pre-line text-muted">{p.technique_desc}</p>
            </section>
          )}

          {p.description && (
            <section aria-labelledby="story-title" className="mt-8">
              <h2 id="story-title" className="text-2xl">
                {t("story")}
              </h2>
              <p className="mt-2 whitespace-pre-line text-muted">{p.description}</p>
            </section>
          )}

          <details className="mt-8 border-t border-line pt-4 text-sm">
            <summary className="cursor-pointer tracking-[0.15em] uppercase">{t("shippingPayment")}</summary>
            <p className="mt-3 text-muted">
              {t("shippingText")}{" "}
              <Link href="/info/shipping" className="underline">
                {t("shippingDetails")}
              </Link>
            </p>
          </details>
        </div>
      </div>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": ["Product", "VisualArtwork"],
          name: p.title,
          description: p.short_desc || p.description || undefined,
          image: p.images.map((image) => `${site.url}${imageUrl(image.filename)}`),
          sku: `BEA-${p.id}`,
          brand: { "@type": "Brand", name: site.name },
          creator: { "@type": "Person", name: site.artist },
          artMedium: p.technique || undefined,
          artform: t("artform"),
          width: { "@type": "QuantitativeValue", value: p.width_cm, unitCode: "CMT" },
          height: { "@type": "QuantitativeValue", value: p.height_cm, unitCode: "CMT" },
          dateCreated: p.year ? String(p.year) : undefined,
          offers: {
            "@type": "Offer",
            url: localeUrl(locale, `/gallery/${p.slug}`),
            price: p.price,
            priceCurrency: CURRENCY,
            itemCondition: "https://schema.org/NewCondition",
            availability: available ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
          },
        }}
      />
    </article>
  );
}
