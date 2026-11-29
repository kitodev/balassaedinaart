import { describe, expect, it } from "vitest";
import { orderState } from "@/lib/orders";
import { checkoutSchema, methodsFromProviders, splitName } from "@/lib/validation/checkout";

const valid = {
  name: "Anna Muster",
  email: "anna@example.ch",
  phone: "",
  country: "ch",
  zip: "8001",
  city: "Zürich",
  address: "Bahnhofstrasse 1",
  note: "",
  paymentMethod: "transfer",
  acceptTerms: true,
};

describe("checkoutSchema", () => {
  it("accepts a valid order and trims whitespace", () => {
    const parsed = checkoutSchema.parse({ ...valid, name: "  Anna Muster  " });
    expect(parsed.name).toBe("Anna Muster");
  });

  it("Liechtenstein is a shipping country too", () => {
    expect(checkoutSchema.safeParse({ ...valid, country: "li", zip: "9490" }).success).toBe(true);
  });

  it.each([
    ["a country outside the region", { country: "de" }],
    ["an invalid e-mail", { email: "not-an-email" }],
    ["a missing postcode", { zip: "" }],
    ["an unknown payment method", { paymentMethod: "bitcoin" }],
    ["terms not accepted", { acceptTerms: false }],
    ["a note that is too long", { note: "x".repeat(1001) }],
  ])("rejects %s", (_name, override) => {
    expect(checkoutSchema.safeParse({ ...valid, ...override }).success).toBe(false);
  });
});

describe("splitName", () => {
  it.each([
    ["Anna Muster", { first_name: "Anna", last_name: "Muster" }],
    ["Anna Maria  Muster", { first_name: "Anna Maria", last_name: "Muster" }],
    ["Madonna", { first_name: "Madonna", last_name: "" }],
  ])("%j", (name, expected) => {
    expect(splitName(name)).toEqual(expected);
  });
});

describe("methodsFromProviders", () => {
  it("offers only the methods whose Medusa provider is enabled, in a fixed order", () => {
    expect(methodsFromProviders(["pp_paypal_paypal", "pp_system_default"])).toEqual(["transfer", "paypal"]);
    expect(methodsFromProviders(["pp_stripe_stripe"])).toEqual(["card"]);
    expect(methodsFromProviders([])).toEqual([]);
  });
});

describe("orderState", () => {
  it("a cancelled order is cancelled whatever the payment says", () => {
    expect(orderState("canceled", "captured", "card")).toBe("cancelled");
  });

  it("a bank transfer order waits for the money until the payment is captured in the admin", () => {
    expect(orderState("pending", "authorized", "transfer")).toBe("transfer");
    expect(orderState("pending", "captured", "transfer")).toBe("paid");
  });

  it("card and PayPal payments count as paid once authorized", () => {
    expect(orderState("pending", "authorized", "card")).toBe("paid");
    expect(orderState("pending", "authorized", "paypal")).toBe("paid");
  });

  it("anything else is still pending", () => {
    expect(orderState("pending", "not_paid", "card")).toBe("pending");
  });
});
