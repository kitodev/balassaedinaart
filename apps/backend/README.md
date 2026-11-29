# Balassa Edina Arts – Medusa backend

Medusa 2 application with the admin dashboard (`/app`). See the main [README](../../README.md).

- `medusa-config.ts` – database, CORS, payment providers (Stripe / PayPal only when their keys are set)
- `src/migration-scripts/initial-data-seed.ts` – the store: CHF, region Schweiz (CH, LI), DE/EN, atelier, insured shipping
- `src/scripts/seed-paintings.ts` – demo paintings (`npm run seed:demo`)
- `src/modules/paypal` – PayPal payment provider (Orders v2, authorize → capture)
- `src/modules/contact` + `src/api/*/contact-messages` + `src/admin/routes/messages` – contact form messages
