import { defineConfig, loadEnv } from "@medusajs/framework/utils";

loadEnv(process.env.NODE_ENV || "development", process.cwd());

/**
 * The database. On Neon, the direct (unpooled) connection is used: Medusa is a long-running server with its own
 * connection pool and runs migrations, which need a session-level connection rather than the transaction pooler.
 */
const databaseUrl =
  process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const isLocalDatabase = /@(localhost|127\.0\.0\.1)(:|\/)/.test(
  databaseUrl ?? "",
);

type ProviderConfig = {
  resolve: string;
  id: string;
  options: Record<string, unknown>;
};

/** Payment providers are only registered when their keys are configured. Bank transfer uses Medusa's built-in manual provider. */
function paymentProviders(): ProviderConfig[] {
  const providers: ProviderConfig[] = [];
  if (process.env.STRIPE_API_KEY) {
    providers.push({
      resolve: "@medusajs/medusa/payment-stripe",
      id: "stripe",
      options: {
        apiKey: process.env.STRIPE_API_KEY,
        webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
        // Card, Apple Pay, Google Pay, TWINT ... as enabled in the Stripe dashboard.
        automaticPaymentMethods: true,
      },
    });
  }
  if (process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET) {
    providers.push({
      resolve: "./src/modules/paypal",
      id: "paypal",
      options: {
        clientId: process.env.PAYPAL_CLIENT_ID,
        clientSecret: process.env.PAYPAL_CLIENT_SECRET,
        mode: process.env.PAYPAL_MODE === "live" ? "live" : "sandbox",
        apiBase: process.env.PAYPAL_API_BASE || undefined,
        brandName: "Balassa Edina Arts",
      },
    });
  }
  return providers;
}

/**
 * Where uploaded pictures are stored. With BLOB_READ_WRITE_TOKEN set: a Vercel Blob store. With S3_BUCKET set: an S3-compatible bucket (Cloudflare R2, AWS S3 …), needed
 * in the cloud, where the server's disk is wiped on every deploy. Without it: the local ./static folder (development).
 */
function fileModule() {
  // On Vercel: the connected Blob store (Vercel injects its token as BLOB_READ_WRITE_TOKEN).
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return [
      {
        resolve: "@medusajs/medusa/file",
        options: {
          providers: [
            {
              resolve: "./src/modules/file-vercel-blob",
              id: "vercel-blob",
              options: {
                token: process.env.BLOB_READ_WRITE_TOKEN,
                prefix: "products/",
              },
            },
          ],
        },
      },
    ];
  }
  if (!process.env.S3_BUCKET) return [];
  return [
    {
      resolve: "@medusajs/medusa/file",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/file-s3",
            id: "s3",
            options: {
              // Public base URL of the bucket, e.g. https://pub-xxxx.r2.dev or https://media.balassaedinaarts.ch
              file_url: process.env.S3_FILE_URL,
              access_key_id: process.env.S3_ACCESS_KEY_ID,
              secret_access_key: process.env.S3_SECRET_ACCESS_KEY,
              region: process.env.S3_REGION || "auto",
              bucket: process.env.S3_BUCKET,
              endpoint: process.env.S3_ENDPOINT,
              prefix: process.env.S3_PREFIX || "products/",
            },
          },
        ],
      },
    },
  ];
}

module.exports = defineConfig({
  projectConfig: {
    databaseUrl,
    // Hosted databases (Neon) require TLS; their certificates are publicly trusted, so they are verified.
    databaseDriverOptions: isLocalDatabase
      ? {}
      : { connection: { ssl: { rejectUnauthorized: true } } },
    redisUrl: process.env.REDIS_URL || undefined,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    },
  },
  admin: {
    // The admin calls the API on its own origin ("/"): locally http://localhost:9000, on Vercel the shop's domain,
    // where /admin, /auth and /app are routed to this service (see vercel.json).
    backendUrl: process.env.MEDUSA_BACKEND_URL || "/",
  },
  modules: [
    ...fileModule(),
    { resolve: "./src/modules/contact" },
    {
      resolve: "@medusajs/medusa/payment",
      options: { providers: paymentProviders() },
    },
  ],
});
