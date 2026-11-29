import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { isLocale, routing } from "@/i18n/routing";
import { PaymentProviderError, startCheckout } from "@/lib/checkout/start";
import { checkoutLimiter } from "@/lib/limiters";
import { CheckoutError } from "@/lib/orders";
import { enabledPaymentMethods } from "@/lib/payments/methods";
import { clientKey } from "@/lib/rate-limit";
import { checkoutSchema } from "@/lib/validation/checkout";

/** The language of the request body, falling back to the default language. */
function requestLocale(body: unknown) {
  const candidate = (body as { locale?: string } | null)?.locale;
  return isLocale(candidate) ? candidate : routing.defaultLocale;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const locale = requestLocale(body);
  const t = await getTranslations({ locale, namespace: "api" });
  const fail = (message: string, status: number, headers?: HeadersInit) =>
    NextResponse.json({ error: message }, { status, headers });

  const limit = checkoutLimiter.hit(clientKey(request.headers));
  if (!limit.allowed) {
    return fail(t("tooManyRequests"), 429, { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return fail(t("invalidForm"), 400);

  const { acceptTerms: _acceptTerms, ...input } = parsed.data;
  if (!enabledPaymentMethods()[input.paymentMethod]) return fail(t("methodUnavailable"), 400);

  try {
    return NextResponse.json(await startCheckout(input));
  } catch (error) {
    if (error instanceof CheckoutError)
      return fail(t(`checkoutError.${error.code}`, { title: error.title ?? "" }), 409);
    if (error instanceof PaymentProviderError) return fail(t("providerDown"), 502);
    console.error(error);
    return fail(t("unexpected"), 500);
  }
}
