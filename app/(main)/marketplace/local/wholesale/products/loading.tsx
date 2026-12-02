export default function LocalB2BProductsLoading() {
  return (
    <main className="min-h-screen bg-slate-50 px-3 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="h-44 rounded-2xl bg-emerald-100/70 sm:h-56" />
        <div className="mt-5 flex gap-3 overflow-hidden">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-20 w-24 shrink-0 rounded-2xl bg-white" />
          ))}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="h-64 rounded-2xl bg-white" />
          ))}
        </div>
      </div>
    </main>
  );
}
