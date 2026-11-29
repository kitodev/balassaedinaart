"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { updateQuantity } from "@/app/actions/cart";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { useCart } from "./CartProvider";
import { QuantityStepper } from "./QuantityStepper";

/** Changes the quantity of a cart line in Medusa (which refuses more than the stock). */
export function CartLineQuantity({ lineId, quantity, title }: { lineId: string; quantity: number; title: string }) {
  const t = useTranslations("cart");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { setCount } = useCart();
  const [value, setValue] = useState(quantity);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  function change(next: number) {
    const previous = value;
    setValue(next);
    setError(false);
    startTransition(async () => {
      const result = await updateQuantity(locale, lineId, next);
      if (result.ok) {
        setCount(result.count);
        router.refresh();
      } else {
        setValue(previous);
        setError(true);
      }
    });
  }

  return (
    <div className="mt-3">
      <QuantityStepper value={value} max={99} onChange={change} disabled={pending} label={t("quantityOf", { title })} />
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-800">
          {t("notEnough")}
        </p>
      )}
    </div>
  );
}
