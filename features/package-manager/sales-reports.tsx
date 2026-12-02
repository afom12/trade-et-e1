"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cachedPlans, ErrorMessage, label, loadAllPlans, prefetch, useApi, type Plan } from "./shared";
import type { Marketplace } from "@/lib/new-pkgcontroller/policy";
import { RevenueSummary } from "./components/RevenueSummary";
import { SalesByPackage } from "./components/SalesByPackage";
import { SalesByMarketplace } from "./components/SalesByMarketplace";
import { DailyRevenue } from "./components/DailyRevenue";
import { PaymentLedger, type SaleRecord } from "./components/PaymentLedger";
import { ReportFilters, type ReportFilterValues } from "./components/ReportFilters";

type Aggregate = {
  currency: string;
  _sum: { paidAmount: string | null };
  _count: { _all: number };
  _avg?: { paidAmount: string | null };
};

interface Report {
  totalSales: number;
  activeSubscriptions: number;
  byCurrency: Aggregate[];
  byPackage: (Aggregate & { planId: string; planName: string })[];
  byMarketplaceCoverage: (Aggregate & { marketplaces: Marketplace[] })[];
  daily: { date: string; currency: string; revenue: string; sales: number }[];
  requestStatuses: { status: string; _count: { _all: number } }[];
  sales: SaleRecord[];
}

export function defaultRange(): ReportFilterValues {
  const today = new Date();
  return {
    from: new Date(today.getTime() - 29 * 86400000).toISOString().slice(0, 10),
    to: today.toISOString().slice(0, 10),
    marketplace: "",
    planId: "",
    currency: "",
  };
}

/** Analytics URL for a tab; each tab requests only the data it renders. */
export function reportPath(filters: ReportFilterValues, mode: "sales" | "payments", page = 1) {
  const until = new Date(new Date(`${filters.to}T00:00:00Z`).getTime() + 86400000).toISOString();
  const query = new URLSearchParams({
    from: `${filters.from}T00:00:00.000Z`,
    to: until,
    view: mode === "payments" ? "payments" : "summary",
    ...(mode === "payments" ? { page: String(page), limit: "25" } : {}),
    ...(filters.marketplace ? { marketplace: filters.marketplace } : {}),
    ...(filters.planId ? { planId: filters.planId } : {}),
    ...(filters.currency ? { currency: filters.currency } : {}),
  });
  return `/analytics?${query}`;
}

export function SalesReports({ revision, mode = "sales" }: { revision: number; mode?: "sales" | "payments" }) {
  const [filters, setFilters] = useState(defaultRange);
  const [page, setPage] = useState(1);
  // Bumped after a payment edit so the report reloads.
  const [edits, setEdits] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [options, setOptions] = useState<{ plans: Plan[]; error: string | null; loading: boolean }>(() => {
    const plans = cachedPlans();
    return { plans: plans ?? [], error: null, loading: !plans };
  });

  // Load all catalog pages so older/archived plans remain selectable too.
  useEffect(() => {
    const controller = new AbortController();
    loadAllPlans(controller.signal)
      .then(plans => { if (!controller.signal.aborted) setOptions({ plans, error: null, loading: false }); })
      .catch(err => {
        if (!controller.signal.aborted)
          setOptions({ plans: [], error: err instanceof Error ? err.message : "Unable to load package filters.", loading: false });
      });
    return () => controller.abort();
  }, [revision]);

  const result = useApi<Report>(reportPath(filters, mode, page), revision + edits);

  function handleFilterApply(next: ReportFilterValues) {
    const { from, to } = next;
    const days = (new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 86400000 + 1;
    if (!Number.isFinite(days) || days < 1 || days > 366) {
      setValidationError("Choose a date range from 1 to 366 days.");
      return;
    }
    setValidationError(null);
    setPage(1);
    setFilters(next);
    setEdits(value => value + 1);
  }

  const report = result.data;

  // Payment history: warm the next page so paging feels instant.
  useEffect(() => {
    if (mode === "payments" && report && page * 25 < report.totalSales) prefetch(reportPath(filters, mode, page + 1));
  }, [mode, report, page, filters]);

  return (
    <section className="space-y-5" aria-label={mode === "payments" ? "Package payment history" : "Package sales reports"}>
      <div>
        <h2 className="text-lg font-semibold">
          {mode === "payments" ? "Payment history" : "Sales & revenue"}
          {result.refreshing && !result.loading && <span role="status" className="ml-3 text-xs font-normal text-muted-foreground">Updating…</span>}
        </h2>
        <p className="text-sm text-muted-foreground">
          Confirmed gross payments. Free plans are excluded; cancellations do not subtract a refund.
        </p>
      </div>

      <ReportFilters
        key={`${JSON.stringify(filters)}:${edits}`}
        {...filters}
        onReset={() => { setFilters(defaultRange()); setPage(1); setValidationError(null); setEdits(value => value + 1); }}
        plans={options.plans}
        plansLoading={options.loading}
        plansError={options.error}
        busy={result.loading}
        onApply={handleFilterApply}
      />

      <ErrorMessage message={validationError || result.error || options.error} />
      {result.loading && <p role="status" className="py-10 text-center text-muted-foreground">Loading sales reports…</p>}

      {report && (
        <>
          <p className="text-sm text-muted-foreground">
            Payments received {filters.from} through {filters.to}, inclusive (UTC).
          </p>

          {mode === "sales" && <>
          <RevenueSummary
            byCurrency={report.byCurrency}
            totalSales={report.totalSales}
            activeSubscriptions={report.activeSubscriptions}
          />

          <div className="grid gap-5 lg:grid-cols-2">
            <SalesByPackage rows={report.byPackage} />
            <SalesByMarketplace rows={report.byMarketplaceCoverage} />
          </div>

          <DailyRevenue daily={report.daily} />

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Requests created in this period</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4">
                {report.requestStatuses.map(row => (
                  <p key={row.status} className="rounded-lg bg-muted px-4 py-2 text-sm">
                    {label(row.status)}: <strong>{row._count._all}</strong>
                  </p>
                ))}
                {!report.requestStatuses.length && (
                  <p className="text-sm text-muted-foreground">No requests in this period.</p>
                )}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Recorded workflow statuses. Open Requests & subscriptions to see effective expiration.
              </p>
            </CardContent>
          </Card>

          </>}

          {mode === "payments" && <PaymentLedger
            sales={report.sales}
            totalSales={report.totalSales}
            page={page}
            busy={result.refreshing}
            onPageChange={setPage}
            onChanged={() => setEdits(value => value + 1)}
          />}
        </>
      )}
    </section>
  );
}
