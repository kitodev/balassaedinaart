import "server-only";
import { localePath, type Locale } from "@/i18n/routing";

export type BankDetails = { name: string; iban: string; bankName: string };

export function bankDetails(): BankDetails {
  return {
    name: process.env.BANK_ACCOUNT_NAME ?? "",
    iban: process.env.BANK_IBAN ?? "",
    bankName: process.env.BANK_NAME ?? "",
  };
}

/** The public address of the website, without a trailing slash. */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:8000").replace(/\/$/, "");
}

/** The absolute URL of a page in the given language, optionally with query parameters. */
export function localeUrl(locale: Locale, path: string, params: Record<string, string> = {}): string {
  const query = new URLSearchParams(params).toString();
  return `${siteUrl()}${localePath(locale, path)}${query ? `?${query}` : ""}`;
}
