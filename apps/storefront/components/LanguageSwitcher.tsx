"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

/** DE | EN – switches the language and stays on the same page. */
export function LanguageSwitcher({ current }: { current: string }) {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <ul aria-label={t("language")} className="mr-2 flex items-center gap-1 text-sm tracking-[0.1em]">
      {routing.locales.map((locale) => (
        <li key={locale}>
          <Link
            href={pathname}
            locale={locale}
            hrefLang={locale}
            lang={locale}
            aria-current={locale === current ? "true" : undefined}
            className="rounded-sm px-1.5 py-1 uppercase hover:bg-sand aria-[current=true]:underline aria-[current=true]:underline-offset-4"
          >
            {locale}
          </Link>
        </li>
      ))}
    </ul>
  );
}
