"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { placeOrder } from "@/app/actions/checkout";
import { Link, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { CartView } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { SHIPPING_COUNTRIES, type PaymentMethod } from "@/lib/validation/checkout";
import { StripePayment } from "./StripePayment";

type Props = {
  cart: CartView;
  shipping: number | null;
  methods: PaymentMethod[];
  stripePublishableKey: string | null;
  /** Where Stripe returns after a redirect (3-D Secure, TWINT) */
  stripeReturnUrl: string;
  /** The logged-in customer's details, to fill in the form */
  customer: { name: string; email: string; phone: string } | null;
};

function readForm(form: FormData, paymentMethod: PaymentMethod) {
  const field = (name: string) => String(form.get(name) ?? "");
  return {
    name: field("name"),
    email: field("email"),
    phone: field("phone"),
    country: field("country"),
    zip: field("zip"),
    city: field("city"),
    address: field("address"),
    note: field("note"),
    paymentMethod,
    acceptTerms: form.get("terms") === "on",
  };
}

export function CheckoutForm({ cart, shipping, methods, stripePublishableKey, stripeReturnUrl, customer }: Props) {
  const t = useTranslations("checkout");
  const common = useTranslations("common");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [method, setMethod] = useState<PaymentMethod>(methods[0] ?? "transfer");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const price = (amount: number) => formatPrice(amount, locale, cart.currency);
  const shippingCost = shipping ?? 0;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const result = await placeOrder(locale, readForm(new FormData(event.currentTarget), method));

    switch (result.type) {
      case "order":
        router.push(`/order/${result.orderId}`);
        return;
      case "redirect":
        window.location.href = result.url;
        return;
      case "stripe":
        setClientSecret(result.clientSecret);
        break;
      case "error":
        setError(t(`errors.${result.error}`));
        break;
    }
    setPending(false);
  }

  const summary = (
    <aside aria-label={t("orderSummary")} className="h-fit bg-sand/60 p-6 lg:sticky lg:top-28">
      <h2 className="mb-4 text-2xl">{t("yourOrder")}</h2>
      <ul className="space-y-3 border-b border-line pb-4 text-sm">
        {cart.lines.map((line) => (
          <li key={line.id} className="flex justify-between gap-4">
            <span>
              {line.quantity > 1 && `${line.quantity} × `}
              {line.title}
              <span className="block text-muted">{line.frame}</span>
            </span>
            <span>{price(line.total)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-2">
        <div className="flex justify-between">
          <dt>{t("shipping")}</dt>
          <dd>{shippingCost > 0 ? price(shippingCost) : common("free")}</dd>
        </div>
        <div className="flex justify-between text-xl">
          <dt>{t("payable")}</dt>
          <dd>{price(cart.itemTotal + shippingCost)}</dd>
        </div>
      </dl>
    </aside>
  );

  if (clientSecret && stripePublishableKey) {
    return (
      <div className="grid gap-12 lg:grid-cols-[3fr_2fr]">
        <section aria-labelledby="card-title">
          <h2 id="card-title" className="mb-6 font-serif text-2xl">
            {t("methods.card.title")}
          </h2>
          <StripePayment
            publishableKey={stripePublishableKey}
            clientSecret={clientSecret}
            returnUrl={stripeReturnUrl}
            onCancel={() => setClientSecret(null)}
          />
        </section>
        {summary}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-12 lg:grid-cols-[3fr_2fr]">
      <div className="space-y-10">
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-4 font-serif text-2xl">{t("contact")}</legend>
          {!customer && (
            <p className="text-sm text-muted sm:col-span-2">
              {t.rich("loginHint", {
                login: (chunks) => (
                  <Link
                    href={{ pathname: "/account/login", query: { next: "/checkout" } }}
                    className="underline underline-offset-4"
                  >
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          )}
          <div className="sm:col-span-2">
            <label htmlFor="name" className="label">
              {t("name")} *
            </label>
            <input
              id="name"
              name="name"
              required
              minLength={3}
              autoComplete="name"
              defaultValue={customer?.name}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="email" className="label">
              {t("email")} *
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              defaultValue={customer?.email}
              // The order is linked to the account by its e-mail address.
              readOnly={Boolean(customer)}
              className="input read-only:bg-sand/60"
            />
          </div>
          <div>
            <label htmlFor="phone" className="label">
              {t("phone")}
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              defaultValue={customer?.phone}
              className="input"
            />
          </div>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-6">
          <legend className="mb-4 font-serif text-2xl">{t("address")}</legend>
          <div className="sm:col-span-6">
            <label htmlFor="country" className="label">
              {t("country")} *
            </label>
            <select id="country" name="country" required className="input" autoComplete="country">
              {SHIPPING_COUNTRIES.map((code) => (
                <option key={code} value={code}>
                  {t(`countries.${code}`)}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-muted">{t("countriesNote")}</p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="zip" className="label">
              {t("zip")} *
            </label>
            <input id="zip" name="zip" required autoComplete="postal-code" className="input" />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="city" className="label">
              {t("city")} *
            </label>
            <input id="city" name="city" required autoComplete="address-level2" className="input" />
          </div>
          <div className="sm:col-span-6">
            <label htmlFor="address" className="label">
              {t("street")} *
            </label>
            <input id="address" name="address" required autoComplete="street-address" className="input" />
          </div>
          <div className="sm:col-span-6">
            <label htmlFor="note" className="label">
              {t("note")}
            </label>
            <textarea id="note" name="note" rows={3} maxLength={1000} className="input" />
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-4 font-serif text-2xl">{t("payment")}</legend>
          {methods.length === 0 && <p className="text-muted">{t("errors.method")}</p>}
          <div className="grid gap-3">
            {methods.map((id) => (
              <label
                key={id}
                className="flex cursor-pointer gap-3 rounded-sm border border-line bg-white p-4 has-[:checked]:border-ink"
              >
                <input
                  type="radio"
                  name="method"
                  value={id}
                  checked={method === id}
                  onChange={() => setMethod(id)}
                  className="mt-1 accent-ink"
                />
                <span>
                  <span className="block">{t(`methods.${id}.title`)}</span>
                  <span className="block text-sm text-muted">{t(`methods.${id}.description`)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div>
        {summary}
        <div className="px-6">
          <label className="mt-6 flex gap-3 text-sm">
            <input type="checkbox" name="terms" required className="mt-1 accent-ink" />
            <span>
              {t.rich("terms", {
                terms: (chunks) => (
                  <Link href="/info/terms" className="underline" target="_blank">
                    {chunks}
                  </Link>
                ),
                privacy: (chunks) => (
                  <Link href="/info/privacy" className="underline" target="_blank">
                    {chunks}
                  </Link>
                ),
              })}
            </span>
          </label>

          {error && (
            <p role="alert" className="mt-4 rounded-sm bg-red-50 p-3 text-sm text-red-800">
              {error}
            </p>
          )}

          <button type="submit" disabled={pending || methods.length === 0} className="btn mt-6 w-full">
            {pending ? t("processing") : method === "transfer" ? t("submitTransfer") : t("submitOnline")}
          </button>
          <p className="mt-3 text-center text-xs text-muted">{t("legalNote")}</p>
        </div>
      </div>
    </form>
  );
}
