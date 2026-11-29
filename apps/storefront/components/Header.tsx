"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { nav, site } from "@/lib/site";
import { useCart } from "./CartProvider";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function Header({ loggedIn }: { loggedIn: boolean }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const { count } = useCart();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const cartLabel = t("cart", { count });

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <div className="container-page flex h-20 items-center justify-between gap-6">
        <Link href="/" className="font-serif text-2xl tracking-[0.05em] sm:text-3xl" onClick={() => setOpen(false)}>
          {site.artist}
        </Link>

        <nav aria-label={t("main")} className="hidden lg:block">
          <ul className="flex items-center gap-8 text-lg">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="border-b border-transparent pb-0.5 transition hover:border-ink aria-[current=page]:border-ink"
                >
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <LanguageSwitcher current={locale} />
          <Link
            href={loggedIn ? "/account" : "/account/login"}
            className="rounded-full p-2 hover:bg-sand"
            aria-label={loggedIn ? t("account") : t("login")}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c1.2-4 4.4-6 8-6s6.8 2 8 6" />
            </svg>
          </Link>
          <Link href="/cart" className="relative rounded-full p-2 hover:bg-sand" aria-label={cartLabel}>
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden
            >
              <path d="M5 8h14l-1.2 12H6.2L5 8Z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            {count > 0 && (
              <span
                aria-hidden
                className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-xs text-paper"
              >
                {count}
              </span>
            )}
          </Link>
          <button
            type="button"
            className="rounded-full p-2 hover:bg-sand lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t("closeMenu") : t("menu")}
            onClick={() => setOpen((value) => !value)}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden
            >
              {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label={t("mobile")} className="border-t border-line bg-paper lg:hidden">
          <ul className="container-page flex flex-col py-4">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block py-3 font-serif text-2xl"
                  aria-current={isActive(item.href) ? "page" : undefined}
                >
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
