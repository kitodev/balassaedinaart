import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ContactForm } from "@/components/ContactForm";
import { pageAlternates } from "@/i18n/metadata";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription", { artist: site.artist }),
    alternates: pageAlternates(locale as "de" | "en", "/contact"),
  };
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("contact");

  return (
    <div className="container-page grid gap-14 py-16 md:grid-cols-2">
      <header>
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">{t("title")}</h1>
        <p className="mt-6 max-w-md text-lg text-muted">{t("intro")}</p>
        <address className="mt-8 not-italic">
          <a href={`mailto:${site.email}`} className="text-lg underline underline-offset-4">
            {site.email}
          </a>
          <br />
          <a
            href={site.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block underline-offset-4 hover:underline"
          >
            {t("instagram")}
          </a>
        </address>
      </header>
      <ContactForm />
    </div>
  );
}
