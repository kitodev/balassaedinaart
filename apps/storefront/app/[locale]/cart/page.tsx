import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SyncCartCount } from "@/components/CartProvider";
import { CartView, type CartNotice } from "@/components/CartView";
import type { Locale } from "@/i18n/routing";
import { getCartInLanguage, itemCount, shippingPrice, toCartView } from "@/lib/cart";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/cart">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cart" });
  return { title: t("metaTitle"), robots: { index: false } };
}

function toNotice(value: string | string[] | undefined): CartNotice | undefined {
  return value === "cancelled" || value === "failed" ? value : undefined;
}

export default async function CartPage({ params, searchParams }: PageProps<"/[locale]/cart">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("cart");
  const { payment } = await searchParams;
  const cart = await getCartInLanguage(locale as Locale);
  const shipping = cart?.items?.length ? await shippingPrice(cart, locale as Locale) : null;

  return (
    <div className="container-page py-16">
      <h1 className="mb-10 text-4xl sm:text-5xl">{t("title")}</h1>
      <SyncCartCount count={itemCount(cart)} />
      <CartView cart={cart ? toCartView(cart) : null} shipping={shipping} notice={toNotice(payment)} />
    </div>
  );
}
