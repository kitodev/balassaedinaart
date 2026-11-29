import { contactMessages, setStock } from "./backend";
import { expect, expectNoA11yViolations, test, withFreshData } from "./fixtures";
import { EN, PAINTINGS, addToCart, chf } from "./helpers";

withFreshData();

test.describe("home page and gallery", () => {
  test("the price is visible under every featured painting on the home page", async ({ page }) => {
    await page.goto(EN);
    await expect(page).toHaveTitle(/Balassa Edina/i);
    const dawn = page.locator("article", { hasText: PAINTINGS.dawn.title });
    await expect(dawn).toContainText(chf(480));
    await expect(dawn.getByRole("img").first()).toBeVisible();
  });

  test("the shop lists the paintings for sale; sold ones have their own page", async ({ page }) => {
    await page.goto(`${EN}/gallery`);
    await expect(page.locator("article")).toHaveCount(5);
    await expect(page.getByText(PAINTINGS.sold.title)).toHaveCount(0);

    await page.goto(`${EN}/sold`);
    await expect(page.locator("article", { hasText: PAINTINGS.sold.title })).toContainText("Sold out");
  });

  test("the pages can be reached from the main menu", async ({ page }) => {
    await page.goto(EN);
    await page.getByRole("navigation", { name: "Main menu" }).getByRole("link", { name: "Shop" }).click();
    await expect(page).toHaveURL(/\/en\/gallery$/);
  });

  test("a missing page or painting gives 404, in both languages", async ({ page }) => {
    expect((await page.goto(`${EN}/no-such-page`))?.status()).toBe(404);
    expect((await page.goto("/no-such-page"))?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Diese Seite wurde nicht gefunden");
    expect((await page.goto(`${EN}/gallery/no-such-painting`))?.status()).toBe(404);
  });

  test("the home page, the shop and the painting page are accessible", async ({ page }) => {
    for (const path of [EN, `${EN}/gallery`, `${EN}/gallery/${PAINTINGS.dawn.handle}`, "/", "/gallery"]) {
      await page.goto(path);
      await expectNoA11yViolations(page);
    }
  });
});

test.describe("painting page (like the reference shop)", () => {
  test("title, price note, availability, details and four frame choices; the total follows the frame", async ({
    page,
  }) => {
    await page.goto(`${EN}/gallery/${PAINTINGS.dawn.handle}`);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(PAINTINGS.dawn.title);
    await expect(page.getByText("Final price in CHF, shipping extra")).toBeVisible();
    await expect(page.getByText("Only 1 piece available!")).toBeVisible();
    await expect(page.getByText("Size: 80 × 100 × 3.8 cm")).toBeVisible();
    await expect(page.getByText("Handpainted: Acrylic, texture paste, gold leaf on canvas")).toBeVisible();
    await expect(page.getByRole("heading", { name: /UNIQUE PIECE/ })).toBeVisible();

    const frames = page.getByRole("group", { name: "Frame" });
    await expect(frames.getByRole("radio")).toHaveCount(4);
    await expect(frames.getByRole("radio", { name: /Without frame/ })).toBeChecked();

    const total = page.getByText("Total").locator("xpath=following-sibling::*[1]");
    await expect(total).toHaveText(chf(480));
    await frames.getByRole("radio", { name: /Black frame/ }).check();
    await expect(total).toHaveText(chf(540));
    await frames.getByRole("radio", { name: /Without frame/ }).check();
    await expect(total).toHaveText(chf(480));
  });

  test("the gallery shows a counter and thumbnails, and switching works", async ({ page }) => {
    await page.goto(`${EN}/gallery/${PAINTINGS.dawn.handle}`);
    const gallery = page.getByRole("group", { name: "Image gallery" });
    await expect(gallery.getByText("1 / 3")).toBeVisible();
    await gallery.getByRole("button", { name: "Show image 3" }).click();
    await expect(gallery.getByText("3 / 3")).toBeVisible();
  });

  test("the image can be enlarged to full screen and paged with the arrows", async ({ page }) => {
    await page.goto(`${EN}/gallery/${PAINTINGS.dawn.handle}`);
    await page.getByRole("button", { name: "Enlarge image" }).click();
    const lightbox = page.getByRole("dialog", { name: /full screen/ });
    await expect(lightbox).toBeVisible();
    await expect(lightbox.getByText("1 / 3")).toBeVisible();
    await lightbox.getByRole("button", { name: "Next image" }).click();
    await expect(lightbox.getByText("2 / 3")).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(lightbox.getByText("1 / 3")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(lightbox).toBeHidden();
  });

  test("the configured payment methods are shown under the cart button", async ({ page }) => {
    await page.goto(`${EN}/gallery/${PAINTINGS.dawn.handle}`);
    const payments = page.getByRole("list", { name: "Pay securely with" }).first();
    await expect(payments.getByRole("img", { name: "PayPal" })).toBeVisible();
    await expect(payments.getByText("Bank transfer")).toBeVisible();
    await expect(payments.getByRole("img", { name: "Visa" })).toHaveCount(0); // Stripe is not configured in the tests
  });

  test("a painting without a frame option has no frame selector", async ({ page }) => {
    await page.goto(`${EN}/gallery/${PAINTINGS.lavender.handle}`);
    await expect(page.getByRole("group", { name: "Frame" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add to cart" })).toBeVisible();
  });

  test("a sold painting cannot be added to the cart", async ({ page }) => {
    await page.goto(`${EN}/gallery/${PAINTINGS.sold.handle}`);
    await expect(page.getByText("This painting has already been sold.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add to cart" })).toHaveCount(0);
  });

  test("SEO: canonical, language alternates, description and Product JSON-LD in CHF", async ({ page }) => {
    await page.goto(`${EN}/gallery/${PAINTINGS.dawn.handle}`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.+/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en\/gallery\/golden-dawn$/);
    await expect(page.locator('link[rel="alternate"][hreflang="de"]')).toHaveAttribute(
      "href",
      /localhost:3100\/gallery\/golden-dawn$/,
    );

    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    const data = blocks.map((block) => JSON.parse(block)).find((item) => [item["@type"]].flat().includes("Product"));
    expect(data.offers).toMatchObject({ price: 480, priceCurrency: "CHF" });
    expect(data.offers.availability).toContain("InStock");
  });

  test("the sitemap lists both languages, robots.txt keeps private pages out", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/gallery/golden-dawn");
    expect(sitemap).toContain("/en/gallery/golden-dawn");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /checkout");
  });
});

test.describe("cart (stored in Medusa)", () => {
  test("adding a framed painting updates the count and the total, and survives a reload", async ({ page }) => {
    await addToCart(page, PAINTINGS.dawn.handle, "Natural oak");
    await expect(page.getByRole("link", { name: "Cart (1 item)" })).toBeVisible();

    await page.getByRole("link", { name: /Continue to the cart/ }).click();
    await expect(page).toHaveURL(/\/en\/cart$/);
    await expect(page.getByText("Natural oak")).toBeVisible();
    const summary = page.getByRole("complementary", { name: "Summary" });
    await expect(summary).toContainText(chf(540));
    await expect(summary).toContainText(chf(565)); // + CHF 25 insured shipping

    await page.reload();
    await expect(page.getByText(PAINTINGS.dawn.title).first()).toBeVisible();
  });

  test("two paintings, removing one, then the empty cart message", async ({ page }) => {
    await addToCart(page, PAINTINGS.dawn.handle);
    await addToCart(page, PAINTINGS.sea.handle);
    await page.goto(`${EN}/cart`);
    const summary = page.getByRole("complementary", { name: "Summary" });
    await expect(summary).toContainText(chf(840));

    await page.getByRole("button", { name: "Remove" }).first().click();
    await expect(page.getByRole("button", { name: "Remove" })).toHaveCount(1);
    await page.getByRole("button", { name: "Remove" }).click();
    await expect(page.getByText("Your cart is empty.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Cart (empty)" })).toBeVisible();
  });

  test("several pieces of one painting: quantity on the painting page and in the cart, limited by the stock", async ({
    page,
  }) => {
    await setStock(PAINTINGS.dawn.handle, 3);
    await page.goto(`${EN}/gallery/${PAINTINGS.dawn.handle}`);
    await expect(page.getByText("Only 3 pieces available!")).toBeVisible();
    const total = page.getByText("Total").locator("xpath=following-sibling::*[1]");

    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByRole("spinbutton", { name: "Quantity" })).toHaveValue("2");
    await expect(total).toHaveText(chf(960));
    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByRole("button", { name: "Increase quantity" })).toBeDisabled(); // 3 = the whole stock

    await page.getByRole("button", { name: "Decrease quantity" }).click();
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("link", { name: "Cart (2 items)" })).toBeVisible();

    await page.goto(`${EN}/cart`);
    await expect(page.getByText(`${chf(480)} each`)).toBeVisible();
    const summary = page.getByRole("complementary", { name: "Summary" });
    await expect(summary).toContainText(chf(960));

    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(summary).toContainText(chf(1440));
    await page.getByRole("button", { name: "Increase quantity" }).click(); // a 4th piece does not exist
    await expect(page.locator("p[role=alert]")).toContainText("that many pieces are not available");
    await expect(summary).toContainText(chf(1440));
  });

  test("two frames of the same painting can be in the cart as separate lines", async ({ page }) => {
    await setStock(PAINTINGS.dawn.handle, 2);
    await addToCart(page, PAINTINGS.dawn.handle, "White");
    await addToCart(page, PAINTINGS.dawn.handle, "Black");
    await page.goto(`${EN}/cart`);
    await expect(page.getByRole("button", { name: "Remove" })).toHaveCount(2);
    await expect(page.getByRole("link", { name: "Cart (2 items)" })).toBeVisible();
  });

  test("the checkout does not allow ordering with an empty cart", async ({ page }) => {
    await page.goto(`${EN}/checkout`);
    await expect(page.getByText("Your cart is empty.")).toBeVisible();
    await expect(page.getByRole("button", { name: /Place order|Continue to payment/ })).toHaveCount(0);
  });
});

test.describe("contact and content pages", () => {
  test("a message reaches the Medusa admin; an invalid e-mail address is stopped by the browser", async ({ page }) => {
    await page.goto(`${EN}/contact`);
    await page.getByLabel("Name").fill("Julia Keller");
    await page.getByLabel("E-mail").fill("not-an-email");
    await page.getByLabel("Message").fill("Hello, do you paint commissions?");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("status")).toHaveCount(0);

    await page.getByLabel("E-mail").fill("julia@example.ch");
    await page.getByLabel("Subject").selectOption("Commission");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("status")).toContainText("Thank you for your message");

    const [message] = await contactMessages();
    expect(message).toMatchObject({ name: "Julia Keller", subject: "Commission", locale: "en-GB" });
  });

  test("the legal and information pages load in both languages", async ({ page }) => {
    for (const prefix of ["", EN]) {
      for (const slug of ["terms", "privacy", "shipping", "returns", "imprint"]) {
        expect((await page.goto(`${prefix}/info/${slug}`))?.status(), `${prefix}/info/${slug}`).toBe(200);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      }
    }
  });
});
