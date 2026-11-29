import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <div className="grid min-h-[60vh] place-items-center px-6 text-center">
      <div>
        <p className="eyebrow">404</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">{t("title")}</h1>
        <Link href="/gallery" className="btn mt-8">
          {t("back")}
        </Link>
      </div>
    </div>
  );
}
