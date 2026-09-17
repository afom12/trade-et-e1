"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RefreshCw, AlertTriangle } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled error:", error);
  }, [error]);

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-red-50/60 via-white to-slate-50 px-4 dark:from-[#1a0b0f] dark:via-[#101827] dark:to-[#0b0f19]">
      {/* Decorative Background Grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.025] dark:opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {/* Decorative Gradient Orbs */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-red-400/10 blur-3xl dark:bg-red-600/10"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-orange-400/8 blur-3xl dark:bg-orange-600/8"
      />

      {/* Main Content */}
      <div className="relative z-10 flex max-w-lg flex-col items-center text-center">
        {/* Error Icon */}
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-red-200 bg-gradient-to-br from-red-50 to-red-100 shadow-lg shadow-red-200/30 dark:border-red-900/40 dark:from-red-950/40 dark:to-red-900/30 dark:shadow-red-900/10">
          <AlertTriangle className="h-9 w-9 text-red-500 dark:text-red-400" />
        </div>

        {/* Heading */}
        <h1 className="mb-2 text-2xl font-bold text-slate-800 dark:text-slate-100 sm:text-3xl">
          Something went wrong
        </h1>
        <p className="mb-8 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400 sm:text-base">
          We hit an unexpected error while processing your request. Don&apos;t
          worry — your data is safe. You can try again or head back to the
          homepage.
        </p>

        {/* Error Digest (dev-friendly) */}
        {error.digest && (
          <div className="mb-6 rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-2.5 dark:border-white/10 dark:bg-white/5">
            <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
              Error ID:{" "}
              <span className="font-medium text-slate-500 dark:text-slate-400">
                {error.digest}
              </span>
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            onClick={reset}
            className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition-all duration-200 hover:bg-slate-800 hover:shadow-xl hover:shadow-slate-900/25 active:scale-[0.98] dark:bg-white dark:text-slate-900 dark:shadow-white/10 dark:hover:bg-slate-100"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 hover:shadow-md active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-white/10"
          >
            <Home className="h-4 w-4" />
            Back to Homepage
          </Link>
        </div>
      </div>

      {/* Footer Branding */}
      <p className="absolute bottom-6 text-xs text-slate-300 dark:text-slate-700">
        TradeEthiopia — Modern Trade Platform
      </p>
    </div>
  );
}
