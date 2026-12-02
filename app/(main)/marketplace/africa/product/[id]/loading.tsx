import { AfricaShell } from "@/features/africa-trade/components/africa-shell";

/** Product detail skeleton (Africa Trade only). */
export default function AfricaListingLoading() {
  return (
    <AfricaShell active="products">
      <div aria-busy="true" aria-label="Loading product" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-4">
          <div className="aspect-[4/3] animate-pulse rounded-2xl bg-muted" />
          <div className="h-5 w-40 animate-pulse rounded bg-muted" />
          <div className="h-24 animate-pulse rounded-xl bg-muted" />
        </div>
        <div className="space-y-4">
          <div className="h-72 animate-pulse rounded-2xl bg-muted" />
          <div className="h-80 animate-pulse rounded-2xl bg-muted" />
        </div>
      </div>
    </AfricaShell>
  );
}
