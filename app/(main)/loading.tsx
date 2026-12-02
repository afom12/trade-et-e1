export default function MainLoading() {
  return (
    <div className="min-h-[80dvh] animate-pulse bg-[#f5f6f8] dark:bg-[#0b0f19]">
      {/* Hero Skeleton */}
      <div className="h-[420px] w-full bg-gradient-to-r from-slate-200/80 via-slate-100 to-slate-200/80 dark:from-slate-800/40 dark:via-slate-700/20 dark:to-slate-800/40 lg:h-[520px]" />

      {/* Content Skeleton */}
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        {/* Section Title */}
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-64 rounded-lg bg-slate-200 dark:bg-white/10" />
          <div className="h-4 w-96 max-w-full rounded-md bg-slate-200/80 dark:bg-white/5" />
        </div>

        {/* Product Grid Skeleton */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#101827]"
            >
              <div className="aspect-[4/3] bg-slate-200 dark:bg-white/10" />
              <div className="space-y-3 p-4">
                <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-3 w-1/2 rounded bg-slate-200/80 dark:bg-white/5" />
                <div className="h-5 w-24 rounded bg-slate-200 dark:bg-white/10" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
