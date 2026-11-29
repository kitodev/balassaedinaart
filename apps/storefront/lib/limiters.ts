import { createRateLimiter } from "./rate-limit";

const MINUTE = 60_000;

/** Placing an order, per client */
export const checkoutLimiter = createRateLimiter({ limit: 10, windowMs: 10 * MINUTE });
/** Contact form, per client */
export const contactLimiter = createRateLimiter({ limit: 5, windowMs: 10 * MINUTE });
/** Customer login and registration, per client */
export const loginLimiter = createRateLimiter({ limit: 10, windowMs: 10 * MINUTE });
