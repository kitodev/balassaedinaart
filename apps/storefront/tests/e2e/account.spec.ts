import type { Page } from "@playwright/test";
import { latestOrder } from "./backend";
import { expect, expectNoA11yViolations, test, withFreshData } from "./fixtures";
import { EN, PAINTINGS, addToCart } from "./helpers";

withFreshData();

const PASSWORD = "very-secret-123";
const uniqueEmail = () => `anna.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@example.ch`;

async function registerAccount(page: Page, email: string) {
  await page.goto(`${EN}/account/register`);
  await page.getByLabel("First name").fill("Anna");
  await page.getByLabel("Last name").fill("Muster");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/en\/account$/);
}

test("register, log out and log in again; the account page greets the customer", async ({ page }) => {
  const email = uniqueEmail();
  await registerAccount(page, email);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hello Anna!");
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText("You have not ordered anything yet.")).toBeVisible();
  await expectNoA11yViolations(page);

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await page.goto(`${EN}/account`);
  await expect(page).toHaveURL(/\/en\/account\/login$/);

  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Wrong e-mail address or password.");

  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/en\/account$/);
  await expect(page.getByRole("link", { name: "My account" })).toBeVisible();
});

test("an e-mail address can only be registered once", async ({ page, browser }) => {
  const email = uniqueEmail();
  await registerAccount(page, email);

  const other = await (await browser.newContext()).newPage();
  await other.goto(`${EN}/account/register`);
  await other.getByLabel("First name").fill("Someone");
  await other.getByLabel("Last name").fill("Else");
  await other.getByLabel("E-mail").fill(email);
  await other.getByLabel("Password").fill(PASSWORD);
  await other.getByRole("button", { name: "Create account" }).click();
  await expect(other.locator("p[role=alert]")).toContainText("already an account");
});

test("a logged-in customer checks out with filled-in details and finds the order in the account", async ({ page }) => {
  const email = uniqueEmail();
  await addToCart(page, PAINTINGS.rose.handle); // the cart from before logging in is kept
  await registerAccount(page, email);

  await page.goto(`${EN}/checkout`);
  await expect(page.getByLabel("Full name")).toHaveValue("Anna Muster");
  await expect(page.getByLabel("E-mail")).toHaveValue(email);
  await page.getByLabel("Postal code").fill("8001");
  await page.getByLabel("City").fill("Zürich");
  await page.getByLabel("Street, house number").fill("Bahnhofstrasse 1");
  await page.getByRole("radio", { name: /Bank transfer/ }).check();
  await page.getByLabel(/terms and conditions/).check();
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page).toHaveURL(/\/en\/order\/order_\w+$/);

  const order = await latestOrder();
  expect(order.email).toBe(email);

  await page.goto(`${EN}/account`);
  const row = page.locator("tbody tr").first();
  await expect(row).toContainText("Open");
  await row.getByRole("link").click();
  await expect(page.getByText(PAINTINGS.rose.title).first()).toBeVisible();
});

test("the checkout offers to log in, and comes back to the checkout afterwards", async ({ page }) => {
  const email = uniqueEmail();
  await registerAccount(page, email);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/en$/);

  await addToCart(page, PAINTINGS.lavender.handle);
  await page.goto(`${EN}/checkout`);
  await page.getByRole("link", { name: "Log in" }).last().click();
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/en\/checkout$/);
  await expect(page.getByLabel("Full name")).toHaveValue("Anna Muster");
  await expect(page.getByText(PAINTINGS.lavender.title).first()).toBeVisible();
});
