import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { DashboardProfileMenu } from "@/components/dashboard-profile-menu";
import { CompanySwitcher } from "@/components/company-switcher";
import { InternationalB2BDashboardTour } from "@/features/onboarding/components/dashboard-tours";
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

type B2BDashboardLayoutProps = {
  children: ReactNode;
  params?: Promise<Record<string, string>>;
  searchParams?: Promise<{ companyId?: string }>;
};

export default async function InternationalB2BDashboardLayout({
  children,
}: B2BDashboardLayoutProps) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  // Fetch ALL international_b2b companies this user belongs to
  const memberships = await prisma.companyMember.findMany({
    where: {
      userId: session.user.id,
      status: "ACTIVE",
      company: {
        businessTrack: "international_b2b",
      },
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
          <Link href="/" className="mb-5 flex items-center gap-2 transition-opacity hover:opacity-80">
            <div className="rounded-lg bg-[#dcfce7] p-2 text-[#16a34a] dark:bg-green-500/20 dark:text-green-300">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <p className="text-lg font-bold">B2BDash</p>
          </Link>

          {/* Company Switcher */}
          <div className="mb-6">
            <CompanySwitcher
              companies={companies}
              activeCompanyId={activeCompanyId}
              basePath="/mydashboard/international-b2b"
            />
          </div>

          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">Pipeline</p>
          <div className="space-y-1">
            <SideLink href={`/mydashboard/international-b2b${companyQuery}`} icon={<LayoutDashboard className="h-4 w-4" />} active={activePathname === "/mydashboard/international-b2b"}>
              Overview
            </SideLink>
          </div>

          <p className="mb-3 mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">Trade (B2B)</p>
          <div className="space-y-1">
            <SideLink tour="international-b2b-post-product" href={`/mydashboard/international-b2b/post-product${companyQuery}`} icon={<PenLine className="h-4 w-4" />} active={activePathname === "/mydashboard/international-b2b/post-product"}>
              Post Product
            </SideLink>
            <SideLink tour="international-b2b-listings" href={`/mydashboard/international-b2b/listings${companyQuery}`} icon={<Package className="h-4 w-4" />} active={activePathname === "/mydashboard/international-b2b/listings"}>
              My Listings
            </SideLink>
            <SideLink tour="international-b2b-leads-inbox" href={`/mydashboard/international-b2b/leads-inbox${companyQuery}`} icon={<Inbox className="h-4 w-4" />} active={activePathname === "/mydashboard/international-b2b/leads-inbox"}>
              Leads Inbox
            </SideLink>
            <SideLink href={`/mydashboard/international-b2b/my-requests${companyQuery}`} icon={<ShoppingCart className="h-4 w-4" />} active={activePathname === "/mydashboard/international-b2b/my-requests"}>
              My Requests
            </SideLink>
            <SideLink tour="international-b2b-packages" href={`/mydashboard/international-b2b/packages${companyQuery}`} icon={<Tag className="h-4 w-4" />} active={activePathname === "/mydashboard/international-b2b/packages"}>
              Packages
            </SideLink>
          </div>

          <p className="mb-3 mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">Company</p>
          <div className="space-y-1">
            <SideLink tour="international-b2b-company-profile" href={`/mydashboard/international-b2b/company-profile${companyQuery}`} icon={<Building2 className="h-4 w-4" />} active={activePathname === "/mydashboard/international-b2b/company-profile"}>
              Company Profile
            </SideLink>
            <SideLink tour="international-b2b-documents" href={`/mydashboard/international-b2b/documents${companyQuery}`} icon={<FileText className="h-4 w-4" />} active={activePathname === "/mydashboard/international-b2b/documents"}>
              Verification Documents
            </SideLink>
            <SideLink tour="international-b2b-verification" href={`/mydashboard/international-b2b/verification-status${companyQuery}`} icon={<ShieldCheck className="h-4 w-4" />} active={activePathname === "/mydashboard/international-b2b/verification-status"}>
              Verification Status
            </SideLink>
          </div>

          <div className="mt-auto space-y-2 pt-8">
            <Link
              href="/marketplace/b2b?audience=SELLER"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#16a34a] px-3 py-2 text-xs font-bold text-white transition-all hover:bg-[#15803d]"
            >
              <Globe2 className="h-4 w-4" />
              International B2B Marketplace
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
            inboxHref={`/mydashboard/international-b2b/leads-inbox${companyQuery}`}
            homeHref={SELLER_MARKETPLACE_HOME_HREF}
          />
          {children}
        </section>
      </div>

      <SupplierMobileBottomNav
        basePath="/mydashboard/international-b2b"
        activeCompanyId={activeCompanyId}
        activePathname={activePathname}
        companies={companies}
        trackName="International B2B"
      />

      <InternationalB2BDashboardTour />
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
          ? "bg-[#16a34a]/10 text-[#16a34a] dark:bg-green-500/15 dark:text-green-300"
          : "text-[#4b5563] hover:bg-[#f3f4f6] dark:text-slate-300 dark:hover:bg-white/10"
      }`}
    >
      {icon}
      {children}
    </Link>
  );
}
