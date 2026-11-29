import { z } from "zod";

export const PAYMENT_METHODS = ["transfer", "card", "paypal"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** The Medusa payment provider behind every method of the checkout. */
export const PAYMENT_PROVIDER: Record<PaymentMethod, string> = {
  transfer: "pp_system_default",
  card: "pp_stripe_stripe",
  paypal: "pp_paypal_paypal",
};

export const SHIPPING_COUNTRIES = ["ch", "li"] as const;

export const checkoutSchema = z.object({
  name: z.string().trim().min(3).max(160),
  email: z.email().max(200),
  phone: z.string().trim().max(40).default(""),
  country: z.enum(SHIPPING_COUNTRIES),
  zip: z.string().trim().min(4).max(10),
  city: z.string().trim().min(2).max(120),
  address: z.string().trim().min(3).max(250),
  note: z.string().trim().max(1000).default(""),
  paymentMethod: z.enum(PAYMENT_METHODS),
  acceptTerms: z.literal(true),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

/** "Anna Maria Muster" → first name "Anna Maria", last name "Muster" (Medusa stores them separately). */
export function splitName(name: string): { first_name: string; last_name: string } {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return { first_name: parts[0], last_name: "" };
  return { first_name: parts.slice(0, -1).join(" "), last_name: parts[parts.length - 1] };
}

/** The payment methods available, derived from the payment providers enabled for the region in Medusa. */
export function methodsFromProviders(providerIds: string[]): PaymentMethod[] {
  return PAYMENT_METHODS.filter((method) => providerIds.includes(PAYMENT_PROVIDER[method]));
}
