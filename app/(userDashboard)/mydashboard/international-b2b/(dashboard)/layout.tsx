import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { DashboardProfileMenu } from "@/components/dashboard-profile-menu";
import { CompanySwitcher } from "@/components/company-switcher";
import {
  Building2,
  CircleDollarSign,
  FileText,
  LayoutDashboard,
  ShieldCheck,
  ShoppingCart,
  Users,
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
    redirect("/mydashboard");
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

  return (
    <main className="h-screen overflow-hidden bg-[#eceef2] text-[#1f2937] dark:bg-[#0b0f19] dark:text-slate-100">
      <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-white dark:bg-[#101827] lg:grid-cols-[260px_1fr]">
        <aside className="flex h-screen flex-col overflow-y-auto border-r border-[#eef1f5] bg-[#fafbfc] p-5 dark:border-white/10 dark:bg-[#111927]">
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
            <SideLink href={`/mydashboard/international-b2b${companyQuery}`} icon={<LayoutDashboard className="h-4 w-4" />}>
              Overview
            </SideLink>
            <SideLink href={`/mydashboard/international-b2b?tab=rfqs&companyId=${activeCompanyId}`} icon={<FileText className="h-4 w-4" />}>
              RFQs
            </SideLink>
            <SideLink href={`/mydashboard/international-b2b?tab=trade-leads&companyId=${activeCompanyId}`} icon={<ShoppingCart className="h-4 w-4" />}>
              Trade Leads
            </SideLink>
            <SideLink href={`/mydashboard/international-b2b?tab=buyers&companyId=${activeCompanyId}`} icon={<Users className="h-4 w-4" />}>
              Buyers
            </SideLink>
            <SideLink href={`/mydashboard/international-b2b?tab=settlements&companyId=${activeCompanyId}`} icon={<CircleDollarSign className="h-4 w-4" />}>
              Settlements
            </SideLink>
          </div>

          <p className="mb-3 mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">Company</p>
          <div className="space-y-1">
            <SideLink href={`/mydashboard/international-b2b/company-profile${companyQuery}`} icon={<Building2 className="h-4 w-4" />}>
              Company Profile
            </SideLink>
            <SideLink href={`/mydashboard/international-b2b/verification-status${companyQuery}`} icon={<ShieldCheck className="h-4 w-4" />}>
              Verification Status
            </SideLink>
          </div>

          <div className="mt-auto pt-8">
            <DashboardProfileMenu
              triggerClassName="border-[#e5e7eb] bg-white text-[#1f2937] hover:bg-[#f8fafc] dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
            />
          </div>
        </aside>

        <section className="min-w-0 overflow-y-auto">{children}</section>
      </div>
    </main>
  );
}

function SideStatic({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <button className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#4b5563] transition-colors hover:bg-[#f3f4f6] dark:text-slate-300 dark:hover:bg-white/10">
      {icon}
      {children}
    </button>
  );
}

function SideLink({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#4b5563] transition-colors hover:bg-[#f3f4f6] dark:text-slate-300 dark:hover:bg-white/10"
    >
      {icon}
      {children}
    </Link>
  );
}

