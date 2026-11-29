# Balassa Edina Arts – webshop

A webshop for original paintings, in **German (default) and English**, prices in **Swiss francs (CHF)**.

| Part | Folder | Technology | Runs at |
| --- | --- | --- | --- |
| Shop backend + **admin** | `apps/backend` | [Medusa](https://medusajs.com) 2, PostgreSQL | http://localhost:9000 · admin: http://localhost:9000/app |
| Storefront (website) | `apps/storefront` | Next.js 16, React 19, Tailwind CSS 4, next-intl | http://localhost:8000 (German) · http://localhost:8000/en (English) |

Everything is managed in the **Medusa admin**: paintings, prices, frames, stock, orders, payments, customers,
translations, and the messages of the contact form (menu item **Messages**).

## How the paintings are modelled

- Every painting is a **product**. Base texts (title, subtitle = short description, material = technique,
  description) are in **German**; the **English** version is added under *Settings → Translations*.
- Width / height / length (= depth) of the product are the **size in cm**; `metadata.year` is the year it was painted.
- The frame choice is the product option **"Rahmen"**, one **variant** per choice: *Ohne Rahmen*, *Schwarz*, *Weiss*,
  *Eiche natur*. Each variant has its own price, so the frame surcharge is simply the price difference.
  A painting without a frame option has only the *Ohne Rahmen* variant. The variant metadata `frame`
  (`none` / `black` / `white` / `oak`) and `color` (hex) give the storefront its colour swatches.
- All variants of a painting share **one inventory item with stock 1**: once it is bought (in any frame), it is sold.
  Paintings without stock appear on the "Past works" page automatically.
- Paintings in the collection **`featured`** are shown on the home page.

## Payment

| Method | Medusa provider | Setup |
| --- | --- | --- |
| Bank transfer | `pp_system_default` (built-in) | `BANK_*` in the storefront's `.env.local`. When the money has arrived, **capture** the payment on the order in the admin. |
| Card, Apple Pay, Google Pay (and e.g. TWINT if enabled in Stripe) | `pp_stripe_stripe` (official Stripe provider) | Backend: `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET` (webhook URL: `<backend>/hooks/payment/stripe_stripe`). Storefront: `STRIPE_PUBLISHABLE_KEY`. |
| PayPal | `pp_paypal_paypal` (`apps/backend/src/modules/paypal`) | Backend: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_MODE=live` in production. |

Enable the providers for the region in *Settings → Regions → Schweiz*. Only the enabled methods appear at the checkout.
Card and PayPal payments are **authorized** at checkout and **captured** in the admin (e.g. when you ship) –
authorizations expire after a few days, so capture them in time.

**VAT:** no tax rate is set (small businesses below the Swiss VAT threshold do not charge VAT). Once registered,
add the 8.1 % rate in *Settings → Tax Regions* – prices stay the same, as they are entered tax-inclusive.

## Quick start (local machine)

Requirements: **Node.js 22**, **PostgreSQL 15+**.

```bash
npm install

# 1. Backend
cd apps/backend
cp .env.template .env            # set DATABASE_URL (an empty PostgreSQL database)
npx medusa db:migrate            # creates the tables and the store (CHF, Switzerland, DE/EN) – prints the publishable key
npm run seed:demo                # optional: 6 demo paintings with generated placeholder images
npx medusa user -e you@example.com -p "a-strong-password"
npm run dev                      # http://localhost:9000/app

# 2. Storefront (second terminal)
cd apps/storefront
cp .env.example .env.local       # paste the publishable key into MEDUSA_PUBLISHABLE_KEY
npm run dev                      # http://localhost:8000
```

(From the repository root, `npm run dev` starts both.)

## Tests

| Command | What it runs |
| --- | --- |
| `cd apps/backend && npm run test:unit` | PayPal payment provider (fake PayPal API) |
| `cd apps/backend && DB_USERNAME=… DB_PASSWORD=… npm run test:integration:http` | Against a throwaway PostgreSQL database: store setup (CHF, regions, shipping, translations), demo paintings, buying (a painting can only be sold once), contact form API |
| `cd apps/storefront && npm test` | Unit tests: painting mapping, checkout validation, order states, formatting, rate limiting |
| `cd apps/storefront && PLAYWRIGHT_CHROME_PATH=… npm run test:e2e` | Playwright in the browser against a real Medusa backend on its own database (`balassaedinaarts_e2e`) and a fake PayPal: shop, painting page, cart, checkout with bank transfer and PayPal, German/English, mobile, accessibility (axe), SEO |

## Going live

- Backend: any Node.js host with PostgreSQL (and ideally Redis: `REDIS_URL`), e.g. Medusa Cloud, Railway, a VPS.
  Set long random `JWT_SECRET` / `COOKIE_SECRET`, the real `STORE_CORS` / `ADMIN_CORS` / `AUTH_CORS` and
  `MEDUSA_BACKEND_URL`. For product images in production, configure a file provider such as S3 and set the
  storefront's `MEDIA_URL` to its host.
- Storefront: any Next.js host (e.g. Vercel). Set `NEXT_PUBLIC_SITE_URL` to the real domain.

## To do before going live

- Replace the demo paintings and `apps/storefront/public/images/hero.webp` / `artist.webp` with real photos
- `apps/storefront/lib/site.ts` → e-mail, Instagram, Pinterest
- `apps/storefront/messages/*.json` (`info` section) → real terms, privacy policy, imprint, returns and shipping texts,
  checked by a lawyer (the current ones are placeholders)
- Order confirmation e-mails: add a notification provider in Medusa (e.g. SendGrid / Resend) and a subscriber for `order.placed`
