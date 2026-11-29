import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PaintingGrid } from "@/components/PaintingGrid";
import { pageAlternates } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getPublishedPaintings, localizePainting } from "@/lib/paintings";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/sold">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "sold" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription", { artist: site.artist }),
    alternates: pageAlternates(locale as Locale, "/sold"),
  };
}

export default async function SoldPage({ params }: PageProps<"/[locale]/sold">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("sold");
  const paintings = (await getPublishedPaintings({ status: "sold" })).map((p) => localizePainting(p, locale as Locale));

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
        <PaintingGrid paintings={paintings} priorityCount={0} />
      ) : (
        <p className="text-center text-muted">{t("empty")}</p>
      )}
    </div>
  );
}
