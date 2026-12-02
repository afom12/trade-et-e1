import { Suspense } from "react";

import { getAdminDashboardData, type AdminDashboardData } from "@/lib/admin-dashboard-data";
import { parseDashboardRange, type DashboardRange } from "@/lib/admin-dashboard-metrics";
import { ActivityChart } from "./_components/overview/activity-chart";
import { AttentionQueue } from "./_components/overview/attention-queue";
import { KpiGrid } from "./_components/overview/kpi-grid";
import { OverviewFrame } from "./_components/overview/overview-frame";
import { OverviewError, OverviewSkeleton } from "./_components/overview/overview-states";
import { ProductMix } from "./_components/overview/product-mix";
import { QuickActions } from "./_components/overview/quick-actions";
import { RecentActivity } from "./_components/overview/recent-activity";
import { RevenuePanel } from "./_components/overview/revenue-panel";
import { SupplierHealth } from "./_components/overview/supplier-health";

export const metadata = { title: "Dashboard | TradeEthiopia Admin" };
// Admin figures must be current on every visit.
export const dynamic = "force-dynamic";

/**
 * Admin dashboard home. The layout enforces admin access; every figure is
 * read from the database on the server (lib/admin-dashboard-data.ts).
 */
export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string | string[] }>;
}) {
  const range = parseDashboardRange((await searchParams).range);

  return (
    <OverviewFrame range={range}>
      {/* No key: a range change runs in a transition and keeps the current figures visible. */}
      <Suspense fallback={<OverviewSkeleton />}>
        <OverviewContent range={range} />
      </Suspense>
    </OverviewFrame>
  );
}

async function OverviewContent({ range }: { range: DashboardRange }) {
  let data: AdminDashboardData;
  try {
    data = await getAdminDashboardData(range);
  } catch (error) {
    console.error("Admin dashboard data failed:", error);
    return <OverviewError />;
  }

  return (
    <>
      <AttentionQueue items={data.attention} />
      <KpiGrid kpis={data.kpis} range={range} />
      <div className="grid gap-5 lg:grid-cols-3">
        <ActivityChart
          range={range}
          dayKeys={data.dayKeys}
          series={data.kpis.map((kpi) => ({ id: kpi.id, values: kpi.daily }))}
        />
        <RevenuePanel revenue={data.revenue} range={range} />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <ProductMix mix={data.productMix} />
        <SupplierHealth suppliers={data.suppliers} />
        <QuickActions />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <RecentActivity items={data.activity} generatedAt={data.generatedAt} />
        <SystemNote generatedAt={data.generatedAt} />
      </div>
    </>
  );
}

function SystemNote({ generatedAt }: { generatedAt: string }) {
  const time = new Date(generatedAt).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Addis_Ababa",
  });
  return (
    <aside className="rounded-2xl border border-dashed border-slate-200 p-5 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
      <p className="font-bold text-slate-700 dark:text-slate-200">About these figures</p>
      <ul className="mt-2 list-disc space-y-1.5 pl-4">
        <li>Loaded live from the database at {time} (Addis Ababa time). Use Refresh for the latest.</li>
        <li>Trends compare the selected range with the same number of days before it.</li>
        <li>Revenue is what was actually paid, per currency. Voided payments are left out.</li>
        <li>“Live listings” are approved products; pending ones are shown separately.</li>
      </ul>
    </aside>
  );
}
