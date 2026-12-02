"use client";

import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { BarChart3, Table2 } from "lucide-react";

import type { Kpi } from "@/lib/admin-dashboard-data";
import { cn } from "@/lib/utils";
import { Panel } from "./panel";
import { SERIES_STYLE } from "./series";

type Series = { id: Kpi["id"]; values: number[] };

const PLOT_W = 600;
const PLOT_H = 220;

/** A round axis maximum and step for about four gridlines. */
function niceScale(max: number): { top: number; step: number } {
  if (max <= 4) return { top: 4, step: 1 };
  const raw = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? 10 * magnitude;
  return { top: Math.ceil(max / step) * step, step };
}

function formatDay(key: string, withWeekday = false) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(withWeekday ? { weekday: "short" } : {}),
    timeZone: "UTC",
  });
}

/**
 * New users, companies, listings and leads per day. One y-axis (all counts),
 * a crosshair that snaps to the nearest day, one tooltip listing every shown
 * series, a legend that toggles series, and a table view with the same data.
 */
export function ActivityChart({ dayKeys, series, range }: { dayKeys: string[]; series: Series[]; range: number }) {
  const [hidden, setHidden] = useState<Set<Kpi["id"]>>(new Set());
  const [view, setView] = useState<"chart" | "table">("chart");
  const [hover, setHover] = useState<number | null>(null);

  const visible = series.filter((s) => !hidden.has(s.id));
  const n = dayKeys.length;
  const { top, step } = useMemo(() => niceScale(Math.max(0, ...visible.flatMap((s) => s.values))), [visible]);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);

  const x = (i: number) => (n <= 1 ? 0 : (i / (n - 1)) * PLOT_W);
  const y = (v: number) => PLOT_H - (v / top) * PLOT_H;

  const toggle = (id: Kpi["id"]) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (series.length - next.size > 1) next.add(id); // keep at least one series
      return next;
    });

  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setHover(Math.round(ratio * (n - 1)));
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") setHover((h) => Math.min(n - 1, (h ?? n - 1) + 1));
    else if (e.key === "ArrowLeft") setHover((h) => Math.max(0, (h ?? n - 1) - 1));
    else if (e.key === "Home") setHover(0);
    else if (e.key === "End") setHover(n - 1);
    else return;
    e.preventDefault();
  };

  const labelIdx = n > 1 ? [0, Math.floor((n - 1) / 2), n - 1] : [0];
  const hoverLeft = hover === null ? 0 : (x(hover) / PLOT_W) * 100;

  return (
    <Panel
      title="Platform activity"
      description={`New records per day over the last ${range} days`}
      className="lg:col-span-2"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-2" aria-label="Series">
          {series.map((s) => {
            const style = SERIES_STYLE[s.id];
            const on = !hidden.has(s.id);
            const total = s.values.reduce((a, b) => a + b, 0);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(s.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition",
                    on
                      ? "border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      : "border-dashed border-slate-200 bg-transparent text-slate-400 dark:border-slate-700",
                  )}
                >
                  <span className={cn("h-0.5 w-4 rounded-full", on ? style.key : "bg-slate-300 dark:bg-slate-600")} aria-hidden="true" />
                  <span className="font-semibold">{style.label}</span>
                  <span className="font-bold tabular-nums">{total.toLocaleString()}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700" role="group" aria-label="View">
          {(
            [
              ["chart", BarChart3, "Chart"],
              ["table", Table2, "Table"],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold",
                view === id
                  ? "bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200",
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {view === "chart" ? (
        <div className="flex gap-2">
          {/* y-axis labels */}
          <div className="relative h-[220px] w-8 shrink-0 text-right text-[10px] tabular-nums text-slate-400" aria-hidden="true">
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - t / top) * 100}%` }}>
                {t.toLocaleString()}
              </span>
            ))}
          </div>

          <div className="min-w-0 flex-1">
            <div
              role="img"
              aria-label={`Line chart of new ${visible.map((s) => SERIES_STYLE[s.id].label.toLowerCase()).join(", ")} per day. Use the arrow keys to read each day, or switch to the table view.`}
              tabIndex={0}
              onPointerMove={onPointer}
              onPointerLeave={() => setHover(null)}
              onKeyDown={onKey}
              onBlur={() => setHover(null)}
              className="relative h-[220px] cursor-crosshair rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4627]/40"
            >
              <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
                {ticks.map((t) => (
                  <line
                    key={t}
                    x1={0}
                    x2={PLOT_W}
                    y1={y(t)}
                    y2={y(t)}
                    vectorEffect="non-scaling-stroke"
                    className={t === 0 ? "stroke-[#c3c2b7] dark:stroke-[#383835]" : "stroke-[#e1e0d9] dark:stroke-[#2c2c2a]"}
                    strokeWidth={1}
                  />
                ))}
                {visible.map((s) => (
                  <polyline
                    key={s.id}
                    points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
                    fill="none"
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    className={SERIES_STYLE[s.id].stroke}
                  />
                ))}
              </svg>

              {hover !== null && (
                <>
                  <div
                    className="pointer-events-none absolute inset-y-0 w-px bg-slate-400/70 dark:bg-slate-500/70"
                    style={{ left: `${hoverLeft}%` }}
                    aria-hidden="true"
                  />
                  {visible.map((s) => (
                    <span
                      key={s.id}
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white dark:ring-slate-900",
                        SERIES_STYLE[s.id].key,
                      )}
                      style={{ left: `${hoverLeft}%`, top: `${(y(s.values[hover]) / PLOT_H) * 100}%` }}
                    />
                  ))}
                  <div
                    role="status"
                    className={cn(
                      "pointer-events-none absolute top-2 z-10 min-w-[150px] rounded-xl border border-slate-200 bg-white/95 p-2.5 text-xs shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95",
                      hoverLeft > 60 ? "-translate-x-[calc(100%+12px)]" : "translate-x-3",
                    )}
                    style={{ left: `${hoverLeft}%` }}
                  >
                    <p className="mb-1.5 font-bold text-slate-500 dark:text-slate-400">{formatDay(dayKeys[hover], true)}</p>
                    <ul className="space-y-1">
                      {visible.map((s) => (
                        <li key={s.id} className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                            <span className={cn("h-0.5 w-3 rounded-full", SERIES_STYLE[s.id].key)} aria-hidden="true" />
                            {SERIES_STYLE[s.id].label}
                          </span>
                          <span className="font-bold tabular-nums text-slate-900 dark:text-white">{s.values[hover].toLocaleString()}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>

            {/* x-axis labels */}
            <div className="relative mt-2 h-4 text-[10px] text-slate-400" aria-hidden="true">
              {labelIdx.map((i, k) => (
                <span
                  key={i}
                  className={cn(
                    "absolute whitespace-nowrap",
                    k === 0 ? "left-0" : k === labelIdx.length - 1 ? "right-0" : "-translate-x-1/2",
                  )}
                  style={k > 0 && k < labelIdx.length - 1 ? { left: `${(x(i) / PLOT_W) * 100}%` } : undefined}
                >
                  {formatDay(dayKeys[i])}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="max-h-[260px] overflow-auto rounded-xl border border-slate-100 dark:border-white/5">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-slate-50 text-left text-[10.5px] uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <tr>
                <th scope="col" className="px-3 py-2 font-bold">Day</th>
                {series.map((s) => (
                  <th key={s.id} scope="col" className="px-3 py-2 text-right font-bold">
                    {SERIES_STYLE[s.id].label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {dayKeys
                .map((key, i) => ({ key, i }))
                .reverse()
                .map(({ key, i }) => (
                  <tr key={key}>
                    <th scope="row" className="px-3 py-1.5 text-left font-semibold text-slate-700 dark:text-slate-200">
                      {formatDay(key, true)}
                    </th>
                    {series.map((s) => (
                      <td key={s.id} className="px-3 py-1.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                        {s.values[i].toLocaleString()}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
