import { defineConfig, loadEnv } from "@medusajs/framework/utils"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

/**
 * The database. On Neon, the direct (unpooled) connection is used: Medusa is a long-running server with its own
 * connection pool and runs migrations, which need a session-level connection rather than the transaction pooler.
 */
const databaseUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
const isLocalDatabase = /@(localhost|127\.0\.0\.1)(:|\/)/.test(databaseUrl ?? "")

type ProviderConfig = { resolve: string; id: string; options: Record<string, unknown> }

/** Payment providers are only registered when their keys are configured. Bank transfer uses Medusa's built-in manual provider. */
function paymentProviders(): ProviderConfig[] {
  const providers: ProviderConfig[] = []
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
    })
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
    })
  }
  return providers
}

module.exports = defineConfig({
  projectConfig: {
    databaseUrl,
    // Hosted databases (Neon) require TLS; their certificates are publicly trusted, so they are verified.
    databaseDriverOptions: isLocalDatabase ? {} : { connection: { ssl: { rejectUnauthorized: true } } },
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
    backendUrl: process.env.MEDUSA_BACKEND_URL || "http://localhost:9000",
  },
  modules: [
    { resolve: "./src/modules/contact" },
    {
      resolve: "@medusajs/medusa/payment",
      options: { providers: paymentProviders() },
    },
  ],
})
