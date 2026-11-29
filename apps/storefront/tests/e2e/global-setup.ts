import type { Server } from "node:http";
import { startMockPayPal } from "../support/mock-paypal";
import { PAYPAL_PORT } from "./env";

/** The fake PayPal runs for the whole test run (the backend only calls it during a PayPal checkout). */
export default async function globalSetup() {
  const paypal: Server = await startMockPayPal(PAYPAL_PORT);
  return async () => {
    await new Promise<void>((resolve) => paypal.close(() => resolve()));
  };
}
