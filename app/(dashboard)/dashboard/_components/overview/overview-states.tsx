"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, RefreshCw } from "lucide-react";

/** Shown when the dashboard data could not be loaded (for example the database timed out). */
export function OverviewError() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-5 dark:border-rose-900/60 dark:bg-rose-950/20 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">The dashboard figures could not be loaded</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            The database did not answer in time. The rest of the admin portal still works from the menu.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => startTransition(() => router.refresh())}
        disabled={pending}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b4627] px-4 py-2 text-xs font-bold text-white hover:bg-[#08351d] disabled:opacity-70"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${pending ? "animate-spin" : ""}`} aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}

/** Placeholder with the same layout as the loaded dashboard, so nothing jumps when data arrives. */
export function OverviewSkeleton() {
  const block = "animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70";
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`${block} h-[132px]`} />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`${block} h-[150px]`} />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className={`${block} h-[380px] lg:col-span-2`} />
        <div className={`${block} h-[380px]`} />
      </div>
    </div>
  );
}
