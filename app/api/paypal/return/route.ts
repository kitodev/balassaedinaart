import { NextResponse, type NextRequest } from "next/server";
import { handlePayPalReturn } from "@/lib/checkout/paypal-flow";
import { localePath, routing } from "@/i18n/routing";
import { getOrderByPublicId } from "@/lib/orders";

// PayPal redirects the customer back here after approval.
export async function GET(request: NextRequest) {
  const publicId = request.nextUrl.searchParams.get("order") ?? "";
  if (!/^[a-f0-9]{24}$/.test(publicId)) return NextResponse.redirect(new URL("/", request.url));

  const result = await handlePayPalReturn(publicId);
  const locale = (await getOrderByPublicId(publicId))?.locale ?? routing.defaultLocale;
  const target =
    result === "paid"
      ? `${localePath(locale, `/order/${publicId}`)}?payment=success`
      : result === "failed"
        ? `${localePath(locale, "/cart")}?payment=failed`
        : localePath(locale, "/");
  return NextResponse.redirect(new URL(target, request.url));
}
