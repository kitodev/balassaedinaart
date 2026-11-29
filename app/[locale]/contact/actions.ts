"use server";

import { headers } from "next/headers";
import { query } from "@/lib/db";
import { contactLimiter } from "@/lib/limiters";
import { clientKey } from "@/lib/rate-limit";
import { contactSchema } from "@/lib/validation/contact";

/** `error` is a code; the form translates it into the visitor's language. */
export type ContactState = { ok: boolean; error?: "invalid" | "rate" };

export async function sendMessage(_previous: ContactState, form: FormData): Promise<ContactState> {
  if (form.get("website")) return { ok: true }; // only bots fill the hidden field: pretend it was sent

  if (!contactLimiter.hit(clientKey(await headers())).allowed) return { ok: false, error: "rate" };

  const parsed = contactSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "invalid" };

  const { name, email, subject, body } = parsed.data;
  await query("INSERT INTO messages (name, email, subject, body) VALUES (?,?,?,?)", [name, email, subject, body]);
  return { ok: true };
}
