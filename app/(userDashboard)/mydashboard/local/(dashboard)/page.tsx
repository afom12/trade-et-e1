import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Bell, CheckCircle2, Clock, FileText, Inbox, Package, ShoppingCart, Tag } from "lucide-react";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import { getActiveCompanyMemberUserIds } from "@/lib/company-membership";
import { companyInboxLeadFilter } from "@/lib/lead-routing";

type PageProps = { searchParams?: Promise<{ companyId?: string }> };

export default async function LocalDashboardHomePage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, "local_ecommerce", params?.companyId);

  const [company, listingCounts, newLeadsCount, myRequestsCount, subscription] = await Promise.all([
    prisma.company.findUnique({ where: { id: companyId }, select: { displayName: true } }),
    prisma.localProduct.groupBy({ by: ["status"], where: { companyId, track: "B2B_WHOLESALE" }, _count: true }),
    prisma.lead.count({ where: { ...companyInboxLeadFilter(companyId), status: "NEW" } }),
    (async () => {
      const memberUserIds = await getActiveCompanyMemberUserIds(companyId);
      return prisma.lead.count({ where: { OR: [{ requesterCompanyId: companyId }, { userId: { in: memberUserIds } }] } });
    })(),
    prisma.userSubscription.findFirst({
      where: { companyId, status: { in: ["ACTIVE", "PENDING"] } },
      include: { package: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const activeListings = listingCounts.find((c) => c.status === "APPROVED")?._count ?? 0;
  const pendingListings = listingCounts.find((c) => c.status === "PENDING")?._count ?? 0;

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef1f5] px-5 py-4 dark:border-white/10 md:px-8">
        <div>
          <p className="text-sm text-[#6b7280] dark:text-slate-400">Welcome back</p>
          <h1 className="text-xl font-bold">{company?.displayName ?? "Local B2B Dashboard"}</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={`/mydashboard/local/leads-inbox?companyId=${companyId}`}
            className="relative rounded-full border border-[#e5e7eb] p-2 dark:border-white/10"
          >
            <Bell className="h-4 w-4" />
            {newLeadsCount > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />}
          </Link>
        </div>
      </header>

      <div className="space-y-6 p-5 md:p-8">
        <p className="text-sm text-[#6b7280] dark:text-slate-400">Domestic wholesale inquiries and bulk order pipeline</p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={<Package className="h-4 w-4 text-blue-500" />} title="Active Listings" value={String(activeListings)} sub={`${pendingListings} pending review`} />
          <StatCard icon={<Inbox className="h-4 w-4 text-blue-500" />} title="New Leads" value={String(newLeadsCount)} sub="Waiting for your response" href={`/mydashboard/local/leads-inbox?companyId=${companyId}`} />
          <StatCard icon={<ShoppingCart className="h-4 w-4 text-purple-500" />} title="My Requests" value={String(myRequestsCount)} sub="Sent to other suppliers" href={`/mydashboard/local/my-requests?companyId=${companyId}`} />
          <StatCard
            icon={subscription?.status === "ACTIVE" ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Clock className="h-4 w-4 text-amber-500" />}
            title="Package"
            value={subscription ? subscription.package.name : "None"}
            sub={subscription ? (subscription.status === "PENDING" ? "Pending approval" : "Active") : "Request a package"}
            href={`/mydashboard/local/packages?companyId=${companyId}`}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <QuickLink href={`/mydashboard/local/listings?companyId=${companyId}`} icon={<Package className="h-5 w-5" />} label="Manage Listings" />
          <QuickLink href={`/mydashboard/local/leads-inbox?companyId=${companyId}`} icon={<FileText className="h-5 w-5" />} label="View Leads Inbox" />
          <QuickLink href={`/mydashboard/local/packages?companyId=${companyId}`} icon={<Tag className="h-5 w-5" />} label="Browse Packages" />
        </div>
      </div>
    </>
  );
}

function StatCard({
  icon,
  title,
  value,
  sub,
  href,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  sub: string;
  href?: string;
}) {
  const content = (
    <div className="rounded-2xl border border-[#e8edf3] p-4 transition-colors hover:border-blue-200 dark:border-white/10 dark:hover:border-blue-800">
      <div className="flex items-center gap-2 text-sm text-[#6b7280] dark:text-slate-400">
        {icon}
        {title}
      </div>
      <p className="mt-1 truncate text-2xl font-bold">{value}</p>
      <p className="mt-1 text-xs font-semibold text-[#94a3b8] dark:text-slate-500">{sub}</p>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

function QuickLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-2xl border border-[#e8edf3] p-4 text-sm font-semibold transition-colors hover:border-blue-300 hover:bg-blue-50/50 dark:border-white/10 dark:hover:border-blue-800 dark:hover:bg-blue-950/20"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
        {icon}
      </span>
      {label}
    </Link>
  );
}
