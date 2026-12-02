import { ListingGridSkeleton } from "@/features/africa-trade/components/listing-card";

/** Africa catalogue skeleton in the catalogue's own layout (this route only). */
export default function AfricaCatalogLoading() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-background" aria-busy="true" aria-label="Loading listings">
      <div className="mx-auto w-full max-w-[1600px] px-4 py-6">
        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)]">
          <div className="hidden h-[640px] animate-pulse rounded-2xl border border-slate-200/80 bg-white dark:border-border dark:bg-card lg:block" />
          <div className="space-y-5">
            <div className="h-[58px] animate-pulse rounded-2xl border border-slate-200/80 bg-white dark:border-border dark:bg-card" />
            <ListingGridSkeleton count={12} columns={3} />
          </div>
        </div>
      </div>
    </div>
  );
}
