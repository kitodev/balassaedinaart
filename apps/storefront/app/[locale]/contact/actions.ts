"use server";

import { headers } from "next/headers";
import type { Locale } from "@/i18n/routing";
import { contactLimiter } from "@/lib/limiters";
import { MEDUSA_LOCALE, medusa } from "@/lib/medusa";
import { clientKey } from "@/lib/rate-limit";
import { contactSchema } from "@/lib/validation/contact";

/** `error` is a code; the form translates it into the visitor's language. */
export type ContactState = { ok: boolean; error?: "invalid" | "rate" | "failed" };

/** Sends the contact form to Medusa; the messages show up in the admin under "Messages". */
export async function sendMessage(_previous: ContactState, form: FormData): Promise<ContactState> {
  if (form.get("website")) return { ok: true }; // only bots fill the hidden field: pretend it was sent

  if (!contactLimiter.hit(clientKey(await headers())).allowed) return { ok: false, error: "rate" };

  const parsed = contactSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "invalid" };

  const locale = (form.get("locale") === "en" ? "en" : "de") as Locale;
  try {
    await medusa.client.fetch("/store/contact-messages", {
      method: "POST",
      body: { ...parsed.data, locale: MEDUSA_LOCALE[locale] },
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "failed" };
  }
}
