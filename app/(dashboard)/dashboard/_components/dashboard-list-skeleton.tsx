type DashboardListSkeletonProps = {
  statCards?: number;
  columns?: number;
  rows?: number;
};

export function DashboardListSkeleton({ statCards = 4, columns = 5, rows = 8 }: DashboardListSkeletonProps) {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300/70 px-4 py-5 dark:border-white/10 md:px-8">
        <div className="space-y-2">
          <div className="h-8 w-48 animate-pulse rounded-md bg-slate-200 dark:bg-white/10" />
          <div className="h-4 w-72 animate-pulse rounded-md bg-slate-200 dark:bg-white/10" />
        </div>
      </header>

      <div className="space-y-4 p-4 md:p-6">
        <section className={`grid gap-3 sm:grid-cols-2 xl:grid-cols-${statCards}`}>
          {Array.from({ length: statCards }).map((_, index) => (
            <div key={index} className="rounded-2xl border border-slate-300/70 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]">
              <div className="mb-3 h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
              <div className="h-8 w-16 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
            </div>
          ))}
        </section>

        <div className="rounded-2xl border border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
          <div className="border-b border-slate-300/70 p-5 dark:border-white/10">
            <div className="h-5 w-40 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
          </div>
          <div className="p-4 md:p-6">
            <div className="mb-3 grid gap-4 border-b border-slate-200 pb-3 dark:border-white/10" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
              {Array.from({ length: columns }).map((_, index) => (
                <div key={index} className="h-3 w-16 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
              ))}
            </div>
            {Array.from({ length: rows }).map((_, rowIndex) => (
              <div
                key={rowIndex}
                className="grid items-center gap-4 border-b border-slate-100 py-3 last:border-b-0 dark:border-white/5"
                style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: columns }).map((_, colIndex) => (
                  <div key={colIndex} className="h-4 w-full max-w-[10rem] animate-pulse rounded bg-slate-200 dark:bg-white/10" />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
