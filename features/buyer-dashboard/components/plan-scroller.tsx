"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";

interface PlanScrollerProps {
  /** Accessible name of the plan group, e.g. "International B2B packages". */
  label: string;
  /** Index of the chosen card among `children`; kept in view. */
  selectedIndex: number;
  children: ReactNode;
}

/** Card offset that lines a card up with the row's left padding. */
function cardScrollLeft(row: HTMLElement, card: HTMLElement) {
  return card.offsetLeft - parseFloat(getComputedStyle(row).paddingLeft || "0");
}

/**
 * The plan cards of one marketplace.
 *
 * Phones: one swipeable row that snaps card by card, with the next card
 * peeking in and position dots below, so a marketplace with many plans takes
 * the height of a single card. `sm` and up: the usual stacked list.
 */
export function PlanScroller({ label, selectedIndex, children }: PlanScrollerProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const firstScroll = useRef(true);
  const count = Children.count(children);
  const [activeIndex, setActiveIndex] = useState(Math.max(0, selectedIndex));

  // Keep the chosen plan in view: instantly when the step opens, smoothly after a tap.
  useEffect(() => {
    const row = rowRef.current;
    const card = row?.children[selectedIndex] as HTMLElement | undefined;
    const behavior = firstScroll.current ? "auto" : "smooth";
    firstScroll.current = false;
    if (!row || !card || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: cardScrollLeft(row, card), behavior });
  }, [selectedIndex]);

  const handleScroll = () => {
    const row = rowRef.current;
    if (!row || row.children.length < 2) return;
    const step = (row.children[1] as HTMLElement).offsetLeft - (row.children[0] as HTMLElement).offsetLeft;
    if (step <= 0) return;
    const atEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2;
    setActiveIndex(atEnd ? count - 1 : Math.min(count - 1, Math.round(row.scrollLeft / step)));
  };

  const showCard = (index: number) => {
    const row = rowRef.current;
    const card = row?.children[index] as HTMLElement | undefined;
    if (row && card) row.scrollTo({ left: cardScrollLeft(row, card), behavior: "smooth" });
  };

  return (
    <div>
      <div
        ref={rowRef}
        role="radiogroup"
        aria-label={label}
        onScroll={handleScroll}
        className="no-scrollbar relative -mx-3 flex snap-x snap-mandatory scroll-px-3 gap-2.5 overflow-x-auto overscroll-x-contain px-3 py-0.5 sm:mx-0 sm:block sm:space-y-2 sm:overflow-visible sm:px-0 sm:py-0"
      >
        {children}
      </div>

      {count > 1 && (
        <div className="mt-2 flex items-center justify-center gap-0.5 sm:hidden">
          {Array.from({ length: count }, (_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => showCard(index)}
              aria-label={`Show plan ${index + 1} of ${count}`}
              aria-current={index === activeIndex ? "true" : undefined}
              className="flex h-6 items-center justify-center px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005a36] rounded-full"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-200 ${
                  index === activeIndex ? "w-4 bg-[#005a36] dark:bg-emerald-400" : "w-1.5 bg-slate-300 dark:bg-slate-600"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
