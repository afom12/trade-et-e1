export default function SellerDashboardLoading() {
  return (
    <div className="animate-pulse space-y-5 p-4 md:p-6 lg:p-8">
      {/* Page Header Skeleton */}
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-lg bg-slate-200 dark:bg-white/10" />
        <div className="h-4 w-72 rounded-md bg-slate-200/70 dark:bg-white/5" />
      </div>

      {/* Stat Cards Skeleton */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/10 dark:bg-[#111927]"
          >
            <div className="mb-3 h-4 w-20 rounded bg-slate-200 dark:bg-white/10" />
            <div className="h-8 w-14 rounded bg-slate-200 dark:bg-white/10" />
          </div>
        ))}
      </div>

      {/* Content Area Skeleton */}
      <div className="rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#111927]">
        {/* Tab Bar */}
        <div className="flex gap-1 border-b border-slate-200/80 px-5 pt-4 dark:border-white/10">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-9 w-24 rounded-t-lg bg-slate-200/80 dark:bg-white/10"
            />
          ))}
        </div>
        {/* Row Skeletons */}
        <div className="p-5 space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="h-12 w-12 shrink-0 rounded-xl bg-slate-200 dark:bg-white/10" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/5 rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-3 w-2/5 rounded bg-slate-200/70 dark:bg-white/5" />
              </div>
              <div className="h-8 w-20 rounded-lg bg-slate-200/80 dark:bg-white/10" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
