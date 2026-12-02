"use client";

import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";

/**
 * Mobile filter sheet. Filters inside are links / GET forms, so each change
 * updates the results immediately; the sheet stays open (same component
 * across client navigations) and its footer shows the live product count.
 * Esc or the close button dismisses it; page scrolling is locked while open.
 */
export function FilterSheet({
  activeCount,
  resultCount,
  resetHref,
  children,
}: {
  activeCount: number;
  resultCount: number | null;
  resetHref: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-[#15803d]" aria-hidden="true" />
        <span>Filters</span>
        {activeCount ? <span className="rounded-full bg-[#15803d] px-1.5 text-[10px] font-black text-white">{activeCount}</span> : null}
      </button>

      {open ? (
        <div className="fixed inset-0 z-[70] flex flex-col justify-end lg:hidden">
          <button type="button" aria-label="Close filters" className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Filter products"
            tabIndex={-1}
            className="relative flex max-h-[88vh] flex-col rounded-t-2xl bg-white shadow-2xl outline-none dark:bg-card"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-border">
              <span className="flex items-center gap-1.5 text-sm font-black text-slate-900 dark:text-foreground">
                <SlidersHorizontal className="h-4 w-4 text-[#15803d]" aria-hidden="true" /> Filters
              </span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
            <div className="flex items-center gap-2 border-t border-slate-100 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-border">
              <a href={resetHref} className="flex h-11 items-center rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 dark:border-border dark:text-foreground">
                Reset
              </a>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-11 flex-1 items-center justify-center rounded-xl bg-[#15803d] text-sm font-black text-white shadow-sm hover:bg-[#166534]"
              >
                {resultCount == null ? "Show products" : `Show ${resultCount.toLocaleString("en")} product${resultCount === 1 ? "" : "s"}`}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
