import { expect, test, withFreshData } from "./fixtures";
import { EN, PAINTINGS, addToCart, chf } from "./helpers";

withFreshData();

test.describe("German by default, English under /en", () => {
  test("the root is German, even for a browser that prefers English", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Kunst, die dein Herz");
    await expect(page.locator("article", { hasText: PAINTINGS.dawn.title })).toContainText(chf(480));
  });

  test("/en is English", async ({ page }) => {
    await page.goto(EN);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Art that makes your heart");
  });

  test("/de is not a separate address: it goes to the root", async ({ page }) => {
    await page.goto("/de/gallery");
    await expect(page).toHaveURL(/localhost:3100\/gallery$/);
  });

  test("all routes are English in both languages", async ({ page }) => {
    for (const path of ["/gallery", "/sold", "/about", "/contact", "/cart", "/checkout"]) {
      for (const prefix of ["", EN]) {
        expect((await page.goto(`${prefix}${path}`))?.status(), `${prefix}${path}`).toBe(200);
      }
    }
    for (const path of ["/galerie", "/festmenyek", "/kosar", "/kontakt", "/admin"]) {
      expect((await page.goto(path))?.status(), path).toBe(404);
    }
  });
});

test.describe("language switcher and Medusa translations", () => {
  test("switches the language and stays on the same page", async ({ page }) => {
    await page.goto(`/gallery/${PAINTINGS.dawn.handle}`);
    await expect(page.getByText("Endpreis in CHF, zzgl. Versand")).toBeVisible();

    await page.getByRole("list", { name: "Sprache" }).getByRole("link", { name: "en" }).click();
    await expect(page).toHaveURL(/\/en\/gallery\/golden-dawn$/);
    await expect(page.getByText("Final price in CHF, shipping extra")).toBeVisible();

    await page.getByRole("list", { name: "Language" }).getByRole("link", { name: "de" }).click();
    await expect(page).toHaveURL(/localhost:3100\/gallery\/golden-dawn$/);
    await expect(page.getByText("Nur 1 Stück verfügbar!")).toBeVisible();
  });

  test("the painting texts and frame names come from Medusa in the page language", async ({ page }) => {
    await page.goto(`/gallery/${PAINTINGS.dawn.handle}`);
    await expect(page.getByText("Handgemalt: Acryl, Strukturpaste, Blattgold auf Leinwand")).toBeVisible();
    await expect(page.getByRole("group", { name: "Rahmen" }).getByText("Eiche natur")).toBeVisible();

    await page.goto(`${EN}/gallery/${PAINTINGS.dawn.handle}`);
    await expect(page.getByText("Handpainted: Acrylic, texture paste, gold leaf on canvas")).toBeVisible();
    await expect(page.getByRole("group", { name: "Frame" }).getByText("Natural oak frame")).toBeVisible();
  });

  test("the cart follows the language, including the frame name", async ({ page }) => {
    await addToCart(page, PAINTINGS.dawn.handle, "Black");
    await page.goto("/cart");
    await expect(page.getByText("Schwarz")).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Zusammenfassung" })).toContainText(chf(565));

    await page.goto(`${EN}/cart`);
    await expect(page.getByText("Black", { exact: true })).toBeVisible();
  });
});
