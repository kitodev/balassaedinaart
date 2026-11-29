import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatPrice, formatSize } from "@/lib/format";
import type { Painting } from "@/lib/paintings/map";

type Props = { painting: Painting; priority?: boolean; headingLevel?: 2 | 3 };

export function PaintingCard({ painting, priority = false, headingLevel = 3 }: Props) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const t = useTranslations("common");
  const locale = useLocale() as Locale;
  const [first, second] = painting.images;
  const sold = !painting.available;

  return (
    <article className="group">
      <Link href={`/gallery/${painting.handle}`} className="block">
        <figure>
          <div className="relative aspect-[4/5] overflow-hidden bg-sand">
            {first ? (
              <>
                <Image
                  src={first.url}
                  alt={first.alt || painting.title}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition duration-700 group-hover:scale-[1.03]"
                  priority={priority}
                />
                {second && (
                  <Image
                    src={second.url}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover opacity-0 transition duration-700 group-hover:opacity-100"
                  />
                )}
              </>
            ) : (
              <div className="grid h-full place-items-center text-muted">{t("noImage")}</div>
            )}
            {sold && <span className="absolute top-3 left-3 rounded-sm bg-paper px-3 py-1 text-sm">{t("sold")}</span>}
          </div>
          <figcaption className="mt-4 text-center">
            <Heading className="text-xl tracking-[0.12em] uppercase">{painting.title}</Heading>
            {painting.widthCm && painting.heightCm && (
              <p className="mt-1 text-sm text-muted">{formatSize(painting.widthCm, painting.heightCm, null, locale)}</p>
            )}
            {/* The price under every picture */}
            <p className="mt-1 text-base">
              {sold ? <span className="text-muted">{t("sold")}</span> : formatPrice(painting.price, locale)}
            </p>
          </figcaption>
        </figure>
      </Link>
    </article>
  );
}
