"use client";

import { useLocale, useTranslations } from "next-intl";
import { sendMessage, type ContactState } from "@/app/[locale]/contact/actions";
import { useFormSubmit } from "@/components/useFormSubmit";

const SUBJECT_KEYS = ["question", "commission", "other"] as const;

export function ContactForm() {
  const t = useTranslations("contact");
  const locale = useLocale();
  const { state, pending, onSubmit } = useFormSubmit<ContactState>(sendMessage, { ok: false });

  if (state.ok) {
    return (
      <p role="status" className="h-fit rounded-sm bg-sand p-6 text-lg">
        {t("success")}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <input type="hidden" name="locale" value={locale} />
      {/* Spam trap: a field hidden from humans */}
      <div className="hidden" aria-hidden>
        <label>
          {t("honeypot")} <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div>
        <label htmlFor="c-name" className="label">
          {t("name")} *
        </label>
        <input id="c-name" name="name" required className="input" autoComplete="name" />
      </div>
      <div>
        <label htmlFor="c-email" className="label">
          {t("email")} *
        </label>
        <input id="c-email" name="email" type="email" required className="input" autoComplete="email" />
      </div>
      <div>
        <label htmlFor="c-subject" className="label">
          {t("subject")}
        </label>
        <select id="c-subject" name="subject" className="input">
          {SUBJECT_KEYS.map((key) => (
            <option key={key}>{t(`subjects.${key}`)}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="c-body" className="label">
          {t("message")} *
        </label>
        <textarea id="c-body" name="body" required rows={7} className="input" />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {t(state.error === "rate" ? "errorRate" : state.error === "failed" ? "errorFailed" : "errorInvalid")}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn justify-self-start">
        {pending ? t("sending") : t("send")}
      </button>
    </form>
  );
}
