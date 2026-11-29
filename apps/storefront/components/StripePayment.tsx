"use client";

import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { completeCardCheckout } from "@/app/actions/checkout";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

let stripeLoader: { key: string; promise: Promise<Stripe | null> } | null = null;
function stripeFor(publishableKey: string) {
  if (stripeLoader?.key !== publishableKey) {
    stripeLoader = { key: publishableKey, promise: loadStripe(publishableKey) };
  }
  return stripeLoader.promise;
}

type Props = { publishableKey: string; clientSecret: string; returnUrl: string; onCancel: () => void };

/** Step 2 of a card checkout: Stripe's payment form (card, Apple Pay, Google Pay, TWINT …). */
export function StripePayment({ publishableKey, clientSecret, returnUrl, onCancel }: Props) {
  const locale = useLocale() as Locale;
  return (
    <Elements
      stripe={stripeFor(publishableKey)}
      options={{
        clientSecret,
        locale: locale === "de" ? "de" : "en",
        appearance: { theme: "flat", variables: { colorPrimary: "#252525", borderRadius: "2px" } },
      }}
    >
      <StripeForm returnUrl={returnUrl} onCancel={onCancel} />
    </Elements>
  );
}

function StripeForm({ returnUrl, onCancel }: { returnUrl: string; onCancel: () => void }) {
  const t = useTranslations("checkout");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handlePay(event: React.FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return;
    setPending(true);
    setError(null);

    // Methods that need a redirect (3-D Secure, TWINT) come back to `returnUrl`, which completes the order.
    const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl },
      redirect: "if_required",
    });
    if (stripeError) {
      setError(stripeError.message ?? t("errors.failed"));
      setPending(false);
      return;
    }
    if (paymentIntent && ["requires_capture", "succeeded", "processing"].includes(paymentIntent.status)) {
      const result = await completeCardCheckout(locale);
      if (result.type === "order") {
        router.push(`/order/${result.orderId}?payment=success`);
        return;
      }
      setError(t(`errors.${result.type === "error" ? result.error : "failed"}`));
    } else {
      setError(t("errors.failed"));
    }
    setPending(false);
  }

  return (
    <form onSubmit={handlePay} className="space-y-6">
      <PaymentElement />
      {error && (
        <p role="alert" className="rounded-sm bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={!stripe || pending} className="btn">
          {pending ? t("processing") : t("payNow")}
        </button>
        <button type="button" onClick={onCancel} disabled={pending} className="text-sm underline underline-offset-4">
          {t("changeDetails")}
        </button>
      </div>
    </form>
  );
}
