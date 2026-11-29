import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckoutForm } from "@/components/CheckoutForm";
import { shippingCost } from "@/lib/config";
import { enabledPaymentMethods } from "@/lib/payments/methods";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function CheckoutPage({ params }: PageProps<"/[locale]/checkout">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("checkout");

  return (
    <div className="container-page py-16">
      <h1 className="mb-10 text-4xl sm:text-5xl">{t("title")}</h1>
      <CheckoutForm shipping={shippingCost()} enabled={enabledPaymentMethods()} />
    </div>
  );
}
