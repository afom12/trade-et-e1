"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Package, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PackageCatalog } from "./package-catalog";
import { SubscriptionManager } from "./subscription-manager";
import { defaultRange, reportPath, SalesReports } from "./sales-reports";
import { loadAllPlans, prefetch } from "./shared";
import { TrialSettingsPanel } from "./trial-settings";

const tabs = ["Packages", "Free trial", "Requests & subscriptions", "Sales & revenue", "Payment history"] as const;
// `?tab=` slugs let links (e.g. package request notifications) open a specific tab.
const tabSlugs: Record<typeof tabs[number], string> = {
  "Packages": "packages",
  "Free trial": "free-trial",
  "Requests & subscriptions": "requests",
  "Sales & revenue": "sales",
  "Payment history": "payments",
};
export function PackageManager() {
  const router = useRouter();
  const pathname = usePathname();
  const slug = useSearchParams().get("tab");
  const tab = tabs.find(item => tabSlugs[item] === slug) ?? "Packages";
  const setTab = (item: typeof tabs[number]) => router.replace(`${pathname}?tab=${tabSlugs[item]}`, { scroll: false });
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(value => value + 1);
  // Warm the other tabs' default views once the first tab has had a head start,
  // so switching tabs renders from cache instead of waiting on the network.
  useEffect(() => {
    const timer = setTimeout(() => {
      prefetch("/subscriptions?page=1&limit=25&status=PENDING");
      prefetch(reportPath(defaultRange(), "sales"));
      prefetch(reportPath(defaultRange(), "payments"));
      loadAllPlans().catch(() => undefined);
    }, 400);
    return () => clearTimeout(timer);
  }, []);
  return <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="flex items-center gap-3 text-2xl font-bold"><Package className="h-7 w-7 text-primary" />Package Manager</h1><p className="mt-2 text-sm text-muted-foreground">Manage marketplace plans, approve subscriptions, and track package sales.</p></div>
      <Button variant="outline" onClick={refresh}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>
    </header>
    <nav aria-label="Package manager sections" className="flex flex-wrap gap-2 border-b pb-4">
      {tabs.map(item => <Button key={item} variant={tab === item ? "default" : "outline"} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</Button>)}
    </nav>
    {tab === "Packages" && <PackageCatalog revision={revision} refresh={refresh} />}
    {tab === "Free trial" && <TrialSettingsPanel revision={revision} />}
    {tab === "Requests & subscriptions" && <SubscriptionManager revision={revision} refresh={refresh} />}
    {tab === "Sales & revenue" && <SalesReports key="sales" revision={revision} />}
    {tab === "Payment history" && <SalesReports key="payments" revision={revision} mode="payments" />}
  </div>;
}
