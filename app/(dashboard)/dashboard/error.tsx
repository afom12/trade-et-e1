"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, AlertTriangle, LayoutDashboard } from "lucide-react";

export default function AdminDashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin dashboard error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center p-6">
      <div className="flex max-w-md flex-col items-center text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-red-200/80 bg-gradient-to-br from-red-50 to-red-100/80 dark:border-red-900/40 dark:from-red-950/40 dark:to-red-900/20">
          <AlertTriangle className="h-6 w-6 text-red-500 dark:text-red-400" />
        </div>

        <h2 className="mb-1.5 text-lg font-bold text-slate-800 dark:text-slate-100">
          Dashboard Error
        </h2>
        <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
          An error occurred while loading this admin panel section. Please try
          again or return to the dashboard overview.
        </p>

        {error.digest && (
          <div className="mb-5 rounded-lg border border-slate-300/70 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#0f172a]">
            <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
              Ref: {error.digest}
            </p>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98] dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300/70 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
