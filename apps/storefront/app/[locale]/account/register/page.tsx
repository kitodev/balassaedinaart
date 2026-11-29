import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RegisterForm } from "@/components/AccountForms";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getCustomer } from "@/lib/customer";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/register">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("registerMetaTitle"), robots: { index: false } };
}

export default async function RegisterPage({ params, searchParams }: PageProps<"/[locale]/account/register">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { next } = await searchParams;
  const returnTo = typeof next === "string" && /^\/(?!\/)/.test(next) ? next : undefined;
  // Already logged in (e.g. right after logging in here): continue where the customer wanted to go.
  if (await getCustomer()) redirect({ href: returnTo ?? "/account", locale: locale as Locale });
  const t = await getTranslations("account");

  return (
    <div className="container-page max-w-xl py-16">
      <h1 className="mb-3 text-4xl sm:text-5xl">{t("registerTitle")}</h1>
      <p className="mb-8 text-muted">{t("benefits")}</p>
      <RegisterForm next={returnTo} />
    </div>
  );
}
