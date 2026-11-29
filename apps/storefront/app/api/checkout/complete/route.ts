import { NextResponse, type NextRequest } from "next/server";
import { isLocale, routing } from "@/i18n/routing";
import { completeCart } from "@/lib/checkout";
import { localeUrl } from "@/lib/config";

/**
 * PayPal and redirecting card methods send the customer back here after the payment.
 * The cart is turned into an order; on failure the customer returns to the (unchanged) cart.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const requested = params.get("locale") ?? "";
  const locale = isLocale(requested) ? requested : routing.defaultLocale;

  if (params.get("redirect_status") === "failed") {
    return NextResponse.redirect(localeUrl(locale, "/cart", { payment: "failed" }));
  }

  const result = await completeCart(locale);
  if (!result.ok) {
    return NextResponse.redirect(
      localeUrl(locale, "/cart", { payment: result.error === "empty" ? "cancelled" : "failed" }),
    );
  }
  return NextResponse.redirect(localeUrl(locale, `/order/${result.orderId}`, { payment: "success" }));
}
