import Link from "next/link";
import { ArrowRight, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";

export function SubscriptionFeatureGate({
  title,
  description,
  packagesHref,
}: {
  title: string;
  description: string;
  packagesHref: string;
}) {
  return (
    <div className="flex min-h-[65vh] items-center justify-center p-5 md:p-8">
      <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-emerald-200 bg-gradient-to-br from-white via-emerald-50/60 to-amber-50/70 p-7 text-center shadow-xl shadow-emerald-950/5 dark:border-emerald-500/20 dark:from-slate-950 dark:via-emerald-950/30 dark:to-amber-950/20 sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/25">
          <LockKeyhole className="h-8 w-8" />
        </div>
        <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
          <Sparkles className="h-3 w-3" />
          Seller package feature
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">
          {description}
        </p>
        <div className="mx-auto mt-5 flex max-w-sm items-start gap-2 rounded-2xl border border-emerald-200/80 bg-white/80 p-3 text-left text-xs text-emerald-900 dark:border-emerald-500/20 dark:bg-white/5 dark:text-emerald-200">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Your company data and existing products stay safely stored while access is inactive.</span>
        </div>
        <Link
          href={packagesHref}
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
        >
          Explore seller packages
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
