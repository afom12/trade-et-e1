import Link from "next/link";
import { Building2, Minus, Package, PhoneCall, TrendingDown, TrendingUp, Users, type LucideIcon } from "lucide-react";

import type { Kpi } from "@/lib/admin-dashboard-data";
import { cn } from "@/lib/utils";
import { SERIES_STYLE } from "./series";

const ICONS: Record<Kpi["id"], LucideIcon> = {
  users: Users,
  companies: Building2,
  products: Package,
  leads: PhoneCall,
};

/** Headline counts for the selected range, each with its trend and a daily sparkline. */
export function KpiGrid({ kpis, range }: { kpis: Kpi[]; range: number }) {
  return (
    <section aria-label="Key figures" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {kpis.map((kpi) => {
        const Icon = ICONS[kpi.id];
        return (
          <Link
            key={kpi.id}
            href={kpi.href}
            className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs transition hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b4627] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {kpi.label}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-2 flex items-end justify-between gap-3">
              <div>
                <p className="text-3xl font-black leading-none text-slate-900 dark:text-white">
                  {kpi.current.toLocaleString()}
                </p>
                <ChangeBadge change={kpi.change} previous={kpi.previous} range={range} />
              </div>
              <Sparkline values={kpi.daily} className={SERIES_STYLE[kpi.id].stroke} />
            </div>
            <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11.5px] text-slate-500 dark:border-white/5 dark:text-slate-400">
              <strong className="font-bold text-slate-800 dark:text-slate-100">{kpi.total.toLocaleString()}</strong>{" "}
              {kpi.totalLabel}
            </p>
          </Link>
        );
      })}
    </section>
  );
}

export function ChangeBadge({ change, previous, range }: { change: number | null; previous: number; range: number }) {
  const vs = `vs previous ${range} days`;
  if (change === null) {
    return (
      <p className="mt-1.5 text-[11px] font-semibold text-slate-400">
        {previous === 0 ? `None in the previous ${range} days` : vs}
      </p>
    );
  }
  const Icon = change > 0 ? TrendingUp : change < 0 ? TrendingDown : Minus;
  return (
    <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold">
      <span
        className={cn(
          "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-bold",
          change > 0
            ? "bg-emerald-50 text-[#006300] dark:bg-emerald-950/50 dark:text-[#0ca30c]"
            : change < 0
              ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
              : "bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300",
        )}
      >
        <Icon className="h-3 w-3" aria-hidden="true" />
        {change > 0 ? "+" : ""}
        {change}%
      </span>
      <span className="text-slate-400">{vs}</span>
    </p>
  );
}

/** Tiny trend line. Decorative: the figure beside it carries the value. */
function Sparkline({ values, className }: { values: number[]; className: string }) {
  if (values.length < 2) return null;
  const width = 96;
  const height = 32;
  const max = Math.max(1, ...values);
  const step = width / (values.length - 1);
  const points = values.map((v, i) => `${(i * step).toFixed(1)},${(height - 2 - (v / max) * (height - 4)).toFixed(1)}`);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-8 w-24 shrink-0 overflow-visible" aria-hidden="true">
      <polyline
        points={points.join(" ")}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      />
    </svg>
  );
}
