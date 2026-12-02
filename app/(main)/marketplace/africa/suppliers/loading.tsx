import { AfricaShell } from "@/features/africa-trade/components/africa-shell";

/** Supplier directory skeleton (Africa Trade only). */
export default function AfricaSuppliersLoading() {
  return (
    <AfricaShell active="suppliers">
      <div aria-busy="true" aria-label="Loading suppliers">
        <div className="h-8 w-64 max-w-full animate-pulse rounded-lg bg-muted" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded bg-muted" />
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index} className="h-64 animate-pulse rounded-2xl bg-muted" />
          ))}
        </ul>
      </div>
    </AfricaShell>
  );
}
