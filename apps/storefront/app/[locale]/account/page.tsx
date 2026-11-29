import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LogoutButton } from "@/components/AccountForms";
import { Link, redirect } from "@/i18n/navigation";
import { intlLocaleTag, type Locale } from "@/i18n/routing";
import { getCustomer, getCustomerOrders } from "@/lib/customer";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/account">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("accountTitle"), robots: { index: false } };
}

const STATUS_KEY = { open: "statusOpen", paid: "statusPaid", cancelled: "statusCancelled" } as const;

export default async function AccountPage({ params }: PageProps<"/[locale]/account">) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  setRequestLocale(locale);
  const customer = await getCustomer();
  if (!customer) return redirect({ href: "/account/login", locale });

  const t = await getTranslations("account");
  const orders = await getCustomerOrders(locale);
  const date = new Intl.DateTimeFormat(intlLocaleTag[locale], { dateStyle: "medium" });

  return (
    <div className="container-page py-16">
      <header className="mb-12 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{t("accountTitle")}</p>
          <h1 className="mt-3 text-4xl sm:text-5xl">{t("welcome", { name: customer.first_name ?? "" })}</h1>
        </div>
        <LogoutButton />
      </header>

      <div className="grid gap-12 lg:grid-cols-[2fr_1fr]">
        <section aria-labelledby="orders-title">
          <h2 id="orders-title" className="mb-4 text-2xl">
            {t("orders")}
          </h2>
          {orders.length === 0 ? (
            <p className="text-muted">
              {t("noOrders")}{" "}
              <Link href="/gallery" className="underline underline-offset-4">
                {t("toShop")}
              </Link>
            </p>
          ) : (
            <table className="w-full text-left">
              <thead className="border-b border-line text-sm text-muted">
                <tr>
                  <th scope="col" className="py-2 font-normal">{t("order")}</th>
                  <th scope="col" className="py-2 font-normal">{t("date")}</th>
                  <th scope="col" className="py-2 font-normal">{t("status")}</th>
                  <th scope="col" className="py-2 text-right font-normal">{t("total")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3">
                      <Link href={`/order/${order.id}`} className="underline underline-offset-4">
                        #{order.number}
                      </Link>
                    </td>
                    <td className="py-3">
                      <time dateTime={new Date(order.date).toISOString()}>{date.format(new Date(order.date))}</time>
                    </td>
                    <td className="py-3">{t(STATUS_KEY[order.status])}</td>
                    <td className="py-3 text-right">{formatPrice(order.total, locale, order.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <aside aria-labelledby="profile-title" className="h-fit bg-sand/60 p-6">
          <h2 id="profile-title" className="mb-3 text-2xl">
            {t("profile")}
          </h2>
          <p>
            {customer.first_name} {customer.last_name}
          </p>
          <p className="text-muted">{customer.email}</p>
        </aside>
      </div>
    </div>
  );
}
