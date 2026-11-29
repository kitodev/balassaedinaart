import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { infoPages, nav, site } from "@/lib/site";
import type { PaymentMethod } from "@/lib/validation/checkout";
import { PaymentIcons } from "./PaymentIcons";

export function Footer({ paymentMethods }: { paymentMethods: PaymentMethod[] }) {
  const t = useTranslations("footer");
  const navT = useTranslations("nav");
  const infoT = useTranslations("info");
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-line bg-sand/60">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-serif text-3xl">{site.name}</p>
          <p className="mt-3 max-w-sm text-muted">{t("tagline")}</p>
          <ul className="mt-5 flex gap-4 text-sm">
            <li>
              <a
                href={site.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-4 hover:underline"
              >
                Instagram
              </a>
            </li>
            <li>
              <a
                href={site.pinterest}
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-4 hover:underline"
              >
                Pinterest
              </a>
            </li>
          </ul>
        </div>

        <nav aria-label={t("pages")}>
          <h2 className="eyebrow mb-4">{t("pages")}</h2>
          <ul className="space-y-2 text-sm">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="underline-offset-4 hover:underline">
                  {navT(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={t("legal")}>
          <h2 className="eyebrow mb-4">{t("information")}</h2>
          <ul className="space-y-2 text-sm">
            {infoPages.map((slug) => (
              <li key={slug}>
                <Link href={`/info/${slug}`} className="underline-offset-4 hover:underline">
                  {infoT(`${slug}.title`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-3 py-6 text-xs text-muted md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {site.artist}. {t("rights")}
          </p>
          <PaymentIcons methods={paymentMethods} title={false} />
        </div>
      </div>
    </footer>
  );
}
