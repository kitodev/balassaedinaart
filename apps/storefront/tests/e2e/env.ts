import os from "node:os";
import path from "node:path";

export const APP_PORT = 3100;
export const BACKEND_PORT = 9100;
export const PAYPAL_PORT = 4010;
export const APP_URL = `http://localhost:${APP_PORT}`;
export const BACKEND_URL = `http://localhost:${BACKEND_PORT}`;
export const PAYPAL_URL = `http://localhost:${PAYPAL_PORT}`;
export const ADMIN_EMAIL = "admin@example.com";
export const ADMIN_PASSWORD = "E2e-Password-123";
/** The backend launcher writes the store's publishable key here; the storefront launcher waits for it. */
export const KEY_FILE = path.join(os.tmpdir(), "bea-e2e-publishable-key");
export const E2E_DATABASE = "balassaedinaarts_e2e";
export const SHIPPING_PRICE = 25;

const databaseUser = process.env.E2E_DB_USER ?? "medusa";
const databasePassword = process.env.E2E_DB_PASSWORD ?? "medusa";
const databaseHost = process.env.E2E_DB_HOST ?? "localhost";
export const DATABASE_SERVER_URL = `postgres://${databaseUser}:${databasePassword}@${databaseHost}:5432`;

/** The Medusa backend under test: its own database, the fake PayPal, no Stripe. */
export function backendEnvironment(): Record<string, string> {
  return {
    NODE_ENV: "development",
    MEDUSA_DISABLE_TELEMETRY: "true",
    PORT: String(BACKEND_PORT),
    DATABASE_URL: `${DATABASE_SERVER_URL}/${E2E_DATABASE}`,
    STORE_CORS: APP_URL,
    ADMIN_CORS: BACKEND_URL,
    AUTH_CORS: `${BACKEND_URL},${APP_URL}`,
    JWT_SECRET: "e2e-jwt-secret",
    COOKIE_SECRET: "e2e-cookie-secret",
    MEDUSA_BACKEND_URL: BACKEND_URL,
    PAYPAL_CLIENT_ID: "e2e-client",
    PAYPAL_CLIENT_SECRET: "e2e-secret",
    PAYPAL_API_BASE: PAYPAL_URL,
    STRIPE_API_KEY: "",
    E2E_ADMIN_EMAIL: ADMIN_EMAIL,
    E2E_ADMIN_PASSWORD: ADMIN_PASSWORD,
    E2E_DATABASE,
    E2E_DATABASE_SERVER_URL: DATABASE_SERVER_URL,
    E2E_KEY_FILE: KEY_FILE,
  };
}

/** The storefront under test – nothing is inherited from the development .env.local. */
export function storefrontEnvironment(): Record<string, string> {
  return {
    NODE_ENV: "production",
    NEXT_DIST_DIR: ".next-e2e",
    NEXT_TELEMETRY_DISABLED: "1",
    NEXT_PUBLIC_SITE_URL: APP_URL,
    MEDUSA_BACKEND_URL: BACKEND_URL,
    ALLOW_LOCAL_IMAGES: "true",
    // The tests change the stock between page views; they must see it at once.
    CATALOG_CACHE_SECONDS: "0",
    STRIPE_PUBLISHABLE_KEY: "",
    BANK_ACCOUNT_NAME: "Balassa Edina",
    BANK_IBAN: "CH93 0076 2011 6238 5295 7",
    BANK_NAME: "Test Bank",
    E2E_KEY_FILE: KEY_FILE,
    APP_PORT: String(APP_PORT),
  };
}
