import { afterEach, describe, expect, it, vi } from "vitest";
import { bankDetails, localeUrl, siteUrl } from "@/lib/config";

afterEach(() => vi.unstubAllEnvs());

describe("siteUrl / localeUrl", () => {
  it("strips the trailing slash from the site address", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.ch/");
    expect(siteUrl()).toBe("https://example.ch");
  });

  it("German pages live at the root, English ones under /en", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.ch");
    expect(localeUrl("de", "/cart")).toBe("https://example.ch/cart");
    expect(localeUrl("en", "/cart", { payment: "failed" })).toBe("https://example.ch/en/cart?payment=failed");
    expect(localeUrl("de", "/")).toBe("https://example.ch/");
    expect(localeUrl("en", "/")).toBe("https://example.ch/en");
  });
});

describe("bankDetails", () => {
  it("missing bank details become empty strings", () => {
    vi.stubEnv("BANK_ACCOUNT_NAME", undefined);
    vi.stubEnv("BANK_IBAN", undefined);
    expect(bankDetails()).toEqual({ name: "", iban: "", bankName: "" });
  });

  it("reads the configured values", () => {
    vi.stubEnv("BANK_ACCOUNT_NAME", "Balassa Edina");
    vi.stubEnv("BANK_IBAN", "CH93 0076 2011 6238 5295 7");
    expect(bankDetails()).toMatchObject({ name: "Balassa Edina", iban: "CH93 0076 2011 6238 5295 7" });
  });
});
