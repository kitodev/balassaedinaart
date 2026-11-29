import type { Page } from "@playwright/test";
import { expect, test, withFreshData } from "./fixtures";
import { EN, PAINTINGS } from "./helpers";

withFreshData();

async function jsonLd(page: Page, type: string) {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  return blocks.map((block) => JSON.parse(block)).find((item) => [item["@type"]].flat().includes(type));
}

/** Exactly one h1, and no heading level is skipped (h1 → h3 without an h2). */
async function expectHeadingOutline(page: Page) {
  const levels = await page
    .locator("main h1, main h2, main h3, main h4")
    .evaluateAll((headings) => headings.map((heading) => Number(heading.tagName[1])));
  expect(levels.filter((level) => level === 1)).toHaveLength(1);
  expect(levels[0]).toBe(1);
  levels.forEach((level, index) => {
    if (index > 0) expect(level - levels[index - 1]!).toBeLessThanOrEqual(1);
  });
}

const PUBLIC_PAGES = ["", "/gallery", "/sold", "/about", "/contact", `/gallery/${PAINTINGS.dawn.handle}`, "/info/terms"];

test.describe("SEO and semantic HTML", () => {
  for (const path of PUBLIC_PAGES) {
    test(`${path || "/"}: title, description, canonical, share preview and a clean heading outline`, async ({
      page,
    }) => {
      await page.goto(`${EN}${path}`);
      await expect(page).toHaveTitle(/Balassa Edina/);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/en${path}$`));
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", new RegExp(`/en${path}$`));
      await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute("content", /^https?:\/\//);
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
      if (!path.startsWith("/info")) {
        await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{30,}/);
      }
      await expect(page.locator("header").first()).toBeVisible();
      await expect(page.locator("main#content")).toHaveCount(1);
      await expect(page.locator("footer")).toHaveCount(1);
      await expectHeadingOutline(page);
    });
  }

  test("structured data: website, shop collection, painting breadcrumb, artist and contact", async ({ page }) => {
    await page.goto(EN);
    expect(await jsonLd(page, "WebSite")).toMatchObject({ name: "Balassa Edina Arts" });
    expect(await jsonLd(page, "Organization")).toHaveProperty("@id");

    await page.goto(`${EN}/gallery`);
    const collection = await jsonLd(page, "CollectionPage");
    expect(collection.mainEntity.numberOfItems).toBe(5);
    expect(collection.mainEntity.itemListElement[0].url).toMatch(/\/en\/gallery\//);

    await page.goto(`${EN}/gallery/${PAINTINGS.dawn.handle}`);
    const breadcrumb = await jsonLd(page, "BreadcrumbList");
    expect(breadcrumb.itemListElement.map((item: { name: string }) => item.name)).toEqual([
      "Home",
      "Shop",
      PAINTINGS.dawn.title,
    ]);
    expect((await jsonLd(page, "Product")).offers.seller).toHaveProperty("@id");
    await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute("content", /\/static\//);

    await page.goto(`${EN}/about`);
    expect((await jsonLd(page, "ProfilePage")).mainEntity).toMatchObject({ "@type": "Person", name: "Balassa Edina" });

    await page.goto(`${EN}/contact`);
    expect(await jsonLd(page, "ContactPage")).toBeTruthy();
  });

  test("the German home page is the default (x-default) and has its own title and share text", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "de_CH");
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
      "href",
      /localhost:3100\/?$/,
    );
  });

  test("private pages are kept out of search results", async ({ page }) => {
    for (const path of ["/cart", "/checkout", "/account/login"]) {
      await page.goto(`${EN}${path}`);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    }
  });
});
