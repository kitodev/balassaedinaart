import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ClearCart } from "@/components/ClearCart";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { confirmStripeReturn } from "@/lib/checkout/stripe-flow";
import { bankDetails } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import { PAID_STATUSES, getOrderByPublicId, getOrderItems, type Order } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/order/[id]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "order" });
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

function headingKey(order: Order) {
  if (PAID_STATUSES.includes(order.status)) return "headingPaid";
  switch (order.status) {
    case "awaiting_transfer":
      return "headingTransfer";
    case "cancelled":
      return "headingCancelled";
    case "refund_needed":
      return "headingRefund";
    default:
      return "headingPending";
  }
}

async function BankTransferBox({ order, locale }: { order: Order; locale: Locale }) {
  const t = await getTranslations("order");
  const bank = bankDetails();
  return (
    <section aria-labelledby="bank-title" className="mt-8 border border-line bg-white p-6">
      <h2 id="bank-title" className="text-2xl">
        {t("bankTitle")}
      </h2>
      <p className="mt-2 text-muted">{t("bankIntro")}</p>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
        <dt className="text-muted">{t("beneficiary")}</dt>
        <dd>{bank.name}</dd>
        <dt className="text-muted">{t("accountNumber")}</dt>
        <dd className="font-mono">{bank.accountNumber}</dd>
        <dt className="text-muted">{t("iban")}</dt>
        <dd className="font-mono">{bank.iban}</dd>
        {bank.bankName && (
          <>
            <dt className="text-muted">{t("bank")}</dt>
            <dd>{bank.bankName}</dd>
          </>
        )}
        <dt className="text-muted">{t("amount")}</dt>
        <dd>{formatPrice(order.total, locale, order.currency)}</dd>
        <dt className="text-muted">{t("reference")}</dt>
        <dd className="font-mono">BEA-{order.id}</dd>
      </dl>
    </section>
  );
}

async function StatusMessage({ order }: { order: Order }) {
  const t = await getTranslations("order");
  if (PAID_STATUSES.includes(order.status)) return <p className="mt-4 text-lg text-muted">{t("paidText")}</p>;
  if (order.status === "refund_needed") return <p className="mt-4 rounded-md bg-sand p-4">{t("refundText")}</p>;
  if (order.status === "pending") return <p className="mt-4 rounded-md bg-sand p-4">{t("pendingText")}</p>;
  if (order.status === "cancelled") {
    return (
      <p className="mt-4 rounded-md bg-sand p-4">
        {t("cancelledText")}{" "}
        <Link href="/gallery" className="underline">
          {t("backToGallery")}
        </Link>
      </p>
    );
  }
  return null;
}

export default async function OrderPage({ params }: PageProps<"/[locale]/order/[id]">) {
  const { locale: rawLocale, id } = await params;
  const locale = rawLocale as Locale;
  setRequestLocale(locale);
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();

  const found = await getOrderByPublicId(id);
  if (!found) notFound();
  const order = await confirmStripeReturn(found);
  const items = await getOrderItems(order.id);
  const t = await getTranslations("order");
  const tStatus = await getTranslations("orderStatus");
  const tMethod = await getTranslations("paymentMethod");
  const clearsCart = PAID_STATUSES.includes(order.status) || order.status === "awaiting_transfer";
  const price = (amount: number) => formatPrice(amount, locale, order.currency);

  return (
    <div className="container-page max-w-3xl py-16">
      <p className="eyebrow">{t("number", { id: order.id })}</p>
      <h1 className="mt-3 text-5xl">{t(headingKey(order))}</h1>
      {clearsCart && <ClearCart />}

      <StatusMessage order={order} />
      {order.status === "awaiting_transfer" && <BankTransferBox order={order} locale={locale} />}

      <section aria-labelledby="summary-title" className="mt-10">
        <h2 id="summary-title" className="text-2xl">
          {t("summary")}
        </h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {items.map((item) => (
            <li key={item.id} className="flex justify-between py-3">
              <span>
                {item.title}{" "}
                <span className="text-muted">
                  – {item.frame_name ? t("frameLine", { name: item.frame_name }) : t("noFrame")}
                </span>
              </span>
              <span>{price(item.line_total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1">
          <div className="flex justify-between">
            <dt>{t("shipping")}</dt>
            <dd>{order.shipping > 0 ? price(order.shipping) : t("shippingFree")}</dd>
          </div>
          <div className="flex justify-between text-xl">
            <dt>{t("total")}</dt>
            <dd>{price(order.total)}</dd>
          </div>
          <div className="flex justify-between text-sm text-muted">
            <dt>{t("paymentMethod")}</dt>
            <dd>{tMethod(order.payment_method)}</dd>
          </div>
          <div className="flex justify-between text-sm text-muted">
            <dt>{t("status")}</dt>
            <dd>{tStatus(order.status)}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
