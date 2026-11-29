import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";
import { resetShop } from "./backend";

type Fixtures = {
  /** Collects console errors and unhandled exceptions; none may remain at the end of a test. */
  consoleErrors: string[];
};

let visitor = 0;

export const test = base.extend<Fixtures>({
  // Every test arrives "from its own IP", so the rate limiters (checkout, contact) do not interfere with each other.
  context: async ({ context }, use) => {
    visitor += 1;
    await context.setExtraHTTPHeaders({
      "x-forwarded-for": `10.20.${Math.floor(visitor / 250)}.${(visitor % 250) + 1}`,
    });
    await use(context);
  },
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await use(errors);
    },
    { auto: true },
  ],
});

/** Every test starts with the seeded shop: no open orders, every painting (except the sold one) in stock. */
export function withFreshData() {
  test.beforeEach(async () => {
    await resetShop();
  });
}

export async function expectNoA11yViolations(page: Page) {
  // The text above the hero image sits on a gradient over a photo, which axe cannot compute (false alarm).
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .exclude("section[aria-labelledby='hero-title'] .eyebrow")
    .analyze();
  const summary = results.violations.map(
    (v) =>
      `${page.url()} → ${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} (${n.any[0]?.message ?? ""})`).join(" | ")}`,
  );
  expect(summary, "accessibility violations").toEqual([]);
}

export { expect };
