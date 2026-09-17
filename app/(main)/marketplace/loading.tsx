export default function MarketplaceLoading() {
  return (
    <div className="min-h-[80dvh] animate-pulse">
      {/* Marketplace Header Skeleton */}
      <div className="border-b border-slate-200 bg-white px-4 py-6 dark:border-white/10 dark:bg-[#101827] sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-white/10" />
          <div className="mt-2 h-4 w-80 max-w-full rounded-md bg-slate-200/80 dark:bg-white/5" />
          {/* Filter bar skeleton */}
          <div className="mt-5 flex gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-9 w-24 rounded-lg bg-slate-200/80 dark:bg-white/10"
              />
            ))}
          </div>
        </div>
      </div>

      {/* Product Grid Skeleton */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#101827]"
            >
              <div className="aspect-[4/3] bg-slate-200 dark:bg-white/10" />
              <div className="space-y-2.5 p-4">
                <div className="h-4 w-4/5 rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-3 w-2/3 rounded bg-slate-200/80 dark:bg-white/5" />
                <div className="flex items-center justify-between pt-1">
                  <div className="h-5 w-20 rounded bg-slate-200 dark:bg-white/10" />
                  <div className="h-8 w-24 rounded-lg bg-slate-200/80 dark:bg-white/10" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
