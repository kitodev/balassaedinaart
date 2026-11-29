"use client";

import { useTranslations } from "next-intl";

/** Shown when a page cannot be rendered, e.g. because the Medusa backend is not reachable. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("error");
  return (
    <div className="container-page py-24 text-center">
      <h1 className="text-4xl sm:text-5xl">{t("title")}</h1>
      <p className="mx-auto mt-4 max-w-md text-muted">{t("text")}</p>
      <button type="button" onClick={reset} className="btn mt-8">
        {t("retry")}
      </button>
    </div>
  );
}
