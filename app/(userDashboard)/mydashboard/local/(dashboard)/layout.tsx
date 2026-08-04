import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { DashboardProfileMenu } from "@/components/dashboard-profile-menu";
import { CompanySwitcher } from "@/components/company-switcher";
import { LocalSellerDashboardTour } from "@/features/onboarding/components/dashboard-tours";
import { SupplierDashboardTopbar } from "@/features/company-dashboard/components/supplier-dashboard-topbar";
import { SELLER_MARKETPLACE_HOME_HREF } from "@/lib/dashboard-navigation";
import { SupplierMobileBottomNav } from "@/features/company-dashboard/components/supplier-mobile-bottom-nav";
import {
  Building2,
  FileText,
  Globe2,
  Inbox,
  LayoutDashboard,
  Package,
  PenLine,
  ShieldCheck,
  ShoppingCart,
  Tag,
} from "lucide-react";

type LocalDashboardLayoutProps = {
  children: ReactNode;
  params?: Promise<Record<string, string>>;
  searchParams?: Promise<{ companyId?: string }>;
};

export default async function LocalDashboardLayout({
  children,
}: LocalDashboardLayoutProps) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  // Any active company can operate on the Local B2B track (a company can
  // hold packages for both tracks — see lib/company-access.ts), so this
  // isn't filtered to businessTrack: "local_ecommerce" only.
  const memberships = await prisma.companyMember.findMany({
    where: {
      userId: session.user.id,
      status: "ACTIVE",
    },
    select: {
      company: {
        select: {
          id: true,
          displayName: true,
          legalName: true,
          businessTrack: true,
          verification: {
            select: {
              status: true,
            },
          },
        },
      },
    },
    orderBy: {
      company: {
        createdAt: "desc",
      },
    },
  });

  if (memberships.length === 0) {
    redirect("/mydashboard/buyer?upgrade=1");
  }

  const companies = memberships.map((m) => ({
    id: m.company.id,
    displayName: m.company.displayName,
    legalName: m.company.legalName,
    businessTrack: m.company.businessTrack,
    verificationStatus: m.company.verification?.status ?? "NOT_SUBMITTED",
  }));

  // Resolve active company from URL or default to first
  const url = (await headers()).get("x-url") ?? "";
  const urlObj = url ? (() => { try { return new URL(url); } catch { return null; } })() : null;
  const requestedId = urlObj?.searchParams.get("companyId") ?? undefined;
  const activeCompanyId =
    companies.find((c) => c.id === requestedId)?.id ?? companies[0].id;

  const companyQuery = `?companyId=${activeCompanyId}`;
  const activePathname = urlObj?.pathname ?? "";

  return (
    <main className="h-screen overflow-hidden bg-[#eceef2] text-[#1f2937] dark:bg-[#0b0f19] dark:text-slate-100">
      <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-white dark:bg-[#101827] lg:grid-cols-[260px_1fr]">
        <aside className="hidden h-screen flex-col overflow-y-auto border-r border-[#eef1f5] bg-[#fafbfc] p-5 dark:border-white/10 dark:bg-[#111927] lg:flex">
          <div className="mb-5 flex items-center justify-between gap-2 rounded-xl bg-blue-50/80 p-3 border border-blue-200/70 dark:bg-blue-950/40 dark:border-blue-900/50">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="rounded-lg bg-blue-600 p-2 text-white shrink-0 shadow-xs">
                <ShoppingCart className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-blue-950 dark:text-blue-200 truncate">Local B2B Wholesale</p>
                <p className="text-[10px] text-blue-600 dark:text-blue-400 font-medium truncate">Seller Workspace</p>
              </div>
            </div>
          </div>

          {/* Company Switcher */}
          <div className="mb-6">
            <CompanySwitcher
              companies={companies}
              activeCompanyId={activeCompanyId}
              basePath="/mydashboard/local"
            />
          </div>

          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">Menu</p>
          <div className="space-y-1">
            <SideLink href={`/mydashboard/local${companyQuery}`} icon={<LayoutDashboard className="h-4 w-4" />} active={activePathname === "/mydashboard/local"}>
              Dashboard
            </SideLink>
          </div>

          <p className="mb-3 mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">Wholesale (B2B)</p>
          <div className="space-y-1">
            <SideLink tour="local-post-product" href={`/mydashboard/local/post-product${companyQuery}`} icon={<PenLine className="h-4 w-4" />} active={activePathname === "/mydashboard/local/post-product"}>
              Post Product
            </SideLink>
            <SideLink tour="local-listings" href={`/mydashboard/local/listings${companyQuery}`} icon={<Package className="h-4 w-4" />} active={activePathname === "/mydashboard/local/listings"}>
              My Listings
            </SideLink>
            <SideLink tour="local-leads-inbox" href={`/mydashboard/local/leads-inbox${companyQuery}`} icon={<Inbox className="h-4 w-4" />} active={activePathname === "/mydashboard/local/leads-inbox"}>
              Leads Inbox
            </SideLink>
            <SideLink href={`/mydashboard/local/my-requests${companyQuery}`} icon={<ShoppingCart className="h-4 w-4" />} active={activePathname === "/mydashboard/local/my-requests"}>
              My Requests
            </SideLink>
            <SideLink tour="local-packages" href={`/mydashboard/local/packages${companyQuery}`} icon={<Tag className="h-4 w-4" />} active={activePathname === "/mydashboard/local/packages"}>
              Packages
            </SideLink>
          </div>

          <p className="mb-3 mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">Company</p>
          <div className="space-y-1">
            <SideLink tour="local-company-profile" href={`/mydashboard/local/company-profile${companyQuery}`} icon={<Building2 className="h-4 w-4" />} active={activePathname === "/mydashboard/local/company-profile"}>
              Company Profile
            </SideLink>
            <SideLink tour="local-documents" href={`/mydashboard/local/documents${companyQuery}`} icon={<FileText className="h-4 w-4" />} active={activePathname === "/mydashboard/local/documents"}>
              Verification Documents
            </SideLink>
            <SideLink tour="local-verification" href={`/mydashboard/local/verification-status${companyQuery}`} icon={<ShieldCheck className="h-4 w-4" />} active={activePathname === "/mydashboard/local/verification-status"}>
              Verification Status
            </SideLink>
          </div>

          <div className="mt-auto space-y-2 pt-6 border-t border-slate-200/80 dark:border-white/10">
            <Link
              href="/mydashboard/international-b2b"
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition-all hover:bg-emerald-700 shadow-xs"
            >
              <Globe2 className="h-4 w-4" />
              International B2B Seller
            </Link>
            <Link
              href="/mydashboard/buyer"
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-100 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              Buyer Workspace
            </Link>
            <Link
              href="/"
              className="flex items-center justify-center rounded-xl border border-[#e5e7eb] px-3 py-1.5 text-xs font-semibold text-[#4b5563] transition-all hover:bg-[#f8fafc] dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
            >
              Back to Home
            </Link>
            <DashboardProfileMenu
              triggerClassName="border-[#e5e7eb] bg-white text-[#1f2937] hover:bg-[#f8fafc] dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
            />
          </div>
        </aside>

        <section data-tour="page-content" className="min-w-0 overflow-y-auto pb-20 lg:pb-0">
          <SupplierDashboardTopbar
            companyId={activeCompanyId}
            companyName={companies.find((company) => company.id === activeCompanyId)?.displayName ?? "Supplier account"}
            inboxHref={`/mydashboard/local/leads-inbox${companyQuery}`}
            homeHref={SELLER_MARKETPLACE_HOME_HREF}
          />
          {children}
        </section>
      </div>

      <SupplierMobileBottomNav
        basePath="/mydashboard/local"
        activeCompanyId={activeCompanyId}
        activePathname={activePathname}
        companies={companies}
        trackName="Local Wholesale"
      />

      <LocalSellerDashboardTour />
    </main>
  );
}

function SideLink({
  href,
  icon,
  children,
  active = false,
  tour,
}: {
  href: string;
  icon: ReactNode;
  children: ReactNode;
  active?: boolean;
  /** Anchor id for the guided tour to spotlight this item. */
  tour?: string;
}) {
  return (
    <Link
      href={href}
      data-tour={tour}
      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
        active
          ? "bg-[#2563eb]/10 text-[#2563eb] dark:bg-blue-500/15 dark:text-blue-300"
          : "text-[#4b5563] hover:bg-[#f3f4f6] dark:text-slate-300 dark:hover:bg-white/10"
      }`}
    >
      {icon}
      {children}
    </Link>
  );
}
