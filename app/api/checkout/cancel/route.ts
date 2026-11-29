import { NextResponse, type NextRequest } from "next/server";
import { localePath, routing } from "@/i18n/routing";
import { cancelAbandonedCheckout, getOrderByPublicId } from "@/lib/orders";

// The "cancel" button of Stripe / PayPal leads here: the order is cancelled and the painting released.
export async function GET(request: NextRequest) {
  const publicId = request.nextUrl.searchParams.get("order") ?? "";
  let locale = routing.defaultLocale;
  if (/^[a-f0-9]{24}$/.test(publicId)) {
    locale = (await getOrderByPublicId(publicId))?.locale ?? locale;
    await cancelAbandonedCheckout(publicId);
  }
  return NextResponse.redirect(new URL(`${localePath(locale, "/cart")}?payment=cancelled`, request.url));
}
