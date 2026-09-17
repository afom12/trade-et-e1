import Link from "next/link";
import { Home, ArrowLeft, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-slate-50 via-white to-blue-50 px-4 dark:from-[#0b0f19] dark:via-[#101827] dark:to-[#0b1a2e]">
      {/* Decorative Background Grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.03] dark:opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {/* Decorative Gradient Orbs */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-400/10 blur-3xl dark:bg-blue-600/10"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-indigo-400/10 blur-3xl dark:bg-indigo-600/10"
      />

      {/* Main Content */}
      <div className="relative z-10 flex max-w-lg flex-col items-center text-center">
        {/* 404 Number */}
        <div className="relative mb-2">
          <h1 className="text-[10rem] font-black leading-none tracking-tighter text-slate-200 select-none sm:text-[12rem] dark:text-white/[0.04]">
            404
          </h1>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="rounded-2xl border border-slate-200 bg-white/80 px-6 py-3 shadow-lg shadow-slate-200/40 backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:shadow-black/20">
              <p className="text-sm font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                Page Not Found
              </p>
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="mb-2 text-xl font-bold text-slate-800 dark:text-slate-100 sm:text-2xl">
          Oops! We couldn&apos;t find that page
        </p>
        <p className="mb-10 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400 sm:text-base">
          The page you&apos;re looking for may have been moved, deleted, or
          might never have existed. Let&apos;s get you back on track.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition-all duration-200 hover:bg-slate-800 hover:shadow-xl hover:shadow-slate-900/25 active:scale-[0.98] dark:bg-white dark:text-slate-900 dark:shadow-white/10 dark:hover:bg-slate-100"
          >
            <Home className="h-4 w-4" />
            Back to Homepage
          </Link>
          <Link
            href="/marketplace/b2b/products"
            className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 hover:shadow-md active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-white/10"
          >
            <Search className="h-4 w-4" />
            Browse Marketplace
          </Link>
        </div>

        {/* Go Back Hint */}
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-1.5 text-xs text-slate-400 transition-colors hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
        >
          <ArrowLeft className="h-3 w-3" />
          Or go back to the previous page
        </Link>
      </div>

      {/* Footer Branding */}
      <p className="absolute bottom-6 text-xs text-slate-300 dark:text-slate-700">
        TradeEthiopia — Modern Trade Platform
      </p>
    </div>
  );
}
