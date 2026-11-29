import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PaintingGrid } from "@/components/PaintingGrid";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getPaintings } from "@/lib/paintings";
import { collectionJsonLd, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/sold">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "sold" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/sold",
    title: t("metaTitle"),
    description: t("metaDescription", { artist: site.artist }),
  });
}

export default async function SoldPage({ params }: PageProps<"/[locale]/sold">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("sold");
  const paintings = await getPaintings(locale as Locale, { status: "sold" });

  return (
    <div className="container-page py-16">
      <header className="mb-14 text-center">
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">{t("title")}</h1>
        <p className="mx-auto mt-4 max-w-xl text-muted">
          {t("intro")}{" "}
          <Link href="/contact" className="underline underline-offset-4">
            {t("commissionLink")}
          </Link>
        </p>
      </header>
      {paintings.length > 0 ? (
        <PaintingGrid paintings={paintings} priorityCount={0} headingLevel={2} />
      ) : (
        <p className="text-center text-muted">{t("empty")}</p>
      )}
      <JsonLd
        data={collectionJsonLd(
          locale as Locale,
          { path: "/sold", name: t("title"), description: t("metaDescription", { artist: site.artist }) },
          paintings,
        )}
      />
    </div>
  );
}
