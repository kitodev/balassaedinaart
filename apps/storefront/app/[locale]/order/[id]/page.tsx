import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SyncCartCount } from "@/components/CartProvider";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { bankDetails } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import { getOrder, type OrderView } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/order/[id]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "order" });
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

const HEADING = {
  paid: "headingPaid",
  transfer: "headingTransfer",
  cancelled: "headingCancelled",
  pending: "headingPending",
} as const;

async function BankTransferBox({ order, locale }: { order: OrderView; locale: Locale }) {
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
        <dd className="font-mono">BEA-{order.number}</dd>
      </dl>
    </section>
  );
}

export default async function OrderPage({ params }: PageProps<"/[locale]/order/[id]">) {
  const { locale: rawLocale, id } = await params;
  const locale = rawLocale as Locale;
  setRequestLocale(locale);
  if (!/^order_[0-9A-Z]{26}$/.test(id)) notFound();

  const order = await getOrder(id, locale);
  if (!order) notFound();
  const t = await getTranslations("order");
  const tMethod = await getTranslations("paymentMethod");
  const price = (amount: number) => formatPrice(amount, locale, order.currency);

  return (
    <div className="container-page max-w-3xl py-16">
      <SyncCartCount count={0} />
      <p className="eyebrow">{t("number", { id: order.number })}</p>
      <h1 className="mt-3 text-5xl">{t(HEADING[order.state])}</h1>

      {order.state === "paid" && <p className="mt-4 text-lg text-muted">{t("paidText")}</p>}
      {order.state === "pending" && <p className="mt-4 rounded-md bg-sand p-4">{t("pendingText")}</p>}
      {order.state === "cancelled" && (
        <p className="mt-4 rounded-md bg-sand p-4">
          {t("cancelledText")}{" "}
          <Link href="/gallery" className="underline">
            {t("backToGallery")}
          </Link>
        </p>
      )}
      {order.state === "transfer" && <BankTransferBox order={order} locale={locale} />}

      <section aria-labelledby="summary-title" className="mt-10">
        <h2 id="summary-title" className="text-2xl">
          {t("summary")}
        </h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {order.lines.map((line) => (
            <li key={line.id} className="flex justify-between py-3">
              <span>
                {line.title} <span className="text-muted">– {line.frame}</span>
              </span>
              <span>{price(line.total)}</span>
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
          {order.method && (
            <div className="flex justify-between text-sm text-muted">
              <dt>{t("paymentMethod")}</dt>
              <dd>{tMethod(order.method)}</dd>
            </div>
          )}
        </dl>
      </section>
    </div>
  );
}
