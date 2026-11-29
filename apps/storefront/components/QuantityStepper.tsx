"use client";

import { useTranslations } from "next-intl";

type Props = {
  value: number;
  max: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  /** Accessible name, e.g. "Quantity" or "Quantity of Golden Dawn" */
  label: string;
};

/** "− 1 +" like the reference shop. */
export function QuantityStepper({ value, max, onChange, disabled = false, label }: Props) {
  const t = useTranslations("common");
  const set = (next: number) => onChange(Math.min(Math.max(next, 1), Math.max(max, 1)));
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex h-12 items-center rounded-md border border-muted/60 bg-white"
    >
      <button
        type="button"
        onClick={() => set(value - 1)}
        disabled={disabled || value <= 1}
        aria-label={t("decrease")}
        className="grid h-full w-12 place-items-center text-xl text-muted hover:text-ink disabled:opacity-40"
      >
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={max}
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(event) => set(Number(event.target.value) || 1)}
        className="h-full w-12 [appearance:textfield] border-0 bg-transparent text-center focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => set(value + 1)}
        disabled={disabled || value >= max}
        aria-label={t("increase")}
        className="grid h-full w-12 place-items-center text-xl text-muted hover:text-ink disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}
