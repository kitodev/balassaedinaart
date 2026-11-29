import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { CartView as Cart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { CartLineQuantity } from "./CartLineQuantity";
import { RemoveFromCart } from "./RemoveFromCart";

export type CartNotice = "cancelled" | "failed";

type Props = {
  cart: Cart | null;
  /** The price of the shipping option (Medusa only adds it to the cart at the checkout) */
  shipping: number | null;
  notice?: CartNotice;
};

export function CartView({ cart, shipping, notice }: Props) {
  const common = useTranslations("common");
  const t = useTranslations("cart");
  const locale = useLocale() as Locale;
  const price = (amount: number) => formatPrice(amount, locale, cart?.currency);

  const noticeBox = notice && (
    <p role="status" className="mb-8 rounded-sm bg-sand p-4">
      {t(`notice.${notice}`)}
    </p>
  );

  if (!cart?.lines.length) {
    return (
      <div>
        {noticeBox}
        <div className="py-10 text-center">
          <p className="text-lg text-muted">{t("empty")}</p>
          <Link href="/gallery" className="btn mt-6">
            {t("browse")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {noticeBox}
      <div className="grid gap-12 lg:grid-cols-[2fr_1fr]">
        <ul className="divide-y divide-line border-y border-line">
          {cart.lines.map((line) => (
            <li key={line.id} className="flex gap-5 py-6">
              <Link href={`/gallery/${line.handle}`} className="relative h-32 w-28 shrink-0 overflow-hidden bg-sand">
                {line.image && <Image src={line.image} alt={line.title} fill sizes="112px" className="object-cover" />}
              </Link>
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-4">
                  <h2 className="text-2xl">
                    <Link href={`/gallery/${line.handle}`}>{line.title}</Link>
                  </h2>
                  <p>{price(line.total)}</p>
                </div>
                <p className="text-sm text-muted">{line.frame}</p>
                {line.quantity > 1 && (
                  <p className="text-sm text-muted">{t("each", { price: price(line.unitPrice) })}</p>
                )}
                <CartLineQuantity
                  key={`${line.id}-${line.quantity}`}
                  lineId={line.id}
                  quantity={line.quantity}
                  title={line.title}
                />
                <RemoveFromCart lineId={line.id} />
              </div>
            </li>
          ))}
        </ul>

        <aside aria-label={t("summary")} className="h-fit bg-sand/60 p-6">
          <dl className="space-y-2">
            <div className="flex justify-between">
              <dt>{t("subtotal")}</dt>
              <dd>{price(cart.itemTotal)}</dd>
            </div>
            {shipping !== null && (
              <>
                <div className="flex justify-between">
                  <dt>{t("shipping")}</dt>
                  <dd>{shipping > 0 ? price(shipping) : common("free")}</dd>
                </div>
                <div className="flex justify-between border-t border-line pt-3 text-xl">
                  <dt>{t("total")}</dt>
                  <dd>{price(cart.itemTotal + shipping)}</dd>
                </div>
              </>
            )}
          </dl>
          <Link href="/checkout" className="btn mt-6 w-full">
            {t("toCheckout")}
          </Link>
          <Link href="/gallery" className="mt-4 block text-center text-sm underline underline-offset-4">
            {t("continue")}
          </Link>
        </aside>
      </div>
    </div>
  );
}
