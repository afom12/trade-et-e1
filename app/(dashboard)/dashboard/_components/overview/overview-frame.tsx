"use client";

import { useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, RefreshCw } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { DASHBOARD_RANGES, DASHBOARD_TIME_ZONE, type DashboardRange } from "@/lib/admin-dashboard-metrics";
import { cn } from "@/lib/utils";

function greeting(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: DASHBOARD_TIME_ZONE }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/**
 * Dashboard header and filter row. The range and refresh controls re-render
 * the server data in a transition; the previous figures stay on screen at
 * reduced opacity while the new ones load, so nothing jumps or flashes.
 */
export function OverviewFrame({ range, children }: { range: DashboardRange; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const { data: session } = authClient.useSession();
  // Greeting and date use Addis Ababa time on server and client alike; the
  // elements below suppress the hydration warning for the rare render that
  // straddles a minute boundary.
  const now = new Date();

  const firstName = session?.user?.name?.split(/\s+/)[0];

  const selectRange = (next: DashboardRange) => {
    if (next === range) return;
    startTransition(() => router.replace(`${pathname}?range=${next}`, { scroll: false }));
  };

  const refresh = () => startTransition(() => router.refresh());

  return (
    <div className="w-full min-w-0 space-y-5 pb-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0b4627] dark:text-emerald-400">
            Admin overview
          </p>
          <h1
            suppressHydrationWarning
            className="mt-1 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-[26px]"
          >
            {greeting(now)}
            {firstName ? `, ${firstName}` : ""}
          </h1>
          <p suppressHydrationWarning className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {now.toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
              timeZone: DASHBOARD_TIME_ZONE,
            })}
            <span className="text-slate-400"> · Here is what needs you today.</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="radiogroup"
            aria-label="Date range"
            className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
          >
            {DASHBOARD_RANGES.map((option) => {
              const selected = option === range;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => selectRange(option)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition",
                    selected
                      ? "bg-[#0b4627] text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5",
                  )}
                >
                  {selected && <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />}
                  Last {option} days
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={pending}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-[#0b4627] shadow-2xs transition hover:bg-slate-50 disabled:opacity-70 dark:border-slate-800 dark:bg-slate-900 dark:text-emerald-400 dark:hover:bg-white/5"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", pending && "animate-spin")} aria-hidden="true" />
            {pending ? "Updating…" : "Refresh"}
          </button>
        </div>
      </header>

      <div
        aria-busy={pending}
        className={cn("space-y-5 transition-opacity duration-200", pending && "pointer-events-none opacity-60")}
      >
        {children}
      </div>
    </div>
  );
}
