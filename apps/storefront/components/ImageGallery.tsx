"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

type Img = { src: string; alt: string; width: number; height: number };

const ZOOM = 2.2;

/**
 * Main image with a "1 / n" counter and thumbnails, like the reference shop.
 * Hovering the image magnifies it under the pointer; clicking it opens a full-screen view with arrows.
 */
export function ImageGallery({ images, title }: { images: Img[]; title: string }) {
  const t = useTranslations("painting");
  const common = useTranslations("common");
  const [active, setActive] = useState(0);
  const [origin, setOrigin] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  const count = images.length;
  const go = (step: number) => setActive((index) => (index + step + count) % count);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (lightbox && !element.open) element.showModal();
    if (!lightbox && element.open) element.close();
  }, [lightbox]);

  if (count === 0) {
    return <div className="grid aspect-[4/5] place-items-center bg-sand text-muted">{common("noImage")}</div>;
  }
  const current = images[active];

  function magnify(event: React.MouseEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    setOrigin(`${x}% ${y}%`);
  }

  return (
    <div aria-label={t("galleryLabel")} role="group">
      <figure className="relative bg-sand">
        <button
          type="button"
          onClick={() => setLightbox(true)}
          onMouseMove={magnify}
          onMouseLeave={() => setOrigin(null)}
          aria-label={t("enlarge")}
          className="block w-full cursor-zoom-in overflow-hidden"
        >
          <Image
            src={current.src}
            alt={current.alt}
            width={current.width}
            height={current.height}
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="mx-auto max-h-[80vh] w-auto object-contain transition-transform duration-200 ease-out"
            style={origin ? { transform: `scale(${ZOOM})`, transformOrigin: origin } : undefined}
            priority
          />
        </button>
        <span
          aria-hidden
          className="pointer-events-none absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-paper/90"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="11" cy="11" r="6" />
            <path d="M20 20l-4.5-4.5M11 8v6M8 11h6" />
          </svg>
        </span>
        {count > 1 && (
          <figcaption
            className="absolute right-3 bottom-3 rounded-sm bg-paper/90 px-2 py-0.5 text-sm"
            aria-live="polite"
          >
            {t("counter", { current: active + 1, total: count })}
          </figcaption>
        )}
      </figure>

      {count > 1 && (
        <ul className="mt-4 flex gap-3 overflow-x-auto" aria-label={t("moreImages", { title })}>
          {images.map((img, index) => (
            <li key={img.src}>
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-label={t("showImage", { number: index + 1 })}
                aria-pressed={index === active}
                className="relative block h-20 w-20 overflow-hidden border-2 border-transparent aria-pressed:border-ink"
              >
                <Image src={img.src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialog}
        aria-label={t("lightbox", { title })}
        onClose={() => setLightbox(false)}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") go(1);
          if (event.key === "ArrowLeft") go(-1);
        }}
        onClick={(event) => {
          // A click on the dark backdrop (the dialog itself, not its content) closes it.
          if (event.target === event.currentTarget) setLightbox(false);
        }}
        className="m-0 h-dvh max-h-none w-dvw max-w-none bg-ink/95 p-0 text-paper backdrop:bg-ink/80"
      >
        {lightbox && (
          <div className="relative flex h-full w-full items-center justify-center p-4 sm:p-12">
            <Image
              src={current.src}
              alt={current.alt}
              width={current.width * 2}
              height={current.height * 2}
              sizes="100vw"
              quality={90}
              className="h-full w-auto max-w-full object-contain"
            />
            <button
              type="button"
              onClick={() => setLightbox(false)}
              aria-label={t("closeLightbox")}
              autoFocus
              className="absolute top-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-paper/10 text-2xl hover:bg-paper/20"
            >
              ×
            </button>
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label={t("previousImage")}
                  className="absolute left-4 grid h-11 w-11 place-items-center rounded-full bg-paper/10 text-2xl hover:bg-paper/20"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label={t("nextImage")}
                  className="absolute right-4 grid h-11 w-11 place-items-center rounded-full bg-paper/10 text-2xl hover:bg-paper/20"
                >
                  ›
                </button>
                <p className="absolute bottom-4 text-sm" aria-live="polite">
                  {t("counter", { current: active + 1, total: count })}
                </p>
              </>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
