"use server";

import { headers } from "next/headers";
import { cartId } from "@/lib/cart";
import { forgetCustomer, rememberCustomer } from "@/lib/customer";
import { loginLimiter } from "@/lib/limiters";
import { medusa } from "@/lib/medusa";
import { clientKey } from "@/lib/rate-limit";
import { loginSchema, registerSchema } from "@/lib/validation/account";

export type AccountState = { ok: boolean; error?: "invalid" | "credentials" | "exists" | "rate" | "failed" };

type TokenResponse = { token: string };

const authHeader = (token: string) => ({ authorization: `Bearer ${token}` });

/** Logs in with Medusa's customer e-mail/password provider and returns the session token. */
async function authenticate(email: string, password: string): Promise<string> {
  const { token } = await medusa.client.fetch<TokenResponse>("/auth/customer/emailpass", {
    method: "POST",
    body: { email, password },
  });
  return token;
}

/** The cart the visitor filled before logging in now belongs to their account. */
async function attachCart(token: string) {
  const id = await cartId();
  if (!id) return;
  try {
    await medusa.store.cart.transferCart(id, {}, authHeader(token));
  } catch {
    // A completed or unknown cart is simply left alone.
  }
}

async function start(token: string) {
  await rememberCustomer(token);
  await attachCart(token);
}

export async function login(_previous: AccountState, form: FormData): Promise<AccountState> {
  if (!loginLimiter.hit(clientKey(await headers())).allowed) return { ok: false, error: "rate" };
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "invalid" };
  try {
    await start(await authenticate(parsed.data.email, parsed.data.password));
    return { ok: true };
  } catch {
    return { ok: false, error: "credentials" };
  }
}

export async function register(_previous: AccountState, form: FormData): Promise<AccountState> {
  if (!loginLimiter.hit(clientKey(await headers())).allowed) return { ok: false, error: "rate" };
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { email, password, firstName, lastName } = parsed.data;

  let registrationToken: string;
  try {
    ({ token: registrationToken } = await medusa.client.fetch<TokenResponse>("/auth/customer/emailpass/register", {
      method: "POST",
      body: { email, password },
    }));
  } catch {
    // Medusa refuses a second registration with the same e-mail address.
    return { ok: false, error: "exists" };
  }
  try {
    await medusa.store.customer.create(
      { email, first_name: firstName, last_name: lastName },
      {},
      authHeader(registrationToken),
    );
    await start(await authenticate(email, password));
    return { ok: true };
  } catch {
    return { ok: false, error: "failed" };
  }
}

export async function logout(): Promise<void> {
  await forgetCustomer();
}
