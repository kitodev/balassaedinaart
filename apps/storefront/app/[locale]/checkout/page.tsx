import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckoutForm } from "@/components/CheckoutForm";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getCartInLanguage, shippingPrice, toCartView } from "@/lib/cart";
import { completionUrl, enabledPaymentMethods } from "@/lib/checkout";
import { getCustomer } from "@/lib/customer";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function CheckoutPage({ params }: PageProps<"/[locale]/checkout">) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  setRequestLocale(locale);
  const t = await getTranslations("checkout");
  const cartT = await getTranslations("cart");
  const cart = await getCartInLanguage(locale);
  const customer = await getCustomer();

  return (
    <div className="container-page py-16">
      <h1 className="mb-10 text-4xl sm:text-5xl">{t("title")}</h1>
      {cart?.items?.length ? (
        <CheckoutForm
          cart={toCartView(cart)}
          shipping={await shippingPrice(cart, locale)}
          methods={await enabledPaymentMethods()}
          stripePublishableKey={process.env.STRIPE_PUBLISHABLE_KEY || null}
          stripeReturnUrl={completionUrl(locale)}
          customer={
            customer
              ? {
                  name: [customer.first_name, customer.last_name].filter(Boolean).join(" "),
                  email: customer.email,
                  phone: customer.phone ?? "",
                }
              : null
          }
        />
      ) : (
        <p className="text-muted">
          {cartT("empty")}{" "}
          <Link href="/gallery" className="underline">
            {cartT("browse")}
          </Link>
        </p>
      )}
    </div>
  );
}
