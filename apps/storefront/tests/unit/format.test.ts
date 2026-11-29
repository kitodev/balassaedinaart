import { describe, expect, it } from "vitest";
import { formatPrice, formatSize } from "@/lib/format";

const plain = (text: string) => text.replace(/[\s’]/g, (c) => (c === "’" ? "'" : " "));

describe("formatPrice", () => {
  it("Swiss francs in front of the amount, in both languages", () => {
    expect(plain(formatPrice(480, "de"))).toBe("CHF 480");
    expect(plain(formatPrice(480, "en"))).toBe("CHF 480");
  });

  it("groups thousands the Swiss way", () => {
    expect(plain(formatPrice(1480, "de"))).toBe("CHF 1'480");
  });

  it("shows no decimals and rounds", () => {
    expect(plain(formatPrice(12.6, "de"))).toBe("CHF 13");
  });

  it("formats another currency when Medusa sends one", () => {
    expect(plain(formatPrice(450, "en", "EUR"))).toBe("€450");
  });
});

describe("formatSize", () => {
  it("width × height cm", () => {
    expect(formatSize(80, 100)).toBe("80 × 100 cm");
  });

  it("uses a decimal point (Swiss formatting) in both languages", () => {
    expect(formatSize(50.5, 60, null, "de")).toBe("50.5 × 60 cm");
    expect(formatSize(50.5, 60, null, "en")).toBe("50.5 × 60 cm");
  });

  it("shows the depth when there is one, and leaves out a null or zero depth", () => {
    expect(formatSize(80, 100, 3.8)).toBe("80 × 100 × 3.8 cm");
    expect(formatSize(80, 100, null)).toBe("80 × 100 cm");
    expect(formatSize(80, 100, 0)).toBe("80 × 100 cm");
  });
});
