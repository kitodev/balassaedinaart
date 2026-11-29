import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { cache } from "react";
import { AddToCart } from "@/components/AddToCart";
import { ImageGallery } from "@/components/ImageGallery";
import { PaymentIcons } from "@/components/PaymentIcons";
import { JsonLd } from "@/components/JsonLd";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { enabledPaymentMethods } from "@/lib/checkout";
import { localeUrl } from "@/lib/config";
import { formatPrice, formatSize } from "@/lib/format";
import { getPaintingByHandle, type Painting } from "@/lib/paintings";
import { breadcrumbJsonLd, organizationId, artistId, pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

const load = cache((handle: string, locale: Locale) => getPaintingByHandle(handle, locale));

const sizeOf = (p: Painting, locale: Locale, withDepth = false) =>
  p.widthCm && p.heightCm ? formatSize(p.widthCm, p.heightCm, withDepth ? p.depthCm : null, locale) : "";

export async function generateMetadata({ params }: PageProps<"/[locale]/gallery/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "painting" });
  const p = await load(slug, locale as Locale);
  if (!p) return { title: (await getTranslations({ locale, namespace: "notFound" }))("title") };

  const description =
    p.subtitle ||
    t("metaDescription", {
      title: p.title,
      technique: p.technique,
      size: sizeOf(p, locale as Locale),
      artist: site.artist,
    });
  return pageMetadata({
    locale: locale as Locale,
    path: `/gallery/${p.handle}`,
    title: t("metaTitle", { title: p.title }),
    description,
    images: p.images.slice(0, 1).map((image) => ({ url: image.url, alt: image.alt || p.title })),
  });
}

export default async function PaintingPage({ params }: PageProps<"/[locale]/gallery/[slug]">) {
  const { locale: rawLocale, slug } = await params;
  const locale = rawLocale as Locale;
  setRequestLocale(locale);
  const p = await load(slug, locale);
  if (!p) notFound();

  const t = await getTranslations("painting");
  const paymentMethods = await enabledPaymentMethods().catch(() => []);
  // The "only this one exists" line is only true for an original with a single piece.
  const details = (t.raw("details") as string[]).filter((line) => p.stock <= 1 || !line.startsWith("!"));
  const detailValues = { size: sizeOf(p, locale, true) || "–", technique: p.technique || "–" };
  const fill = (line: string) =>
    line.replace(/^!/, "").replace(/\{(\w+)\}/g, (_, key: keyof typeof detailValues) => detailValues[key]);
  // Medusa does not store image dimensions; the painting's proportions are a good stand-in.
  const imageWidth = 1200;
  const imageHeight = p.widthCm && p.heightCm ? Math.round((imageWidth * p.heightCm) / p.widthCm) : 1500;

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
          images={p.images.map((image) => ({ src: image.url, alt: image.alt, width: imageWidth, height: imageHeight }))}
        />

        <div className="lg:sticky lg:top-28 lg:self-start">
          <header>
            <h1 className="text-3xl tracking-wide uppercase sm:text-4xl">{p.title}</h1>
            <p className="mt-4 text-2xl">
              {p.available ? (
                formatPrice(p.price, locale, p.currency)
              ) : (
                <span className="text-muted">{t("soldOut")}</span>
              )}
            </p>
            {p.available && <p className="mt-1 text-sm text-muted">{t("priceNote")}</p>}
          </header>

          {p.available ? (
            <>
              <AddToCart frames={p.frames} />
              <div className="mt-8">
                <PaymentIcons methods={paymentMethods} />
              </div>
            </>
          ) : (
            <div className="mt-8 rounded-md bg-sand p-5">
              <p>{t("soldNotice")}</p>
              <Link href="/contact" className="mt-3 inline-block underline underline-offset-4 hover:text-accent">
                {t("requestSimilar")}
              </Link>
            </div>
          )}

          {p.subtitle && <p className="mt-8 text-lg text-muted">{p.subtitle}</p>}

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

          {p.description && (
            <section aria-labelledby="about-title" className="mt-8">
              <h2 id="about-title" className="text-2xl">
                {t("aboutPainting")}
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
          description: p.subtitle || p.description || undefined,
          image: p.images.map((image) => image.url),
          sku: p.handle,
          url: localeUrl(locale, `/gallery/${p.handle}`),
          brand: { "@type": "Brand", name: site.name },
          creator: { "@type": "Person", "@id": artistId(), name: site.artist },
          artMedium: p.technique || undefined,
          artform: t("artform"),
          width: p.widthCm ? { "@type": "QuantitativeValue", value: p.widthCm, unitCode: "CMT" } : undefined,
          height: p.heightCm ? { "@type": "QuantitativeValue", value: p.heightCm, unitCode: "CMT" } : undefined,
          dateCreated: p.year ? String(p.year) : undefined,
          offers: {
            "@type": "Offer",
            url: localeUrl(locale, `/gallery/${p.handle}`),
            price: p.price,
            priceCurrency: p.currency,
            itemCondition: "https://schema.org/NewCondition",
            availability: p.available ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
            seller: { "@id": organizationId() },
          },
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          { name: t("home"), path: "/" },
          { name: t("shop"), path: "/gallery" },
          { name: p.title, path: `/gallery/${p.handle}` },
        ])}
      />
    </article>
  );
}
