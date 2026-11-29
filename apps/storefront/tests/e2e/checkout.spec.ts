import type { Page } from "@playwright/test";
import { latestOrder, openOrders, paypalState, stock } from "./backend";
import { expect, expectNoA11yViolations, test, withFreshData } from "./fixtures";
import { BUYER, EN, PAINTINGS, addToCart, chf, fillCheckoutForm } from "./helpers";

withFreshData();

const submit = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).click();

test.describe("checkout", () => {
  test("the summary shows the framed price and the shipping; bank transfer and PayPal can be chosen", async ({
    page,
  }) => {
    await addToCart(page, PAINTINGS.dawn.handle, "Black");
    await page.goto(`${EN}/checkout`);

    const summary = page.getByRole("complementary", { name: "Order summary" });
    await expect(summary).toContainText("Black");
    await expect(summary).toContainText(chf(565)); // 480 + 60 frame + 25 shipping
    await expect(page.getByRole("radio")).toHaveCount(2); // Stripe is not configured in the tests
    await expect(page.getByLabel("Country")).toHaveValue("ch");
    await expectNoA11yViolations(page);
  });

  test("the browser does not let empty required fields through; no order is created", async ({ page }) => {
    await addToCart(page, PAINTINGS.dawn.handle);
    await page.goto(`${EN}/checkout`);
    await submit(page, "Place order");
    await expect(page).toHaveURL(/\/en\/checkout$/);
    expect(await openOrders()).toHaveLength(0);
  });
});

test.describe("bank transfer", () => {
  test("placing the order: bank details, the painting is reserved, the cart is empty", async ({ page }) => {
    await addToCart(page, PAINTINGS.dawn.handle, "White");
    await fillCheckoutForm(page, "transfer");
    await submit(page, "Place order");

    await expect(page).toHaveURL(/\/en\/order\/order_\w+$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you for your order!");
    const bank = page.getByRole("region", { name: "Bank transfer details" });
    await expect(bank).toContainText("CH93 0076 2011 6238 5295 7");
    await expect(bank).toContainText(chf(565));
    await expect(page.getByText("White").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Cart (empty)" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    const order = await latestOrder();
    expect(order).toMatchObject({ total: 565, email: BUYER.email, payment_status: "authorized" });
    expect(await stock(PAINTINGS.dawn.handle)).toBe(0);

    await page.goto(`${EN}/cart`);
    await expect(page.getByText("Your cart is empty.")).toBeVisible();
    await page.goto(`${EN}/gallery/${PAINTINGS.dawn.handle}`);
    await expect(page.getByText("This painting has already been sold.")).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("a German order shows German texts and the German frame name", async ({ page }) => {
    await page.goto(`/gallery/${PAINTINGS.rose.handle}`);
    await page.getByRole("radio", { name: /Schwarz/ }).check();
    await page.getByRole("button", { name: "In den Warenkorb legen" }).click();
    await expect(page.getByRole("status")).toBeVisible();
    await page.goto("/checkout");
    await page.getByLabel("Vollständiger Name").fill(BUYER.name);
    await page.getByLabel("E-Mail").fill(BUYER.email);
    await page.getByLabel("Postleitzahl").fill(BUYER.zip);
    await page.getByLabel("Ort").fill(BUYER.city);
    await page.getByLabel("Strasse, Hausnummer").fill(BUYER.address);
    await page.getByRole("radio", { name: /Banküberweisung/ }).check();
    await page.getByLabel(/AGB/).check();
    await page.getByRole("button", { name: "Bestellung abschicken" }).click();

    await expect(page).toHaveURL(/localhost:3100\/order\/order_\w+$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vielen Dank für deine Bestellung!");
    await expect(page.getByText("Schwarz").first()).toBeVisible();
    const order = await latestOrder();
    expect(order.items[0].variant_title).toBe("Schwarz");
  });

  test("another customer cannot buy a painting that was just sold: understandable error", async ({ browser }) => {
    const first = await (await browser.newContext()).newPage();
    const second = await (await browser.newContext()).newPage();
    await addToCart(second, PAINTINGS.lavender.handle); // already in the second customer's cart
    await addToCart(first, PAINTINGS.lavender.handle);
    await fillCheckoutForm(first, "transfer");
    await submit(first, "Place order");
    await expect(first).toHaveURL(/\/order\//);

    await fillCheckoutForm(second, "transfer");
    await submit(second, "Place order");
    await expect(second.locator("p[role=alert]")).toContainText("no longer available");
    await expect(second).toHaveURL(/\/en\/checkout$/);
    expect(await openOrders()).toHaveLength(1);
  });
});

test.describe("PayPal", () => {
  test("approval on PayPal: the order is placed on return", async ({ page }) => {
    await addToCart(page, PAINTINGS.sea.handle, "Black");
    await fillCheckoutForm(page, "paypal");
    await submit(page, "Continue to payment");

    await expect(page.getByRole("heading", { name: "Mock PayPal" })).toBeVisible();
    await expect(page.locator("#amount")).toHaveText("435.00 CHF"); // 360 + 50 + 25
    await page.locator("#approve").click();

    await expect(page).toHaveURL(/\/en\/order\/order_\w+\?payment=success/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you for your purchase!");
    expect(await latestOrder()).toMatchObject({ total: 435, payment_status: "authorized" });
    expect((await paypalState()).orders[0]).toMatchObject({ status: "COMPLETED", currency: "CHF" });
    expect(await stock(PAINTINGS.sea.handle)).toBe(0);
  });

  test("cancelling on PayPal: back to the cart, which is still there; no order", async ({ page }) => {
    await addToCart(page, PAINTINGS.sea.handle);
    await fillCheckoutForm(page, "paypal");
    await submit(page, "Continue to payment");
    await page.locator("#cancel").click();

    await expect(page).toHaveURL(/\/en\/cart\?payment=cancelled/);
    await expect(page.getByText("The payment was cancelled")).toBeVisible();
    await expect(page.getByText(PAINTINGS.sea.title).first()).toBeVisible();
    expect(await openOrders()).toHaveLength(0);
    expect(await stock(PAINTINGS.sea.handle)).toBe(1);
  });

  test("a German customer comes back to the German pages", async ({ page }) => {
    await page.goto(`/gallery/${PAINTINGS.lavender.handle}`);
    await page.getByRole("button", { name: "In den Warenkorb legen" }).click();
    await expect(page.getByRole("status")).toBeVisible();
    await page.goto("/checkout");
    await page.getByLabel("Vollständiger Name").fill(BUYER.name);
    await page.getByLabel("E-Mail").fill(BUYER.email);
    await page.getByLabel("Postleitzahl").fill(BUYER.zip);
    await page.getByLabel("Ort").fill(BUYER.city);
    await page.getByLabel("Strasse, Hausnummer").fill(BUYER.address);
    await page.getByRole("radio", { name: /^PayPal/ }).check();
    await page.getByLabel(/AGB/).check();
    await page.getByRole("button", { name: "Weiter zur Zahlung" }).click();
    await page.locator("#cancel").click();

    await expect(page).toHaveURL(/localhost:3100\/cart\?payment=cancelled/);
    await expect(page.getByText("Die Zahlung wurde abgebrochen")).toBeVisible();
  });
});

test("an invalid or unknown order id gives 404", async ({ page }) => {
  expect((await page.goto(`${EN}/order/does-not-exist`))?.status()).toBe(404);
  expect((await page.goto(`${EN}/order/order_${"A".repeat(26)}`))?.status()).toBe(404);
});
