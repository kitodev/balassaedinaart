import {
  siAmericanexpress,
  siApplepay,
  siGooglepay,
  siMastercard,
  siPaypal,
  siVisa,
  type SimpleIcon,
} from "simple-icons";
import { useTranslations } from "next-intl";
import type { PaymentMethod } from "@/lib/validation/checkout";

type Mark = { name: string; icon?: SimpleIcon; color?: string };

/** The marks shown per payment method; card payments (Stripe) cover cards and the wallets. */
const MARKS: Record<Exclude<PaymentMethod, "transfer">, Mark[]> = {
  card: [
    { name: "Visa", icon: siVisa },
    { name: "Mastercard", icon: siMastercard },
    { name: "American Express", icon: siAmericanexpress },
    { name: "Apple Pay", icon: siApplepay },
    { name: "Google Pay", icon: siGooglepay },
  ],
  paypal: [{ name: "PayPal", icon: siPaypal }],
};

function Badge({ mark }: { mark: Mark }) {
  return (
    <li
      title={mark.name}
      className="grid h-8 min-w-12 place-items-center rounded-[4px] border border-line bg-white px-2"
    >
      {mark.icon ? (
        <svg role="img" aria-label={mark.name} viewBox="0 0 24 24" className="h-5 w-auto" fill={`#${mark.icon.hex}`}>
          <path d={mark.icon.path} />
        </svg>
      ) : (
        <span className="text-xs">{mark.name}</span>
      )}
    </li>
  );
}

/**
 * The accepted payment methods as small badges, like the reference shop. Only the methods enabled in Medusa
 * are shown, so the badges never promise a payment option the checkout does not offer.
 */
export function PaymentIcons({ methods, title = true }: { methods: PaymentMethod[]; title?: boolean }) {
  const t = useTranslations("payments");
  const marks: Mark[] = [
    ...methods.flatMap((method) => (method === "transfer" ? [] : MARKS[method])),
    ...(methods.includes("transfer") ? [{ name: t("transfer") }] : []),
  ];
  if (marks.length === 0) return null;

  return (
    <div className="text-center">
      {title && <p className="mb-3 font-serif text-xl">{t("title")}</p>}
      <ul className="flex flex-wrap justify-center gap-2" aria-label={t("title")}>
        {marks.map((mark) => (
          <Badge key={mark.name} mark={mark} />
        ))}
      </ul>
    </div>
  );
}
