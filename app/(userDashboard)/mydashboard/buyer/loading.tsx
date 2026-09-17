export default function BuyerDashboardLoading() {
  return (
    <div className="min-h-dvh animate-pulse bg-[#f5f6f8] dark:bg-[#0b0f19]">
      {/* Header Skeleton */}
      <div className="border-b border-slate-200 bg-white px-4 py-5 dark:border-white/10 dark:bg-[#101827] sm:px-6 lg:px-8">
        <div className="h-7 w-40 rounded-lg bg-slate-200 dark:bg-white/10" />
        <div className="mt-2 h-4 w-64 rounded-md bg-slate-200/70 dark:bg-white/5" />
      </div>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Stats Row */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/10 dark:bg-[#101827]"
            >
              <div className="mb-3 h-4 w-24 rounded bg-slate-200 dark:bg-white/10" />
              <div className="h-7 w-12 rounded bg-slate-200 dark:bg-white/10" />
            </div>
          ))}
        </div>

        {/* Content Sections */}
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/10 dark:bg-[#101827]"
            >
              <div className="mb-4 h-5 w-36 rounded bg-slate-200 dark:bg-white/10" />
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, j) => (
                  <div key={j} className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 rounded-xl bg-slate-200 dark:bg-white/10" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-white/10" />
                      <div className="h-3 w-1/2 rounded bg-slate-200/70 dark:bg-white/5" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
