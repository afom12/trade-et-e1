"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, AlertTriangle, Briefcase } from "lucide-react";

export default function SellerDashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Seller dashboard error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center p-6">
      <div className="flex max-w-md flex-col items-center text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 dark:border-amber-900/40 dark:from-amber-950/30 dark:to-orange-950/20">
          <AlertTriangle className="h-6 w-6 text-amber-500 dark:text-amber-400" />
        </div>

        <h2 className="mb-1.5 text-lg font-bold text-slate-800 dark:text-slate-100">
          Something went wrong
        </h2>
        <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
          We couldn&apos;t load this section of your workspace. Your data is
          safe — please try again.
        </p>

        {error.digest && (
          <div className="mb-5 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 dark:border-white/10 dark:bg-white/5">
            <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
              Ref: {error.digest}
            </p>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98]"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
          <Link
            href="/mydashboard/seller"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
          >
            <Briefcase className="h-4 w-4" />
            Workspace
          </Link>
        </div>
      </div>
    </div>
  );
}
