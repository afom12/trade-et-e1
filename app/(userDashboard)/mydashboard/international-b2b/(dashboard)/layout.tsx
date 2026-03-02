import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { DashboardProfileMenu } from "@/components/dashboard-profile-menu";
import {
  CircleDollarSign,
  FileText,
  LayoutDashboard,
  ShoppingCart,
  Users,
} from "lucide-react";

export default async function InternationalB2BDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const hasInternationalAccess = await prisma.companyMember.findFirst({
    where: {
      userId: session.user.id,
      status: "ACTIVE",
      company: {
        businessTrack: "international_b2b",
      },
    },
    select: {
      companyId: true,
    },
  });

  if (!hasInternationalAccess) {
    redirect("/mydashboard");
  }

  return (
    <main className="h-screen overflow-hidden bg-[#eceef2] text-[#1f2937] dark:bg-[#0b0f19] dark:text-slate-100">
      <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-white dark:bg-[#101827] lg:grid-cols-[260px_1fr]">
        <aside className="flex h-screen flex-col overflow-y-auto border-r border-[#eef1f5] bg-[#fafbfc] p-5 dark:border-white/10 dark:bg-[#111927]">
          <Link href="/" className="mb-8 flex items-center gap-2 transition-opacity hover:opacity-80">
            <div className="rounded-lg bg-[#dcfce7] p-2 text-[#16a34a] dark:bg-green-500/20 dark:text-green-300">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <p className="text-lg font-bold">B2BDash</p>
          </Link>

          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#6b7280] dark:text-slate-400">Pipeline</p>
          <div className="space-y-1">
            <SideStatic icon={<LayoutDashboard className="h-4 w-4" />}>Overview</SideStatic>
            <SideStatic icon={<FileText className="h-4 w-4" />}>RFQs</SideStatic>
            <SideStatic icon={<ShoppingCart className="h-4 w-4" />}>Trade Leads</SideStatic>
            <SideStatic icon={<Users className="h-4 w-4" />}>Buyers</SideStatic>
            <SideStatic icon={<CircleDollarSign className="h-4 w-4" />}>Settlements</SideStatic>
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
