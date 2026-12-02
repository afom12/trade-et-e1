"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Horizontal product carousel: native scroll-snap (touch swipe, trackpad,
 * Shift+wheel, keyboard via focusable items) plus previous / next buttons
 * that scroll by roughly one view. Overflow stays inside the track, so the
 * page itself never scrolls sideways.
 */
export function Carousel({
  title,
  titleId,
  subtitle,
  icon,
  action,
  children,
}: {
  title: string;
  titleId?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const update = useCallback(() => {
    const element = track.current;
    if (!element) return;
    setEdges({
      start: element.scrollLeft <= 4,
      end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [update]);

  const scrollBy = (direction: 1 | -1) => {
    const element = track.current;
    if (!element) return;
    element.scrollBy({ left: direction * Math.max(element.clientWidth * 0.85, 200), behavior: "smooth" });
  };

  const button =
    "flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:border-emerald-300 hover:text-[#15803d] disabled:cursor-not-allowed disabled:opacity-30 dark:border-border dark:bg-card";

  return (
    <div className="min-w-0">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={titleId} className="flex items-center gap-2 text-base font-black tracking-tight text-slate-900 dark:text-foreground sm:text-lg">
            {icon}
            {title}
          </h2>
          {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {action}
          <div className="hidden items-center gap-1.5 sm:flex">
            <button type="button" className={button} onClick={() => scrollBy(-1)} disabled={edges.start} aria-label={`Scroll ${title} back`}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className={button} onClick={() => scrollBy(1)} disabled={edges.end} aria-label={`Scroll ${title} forward`}>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      <div
        ref={track}
        className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:thin]"
      >
        {children}
      </div>
    </div>
  );
}
