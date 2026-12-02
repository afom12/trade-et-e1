"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, HelpCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { SHOW_DASHBOARD_GUIDE_EVENT } from "@/lib/dashboard-guide";

export interface TourStep {
  /** Element to spotlight, e.g. `[data-tour="post-product"]`. */
  selector: string;
  title: string;
  body: string;
  /** Preferred tooltip side; auto-flips when it won't fit. */
  placement?: "top" | "bottom" | "right" | "left";
}

interface DashboardTourProps {
  /** Unique per dashboard. Bump the version suffix when steps change materially. */
  tourKey: string;
  heading: string;
  steps: TourStep[];
}

type Rect = { top: number; left: number; width: number; height: number };

const TOOLTIP_WIDTH = 320;
const GAP = 14;
const PADDING = 8;

function findVisibleElement(selector: string): Element | null {
  if (typeof document === "undefined") return null;
  const elements = document.querySelectorAll(selector);
  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return el;
    }
  }
  return elements[0] ?? null;
}

function readRect(el: Element): Rect | null {
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return {
    top: r.top - PADDING,
    left: r.left - PADDING,
    width: r.width + PADDING * 2,
    height: r.height + PADDING * 2,
  };
}

/**
 * Guided walkthrough that spotlights real elements on the page.
 *
 * Steps target elements by `data-tour` selector. Any step whose element isn't
 * present is skipped automatically — the sidebar collapses on some viewports,
 * and a tour that points at nothing is worse than no tour at all.
 */
export function DashboardTour({ tourKey, heading, steps }: DashboardTourProps) {
  const storageKey = `te.tour.${tourKey}`;

  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [tooltipHeight, setTooltipHeight] = useState(180);

  /* ── Which steps actually exist on this page ── */
  const resolveSteps = useCallback(
    () =>
      steps.filter((s) => {
        const el = findVisibleElement(s.selector);
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      }),
    [steps]
  );
  const [liveSteps, setLiveSteps] = useState<TourStep[]>([]);

  /* ── First-run check ── */
  useEffect(() => {
    let done = false;
    try {
      done = window.localStorage.getItem(storageKey) === "done";
    } catch {
      // Storage unavailable (private mode) — treat as not seen, but never crash.
    }
    // Defer so the dashboard has painted and targets exist before we measure.
    const t = window.setTimeout(() => {
      const available = resolveSteps();
      setLiveSteps(available);
      if (!done && available.length > 0) setOpen(true);
      setReady(true);
    }, 450);
    return () => window.clearTimeout(t);
  }, [storageKey, resolveSteps]);

  const finish = useCallback(() => {
    try {
      window.localStorage.setItem(storageKey, "done");
    } catch {
      // Non-fatal — they'd simply see the guide again next visit.
    }
    setOpen(false);
    setIndex(0);
    setRect(null);
  }, [storageKey]);

  const replay = useCallback(() => {
    const available = resolveSteps();
    setLiveSteps(available);
    if (available.length === 0) return;
    setIndex(0);
    setOpen(true);
  }, [resolveSteps]);

  useEffect(() => {
    window.addEventListener(SHOW_DASHBOARD_GUIDE_EVENT, replay);
    return () => window.removeEventListener(SHOW_DASHBOARD_GUIDE_EVENT, replay);
  }, [replay]);

  /* ── Measure + scroll the active target into view ── */
  const measure = useCallback(() => {
    const step = liveSteps[index];
    if (!step) return;
    const el = findVisibleElement(step.selector);
    if (!el) {
      setRect(null);
      return;
    }
    setRect(readRect(el));
  }, [liveSteps, index]);

  useEffect(() => {
    if (!open) return;
    const step = liveSteps[index];
    if (!step) return;

    const el = findVisibleElement(step.selector);
    if (!el) return;

    el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    // Re-measure after the smooth scroll settles.
    const t = window.setTimeout(measure, 350);
    return () => window.clearTimeout(t);
  }, [open, index, liveSteps, measure]);

  useEffect(() => {
    if (!open) return;

    // Measure on the next frame rather than synchronously, so the read happens
    // after the browser has laid the page out.
    let raf = requestAnimationFrame(measure);

    // Coalesce scroll/resize into one measurement per frame — touch scrolling
    // fires these far too often to handle each one.
    let pending = false;
    const onViewportChange = () => {
      if (pending) return;
      pending = true;
      raf = requestAnimationFrame(() => {
        pending = false;
        measure();
      });
    };

    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [open, measure]);

  useLayoutEffect(() => {
    const el = tooltipRef.current;
    if (!el) return;
    const next = el.offsetHeight;
    // Only update on a real change, otherwise this re-render loops.
    setTooltipHeight((prev) => (prev === next ? prev : next));
  }, [index, open, rect]);

  /* ── Keyboard ── */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, liveSteps.length - 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, finish, liveSteps.length]);

  if (!ready) return null;

  // Desktop only: on phones and tablets (below lg, where the bottom navigation
  // shows) it covered page content, so the guide lives in the account menu.
  const helpButton = (
    <button
      type="button"
      onClick={replay}
      className="fixed bottom-5 left-5 z-30 hidden h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-lg transition hover:text-emerald-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-400 lg:flex"
      aria-label="Show dashboard guide"
      title="Show dashboard guide"
    >
      <HelpCircle className="h-5 w-5" />
    </button>
  );

  if (!open || liveSteps.length === 0) return helpButton;

  const step = liveSteps[index];
  const isLast = index === liveSteps.length - 1;

  /* ── Tooltip placement ── */
  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;

  // Below `sm` there's no room to sit beside or neatly under an element, so the
  // card docks to an edge like a sheet — the standard mobile pattern. It picks
  // the edge furthest from the highlighted element so it never covers it.
  const isCompact = vw < 640;
  const width = isCompact ? vw - 24 : Math.min(TOOLTIP_WIDTH, vw - 32);

  let top = vh / 2 - tooltipHeight / 2;
  let left = vw / 2 - width / 2;

  if (isCompact) {
    left = 12;
    const targetCentre = rect ? rect.top + rect.height / 2 : vh / 2;
    // Target in the upper half → dock bottom, and vice versa.
    top = targetCentre < vh / 2 ? vh - tooltipHeight - 16 : 16;
  } else if (rect) {
    const wantRight = step.placement === "right";
    const roomRight = rect.left + rect.width + GAP + width < vw;
    const roomBelow = rect.top + rect.height + GAP + tooltipHeight < vh;

    if (wantRight && roomRight) {
      left = rect.left + rect.width + GAP;
      top = rect.top + rect.height / 2 - tooltipHeight / 2;
    } else if (roomBelow) {
      top = rect.top + rect.height + GAP;
      left = rect.left;
    } else {
      top = rect.top - tooltipHeight - GAP;
      left = rect.left;
    }

    // Keep fully within the viewport.
    left = Math.min(Math.max(left, 16), vw - width - 16);
    top = Math.min(Math.max(top, 16), vh - tooltipHeight - 16);
  }

  return (
    <>
      {helpButton}

      {/*
        Blocks interaction with the page during the tour. Deliberately does NOT
        dismiss on tap: on a phone the backdrop is most of the screen and a
        stray touch while scrolling would silently end the tour. Exiting is
        explicit — the X, Skip, or Got it.
      */}
      <div className="fixed inset-0 z-[60]" role="presentation" />

      {/* Spotlight — the ring's huge shadow spread dims everything else. */}
      {rect && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-[61] rounded-xl ring-2 ring-emerald-400 transition-all duration-300"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: "0 0 0 9999px rgba(2, 6, 23, 0.72)",
          }}
        />
      )}
      {/* No target resolved: dim the whole screen so the card stays readable. */}
      {!rect && <div aria-hidden className="fixed inset-0 z-[61] bg-slate-950/72" />}

      {/* Tooltip */}
      <div
        ref={tooltipRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-step-title"
        className="fixed z-[62] rounded-2xl border border-slate-200 bg-white shadow-2xl transition-all duration-300 dark:border-white/10 dark:bg-[#0b1120]"
        style={{ top, left, width }}
      >
        <div className="flex items-start justify-between gap-2 px-4 pt-4">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
              {heading}
            </p>
            <h3
              id="tour-step-title"
              className="mt-1 text-sm font-extrabold text-[#0f172a] dark:text-white"
            >
              {step.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={finish}
            className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10"
            aria-label="Skip guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="px-4 pt-1.5 text-xs leading-relaxed text-[#64748b] dark:text-slate-400">
          {step.body}
        </p>

        {/* Dots sit in a 32px-tall row so they're tappable, not 6px slivers. */}
        <div className="mt-3 flex items-center gap-1 px-3">
          {liveSteps.map((s, i) => (
            <button
              key={s.selector}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Step ${i + 1}: ${s.title}`}
              aria-current={i === index}
              className="flex h-8 items-center px-1"
            >
              <span
                className={cn(
                  "block h-1.5 rounded-full transition-all",
                  i === index
                    ? "w-5 bg-emerald-600 dark:bg-emerald-500"
                    : "w-1.5 bg-slate-200 dark:bg-white/15"
                )}
              />
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-2.5 dark:border-white/10">
          <button
            type="button"
            onClick={finish}
            className="rounded-lg px-2.5 py-2 text-[11px] font-semibold text-slate-400 transition hover:bg-slate-50 hover:text-slate-600 dark:hover:bg-white/5"
          >
            Skip
          </button>
          <div className="flex items-center gap-1.5">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex((i) => i - 1)}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? finish() : setIndex((i) => i + 1))}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-[11px] font-bold text-white transition hover:bg-emerald-700"
            >
              {isLast ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Got it
                </>
              ) : (
                <>
                  Next <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
