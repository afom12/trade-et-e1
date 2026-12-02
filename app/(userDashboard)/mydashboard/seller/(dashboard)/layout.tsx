import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { getActiveCompanies } from "@/lib/resolve-active-company";
import { SellerLockedNotice } from "@/features/company-dashboard/components/seller-locked-notice";
import { DashboardProfileMenu } from "@/components/dashboard-profile-menu";
import { CompanySwitcher } from "@/components/company-switcher";
import { SellerDashboardTour } from "@/features/onboarding/components/dashboard-tours";
import { SellerSidebarNav } from "@/features/company-dashboard/components/seller-sidebar-nav";
import { SupplierDashboardTopbar } from "@/features/company-dashboard/components/supplier-dashboard-topbar";
import { SupplierMobileBottomNav } from "@/features/company-dashboard/components/supplier-mobile-bottom-nav";
import { SELLER_MARKETPLACE_HOME_HREF } from "@/lib/dashboard-navigation";
import { Briefcase } from "lucide-react";

type SellerDashboardLayoutProps = {
  children: ReactNode;
  params?: Promise<Record<string, string>>;
  searchParams?: Promise<{ companyId?: string }>;
};

export default async function SellerDashboardLayout({
  children,
}: SellerDashboardLayoutProps) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    // Bring the seller back to the page they opened (e.g. the renew link in a
    // reminder email). The sign-in page validates the callback.
    const requested = (() => {
      try {
        const url = new URL(requestHeaders.get("x-url") ?? "");
        return `${url.pathname}${url.search}`;
      } catch {
        return null;
      }
    })();
    redirect(requested ? `/sign-in?callbackUrl=${encodeURIComponent(requested)}` : "/sign-in");
  }

  // One seller workspace, any active company — a company can hold packages
  // for both Local and International B2B tracks (see lib/company-access.ts),
  // so there's no per-track dashboard to route between anymore.
  const companies = await getActiveCompanies(session.user.id);

  if (companies.length === 0) {
    // No seller workspace yet: the dashboard resolver sends a paid seller to
    // business details and everyone else to the buyer dashboard.
    redirect("/mydashboard");
  }

  // Resolve active company from URL or default to first
  const url = (await headers()).get("x-url") ?? "";
  const urlObj = url ? (() => { try { return new URL(url); } catch { return null; } })() : null;
  const requestedId = urlObj?.searchParams.get("companyId") ?? undefined;
  const activeCompanyId =
    companies.find((c) => c.id === requestedId)?.id ?? companies[0].id;

  const companyQuery = `?companyId=${activeCompanyId}`;
  const activeCompany = companies.find((company) => company.id === activeCompanyId);

  return (
    <main className="h-dvh overflow-hidden bg-[#eceef2] text-[#1f2937] dark:bg-[#0b0f19] dark:text-slate-100">
      <div className="grid h-dvh w-full grid-cols-1 overflow-hidden bg-white dark:bg-[#101827] lg:grid-cols-[260px_1fr]">
        <aside className="hidden h-dvh flex-col overflow-y-auto border-r border-[#eef1f5] bg-[#fafbfc] p-5 dark:border-white/10 dark:bg-[#111927] lg:flex">
          <div className="mb-5 flex items-center justify-between gap-2 rounded-xl bg-indigo-50/80 p-3 border border-indigo-200/70 dark:bg-indigo-950/40 dark:border-indigo-900/50">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="rounded-lg bg-indigo-600 p-2 text-white shrink-0 shadow-xs">
                <Briefcase className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-indigo-950 dark:text-indigo-200 truncate">Seller Workspace</p>
                <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium truncate">Local &amp; International B2B</p>
              </div>
            </div>
          </div>

          {/* Company Switcher */}
          <div className="mb-6">
            <CompanySwitcher
              companies={companies}
              activeCompanyId={activeCompanyId}
              basePath="/mydashboard/seller"
            />
          </div>

          <SellerSidebarNav companyQuery={companyQuery} />

          <div className="mt-auto space-y-2 pt-6 border-t border-slate-200/80 dark:border-white/10">
            <DashboardProfileMenu
              triggerClassName="border-[#e5e7eb] bg-white text-[#1f2937] hover:bg-[#f8fafc] dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
            />
          </div>
        </aside>

        <section data-tour="page-content" className="min-w-0 max-w-full overflow-x-hidden overflow-y-auto pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
          <SupplierDashboardTopbar
            companyId={activeCompanyId}
            companyName={companies.find((company) => company.id === activeCompanyId)?.displayName ?? "Supplier account"}
            inboxHref={`/mydashboard/seller/leads-inbox${companyQuery}`}
            homeHref={SELLER_MARKETPLACE_HOME_HREF}
          />
          {activeCompany?.locked ? <SellerLockedNotice reason={activeCompany.lockReason} /> : null}
          {children}
        </section>
      </div>

      <SupplierMobileBottomNav
        basePath="/mydashboard/seller"
        activeCompanyId={activeCompanyId}
        companies={companies}
        trackName="Seller"
      />

      <SellerDashboardTour />
    </main>
  );
}
