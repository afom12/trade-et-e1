"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RefreshCw, AlertTriangle, ArrowLeft } from "lucide-react";

export default function MainError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Public page error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-4 py-16">
      <div className="flex max-w-md flex-col items-center text-center">
        {/* Error Icon */}
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 shadow-md shadow-amber-100/40 dark:border-amber-900/40 dark:from-amber-950/30 dark:to-orange-950/20 dark:shadow-amber-900/10">
          <AlertTriangle className="h-7 w-7 text-amber-500 dark:text-amber-400" />
        </div>

        <h1 className="mb-2 text-xl font-bold text-slate-800 dark:text-slate-100 sm:text-2xl">
          Something went wrong
        </h1>
        <p className="mb-8 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          We couldn&apos;t load this page. This might be a temporary issue —
          please try again or navigate elsewhere.
        </p>

        {error.digest && (
          <div className="mb-6 rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-2 dark:border-white/10 dark:bg-white/5">
            <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
              Ref: {error.digest}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            onClick={reset}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-slate-800 active:scale-[0.98] dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-all duration-200 hover:bg-slate-50 active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
          >
            <Home className="h-4 w-4" />
            Homepage
          </Link>
        </div>

        <button
          onClick={() => window.history.back()}
          className="mt-5 inline-flex items-center gap-1.5 text-xs text-slate-400 transition-colors hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
        >
          <ArrowLeft className="h-3 w-3" />
          Go back
        </button>
      </div>
    </div>
  );
}
