import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LoginForm } from "@/components/AccountForms";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getCustomer } from "@/lib/customer";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/account/login">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("loginMetaTitle"), robots: { index: false } };
}

export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/account/login">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { next } = await searchParams;
  const returnTo = typeof next === "string" && /^\/(?!\/)/.test(next) ? next : undefined;
  // Already logged in (e.g. right after logging in here): continue where the customer wanted to go.
  if (await getCustomer()) redirect({ href: returnTo ?? "/account", locale: locale as Locale });
  const t = await getTranslations("account");

  return (
    <div className="container-page max-w-md py-16">
      <h1 className="mb-3 text-4xl sm:text-5xl">{t("loginTitle")}</h1>
      <p className="mb-8 text-muted">{t("benefits")}</p>
      <LoginForm next={returnTo} />
    </div>
  );
}
