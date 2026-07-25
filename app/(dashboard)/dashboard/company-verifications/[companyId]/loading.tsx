export default function Loading() {
  return (
    <>
      <header className="border-b border-slate-300/70 px-4 py-5 dark:border-white/10 md:px-8">
        <div className="h-4 w-56 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
        <div className="mt-3 h-8 w-72 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
      </header>

      <div className="grid gap-4 p-4 md:grid-cols-[1.6fr_1fr] md:p-6">
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="rounded-2xl border border-slate-300/70 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]">
              <div className="mb-4 h-5 w-40 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, rowIndex) => (
                  <div key={rowIndex} className="h-4 w-full animate-pulse rounded bg-slate-200 dark:bg-white/10" />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="rounded-2xl border border-slate-300/70 bg-white p-5 dark:border-white/10 dark:bg-[#0f172a]">
              <div className="mb-4 h-5 w-32 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
              <div className="h-24 animate-pulse rounded-lg bg-slate-200 dark:bg-white/10" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
