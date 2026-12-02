"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { ProductImage } from "./product-image";

/**
 * Product gallery.
 *  - Main image with previous / next, an "n / total" counter, swipe on touch
 *    and ←/→ keys when focused.
 *  - Horizontally scrolling thumbnails (buttons with pressed state).
 *  - Full-screen viewer (Esc closes, ←/→ navigate, focus returns afterwards).
 * Only the listing's real images are shown; a single image gets no gallery
 * chrome. With no image at all, a labelled "Sample image" is shown (or a
 * neutral placeholder if that fails too).
 */
export function ProductGallery({ images, title, sample = null }: { images: string[]; title: string; sample?: string | null }) {
  const [active, setActive] = useState(0);
  const [viewer, setViewer] = useState(false);
  const touchStart = useRef<number | null>(null);
  const thumbs = useRef<HTMLUListElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const count = images.length;
  const many = count > 1;

  const go = useCallback((delta: number) => {
    if (!many) return;
    setActive((index) => (index + delta + count) % count);
  }, [count, many]);

  // Keep the active thumbnail in view.
  useEffect(() => {
    const element = thumbs.current?.children[active] as HTMLElement | undefined;
    element?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [active]);

  // Full-screen viewer keyboard handling + scroll lock.
  useEffect(() => {
    if (!viewer) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setViewer(false);
      else if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    const button = opener.current;
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
      button?.focus();
    };
  }, [viewer, go]);

  const current = images[active] ?? null;
  const alt = many ? `${title}, image ${active + 1} of ${count}` : title;
  const arrow =
    "absolute top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md backdrop-blur transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]";

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs dark:border-border dark:bg-card sm:p-4">
      <div
        className="group/main relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-50 dark:bg-muted"
        tabIndex={many ? 0 : -1}
        role={many ? "region" : undefined}
        aria-roledescription={many ? "image gallery" : undefined}
        aria-label={many ? `${title} images` : undefined}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") go(1);
          else if (event.key === "ArrowLeft") go(-1);
        }}
        onTouchStart={(event) => {
          touchStart.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          if (touchStart.current == null) return;
          const delta = (event.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
          if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1);
          touchStart.current = null;
        }}
      >
        <ProductImage
          key={current ?? "none"}
          src={current}
          sample={sample}
          sampleBadgeClassName="bottom-3 left-3 !text-[11px] !px-2"
          alt={alt}
          sizes="(min-width: 1024px) 720px, 100vw"
          priority
          fit="contain"
          placeholderLabel="No product images provided"
        />

        {current ? (
          <button
            ref={opener}
            type="button"
            onClick={() => setViewer(true)}
            aria-label="View image full screen"
            className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md backdrop-blur transition hover:bg-white"
          >
            <Expand className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}

        {many ? (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous image" className={`${arrow} left-3`}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next image" className={`${arrow} right-3`}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-bold text-white" aria-live="polite">
              {active + 1} / {count}
            </span>
          </>
        ) : null}
      </div>

      {many ? (
        <ul ref={thumbs} className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]" aria-label="Product images">
          {images.map((src, index) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-pressed={index === active}
                aria-label={`Show image ${index + 1} of ${count}`}
                className={`relative block h-16 w-16 overflow-hidden rounded-lg border-2 bg-slate-50 transition sm:h-[72px] sm:w-[72px] ${
                  index === active ? "border-[#15803d]" : "border-transparent opacity-80 ring-1 ring-slate-200 hover:opacity-100"
                }`}
              >
                <ProductImage src={src} alt="" sizes="72px" placeholderLabel="" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {viewer && current ? (
        <div role="dialog" aria-modal="true" aria-label={`${title}, full screen`} className="fixed inset-0 z-[80] flex flex-col bg-black/95">
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <p className="min-w-0 truncate text-sm font-semibold">{title}</p>
            <div className="flex items-center gap-3">
              {many ? <span className="text-xs text-white/70">{active + 1} / {count}</span> : null}
              <button type="button" autoFocus onClick={() => setViewer(false)} aria-label="Close full screen" className="rounded-full p-2 hover:bg-white/10">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div
            className="relative flex-1"
            onTouchStart={(event) => {
              touchStart.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              if (touchStart.current == null) return;
              const delta = (event.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
              if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1);
              touchStart.current = null;
            }}
          >
            <ProductImage key={`viewer-${current}`} src={current} alt={alt} sizes="100vw" fit="contain" placeholderLabel="Image unavailable" className="!p-2 sm:!p-8" />
            {many ? (
              <>
                <button type="button" onClick={() => go(-1)} aria-label="Previous image" className={`${arrow} left-3 sm:left-6`}>
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label="Next image" className={`${arrow} right-3 sm:right-6`}>
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
