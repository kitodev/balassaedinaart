import Medusa from "@medusajs/js-sdk"

/** The admin's own client: same origin, logged-in session. */
export const sdk = new Medusa({
  baseUrl: import.meta.env.VITE_BACKEND_URL || "/",
  auth: { type: "session" },
})
