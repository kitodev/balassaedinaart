import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { CartProvider } from "@/components/CartProvider";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { routing } from "@/i18n/routing";
import { site } from "@/lib/site";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(site.url),
    title: { default: `${site.name} – ${t("tagline")}`, template: `%s | ${site.name}` },
    description: t("description"),
    applicationName: site.name,
    authors: [{ name: site.artist }],
    creator: site.artist,
    openGraph: {
      type: "website",
      locale: locale === "de" ? "de_DE" : "en_GB",
      siteName: site.name,
      title: site.name,
      description: t("description"),
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "nav" });
  const jsonLd = await getTranslations({ locale, namespace: "jsonld" });

  return (
    <html lang={locale}>
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla) add attributes to <body> before React loads */}
      <body className="min-h-dvh" suppressHydrationWarning>
        <NextIntlClientProvider>
          <CartProvider>
            <a
              href="#content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:p-3"
            >
              {t("skip")}
            </a>
            <JsonLd
              data={{
                "@context": "https://schema.org",
                "@type": "Organization",
                name: site.name,
                url: site.url,
                founder: { "@type": "Person", name: site.artist, jobTitle: jsonLd("jobTitle") },
                sameAs: [site.instagram, site.pinterest],
              }}
            />
            <Header />
            <main id="content">{children}</main>
            <Footer />
          </CartProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
