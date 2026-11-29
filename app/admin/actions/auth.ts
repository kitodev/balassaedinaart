"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkCredentials, createSession, destroySession } from "@/lib/auth";
import type { FormState } from "@/lib/form-state";
import { loginLimiter } from "@/lib/limiters";
import { clientKey } from "@/lib/rate-limit";

const FAILED_LOGIN_DELAY_MS = 600;

export async function login(_previous: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") ?? "");
  const limiterKey = `${clientKey(await headers())}|${email}`;

  const attempt = loginLimiter.hit(limiterKey);
  if (!attempt.allowed) {
    return { error: `Too many attempts. Please try again in ${Math.ceil(attempt.retryAfterMs / 60_000)} minute(s).` };
  }

  if (!checkCredentials(email, password)) {
    await new Promise((resolve) => setTimeout(resolve, FAILED_LOGIN_DELAY_MS));
    return { error: "Wrong e-mail address or password." };
  }

  loginLimiter.reset(limiterKey);
  await createSession(email);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
