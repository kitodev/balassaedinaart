"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { removeFromCart } from "@/app/actions/cart";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { useCart } from "./CartProvider";

export function RemoveFromCart({ lineId }: { lineId: string }) {
  const t = useTranslations("cart");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { setCount } = useCart();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await removeFromCart(locale, lineId);
          if (result.ok) setCount(result.count);
          router.refresh();
        })
      }
      className="mt-3 self-start text-sm underline underline-offset-4 hover:text-accent-dark disabled:opacity-50"
    >
      {t("remove")}
    </button>
  );
}
