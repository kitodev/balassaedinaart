"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { addToCart } from "@/app/actions/cart";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatPrice } from "@/lib/format";
import type { FrameVariant } from "@/lib/paintings/map";
import { useCart } from "./CartProvider";
import { QuantityStepper } from "./QuantityStepper";

type Props = {
  /** The frame variants of the painting; the first one is "without frame" */
  frames: FrameVariant[];
};

/** At or below this stock the page says "Only N pieces available!", like the reference shop. */
const LOW_STOCK = 5;

export function AddToCart({ frames }: Props) {
  const t = useTranslations("painting");
  const locale = useLocale() as Locale;
  const { setCount } = useCart();
  const [variantId, setVariantId] = useState(frames.find((frame) => frame.stock > 0)?.variantId);
  const [quantity, setQuantity] = useState(1);
  const [result, setResult] = useState<"added" | "unavailable" | "failed" | null>(null);
  const [pending, startTransition] = useTransition();

  const base = frames[0];
  const selected = frames.find((frame) => frame.variantId === variantId) ?? base;
  if (!base) return null;

  const maxQuantity = Math.max(1, Math.min(selected.stock, 99));

  function handleAdd() {
    startTransition(async () => {
      const response = await addToCart(locale, selected.variantId, quantity);
      if (response.ok) setCount(response.count);
      setResult(response.ok ? "added" : response.error);
    });
  }

  return (
    <div className="mt-8">
      {frames.length > 1 && (
        <fieldset>
          <legend className="mb-3 font-serif text-lg">{t("frame")}</legend>
          <div className="grid gap-2">
            {frames.map((frame) => (
              <label
                key={frame.variantId}
                className="flex cursor-pointer items-center gap-3 rounded-sm border border-line bg-white px-4 py-3 has-[:checked]:border-ink"
              >
                <input
                  type="radio"
                  name="frame"
                  className="accent-ink"
                  checked={selected.variantId === frame.variantId}
                  disabled={frame.stock < 1}
                  onChange={() => {
                    setVariantId(frame.variantId);
                    setQuantity(1);
                  }}
                />
                {frame.color && (
                  <span
                    aria-hidden
                    className="h-5 w-5 rounded-sm border border-line"
                    style={{ background: frame.color }}
                  />
                )}
                <span className="flex-1">
                  {frame.frame === "none" ? frame.label : t("frameName", { name: frame.label })}
                </span>
                <span className="text-sm text-muted">
                  {frame.frame === "none"
                    ? formatPrice(frame.price, locale)
                    : t("framePlus", { price: formatPrice(frame.price - base.price, locale) })}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-6">
        <p className="mb-2 text-sm text-muted">{t("quantity")}</p>
        <QuantityStepper value={quantity} max={maxQuantity} onChange={setQuantity} label={t("quantity")} />
        {selected.stock <= LOW_STOCK && (
          <p className="mt-3 text-xs font-semibold tracking-[0.12em] uppercase">
            {t("onlyLeft", { count: selected.stock })}
          </p>
        )}
      </div>

      <div className="mt-6 flex items-baseline justify-between">
        <span className="text-muted">{t("total")}</span>
        <span className="font-serif text-2xl" aria-live="polite">
          {formatPrice(selected.price * quantity, locale)}
        </span>
      </div>

      <button type="button" onClick={handleAdd} disabled={pending} className="btn mt-4 w-full">
        {pending ? t("adding") : t("addToCart")}
      </button>

      {result === "added" && (
        <p className="mt-4 rounded-sm bg-sand p-4 text-sm" role="status">
          {t("added")}{" "}
          <Link href="/cart" className="underline underline-offset-4">
            {t("toCart")}
          </Link>
        </p>
      )}
      {(result === "unavailable" || result === "failed") && (
        <p className="mt-4 rounded-sm bg-red-50 p-4 text-sm text-red-800" role="alert">
          {t(result === "unavailable" ? "unavailable" : "addFailed")}
        </p>
      )}
    </div>
  );
}
