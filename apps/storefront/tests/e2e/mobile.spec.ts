import { expect, test, withFreshData } from "./fixtures";
import { EN, PAINTINGS } from "./helpers";

withFreshData();

test("on mobile the hamburger menu opens and navigates, with no horizontal scrolling", async ({ page }) => {
  await page.goto(EN);
  await expect(page.getByRole("navigation", { name: "Main menu" })).toBeHidden();

  await page.getByRole("button", { name: "Menu" }).click();
  const mobileNav = page.getByRole("navigation", { name: "Mobile menu" });
  await expect(mobileNav).toBeVisible();
  await mobileNav.getByRole("link", { name: "Shop" }).click();
  await expect(page).toHaveURL(/\/en\/gallery$/);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("on mobile the language can be switched", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("list", { name: "Sprache" }).getByRole("link", { name: "en" }).click();
  await expect(page).toHaveURL(/\/en$/);
});

test("on mobile adding a painting to the cart works", async ({ page }) => {
  await page.goto(`${EN}/gallery/${PAINTINGS.dawn.handle}`);
  await page.getByRole("radio", { name: /Black frame/ }).check();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("link", { name: "Cart (1 item)" })).toBeVisible();
});
