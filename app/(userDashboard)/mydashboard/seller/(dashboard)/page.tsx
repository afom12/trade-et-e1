import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  FileText,
  Inbox,
  Package,
  Plus,
  ShoppingCart,
  Sparkles,
  Tag,
} from "lucide-react";

import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { resolveActiveCompanyId } from "@/lib/resolve-active-company";
import { getActiveCompanyMemberUserIds } from "@/lib/company-membership";
import { companyInboxLeadFilter } from "@/lib/lead-routing";
import { WorkspaceTrackTabs } from "@/features/company-dashboard/components/workspace-track-tabs";
import { effectiveStatus } from "@/lib/new-pkgcontroller/policy";
import { isEthiopiaCountry } from "@/lib/seller-country-markets";
import { verificationReminder } from "@/lib/seller-verification-reminder";
import { VerificationReminderBanner } from "@/features/company-dashboard/components/verification-reminder-banner";

type PageProps = { searchParams?: Promise<{ companyId?: string; tab?: string }> };

type TrackKind = "b2b" | "local";

/** Package Manager marketplaces shown under each dashboard tab. */
const TRACK_MARKETPLACES: Record<TrackKind, string[]> = {
  b2b: ["INTERNATIONAL_B2B", "AFRICA_B2B", "GLOBAL_MARKET"],
  local: ["LOCAL_B2B", "LOCAL_SHOP"],
};

/**
 * The company's current Package Manager (new pkgcontroller) package for a tab:
 * a live ACTIVE subscription first, otherwise the newest PENDING request.
 */
async function loadPackageManagerSubscription(companyId: string, kind: TrackKind) {
  const now = new Date();
  const rows = await prisma.newPkgSubscription.findMany({
    where: {
      companyId,
      status: { in: ["ACTIVE", "PENDING"] },
      marketplaces: { hasSome: TRACK_MARKETPLACES[kind] },
    },
    select: { planName: true, status: true, startDate: true, endDate: true },
    orderBy: { createdAt: "desc" },
  });
  const live = rows.map((row) => ({ ...row, status: effectiveStatus(row, now) }));
  const current = live.find((row) => row.status === "ACTIVE") ?? live.find((row) => row.status === "PENDING");
  return current ? { name: current.planName, status: current.status as "ACTIVE" | "PENDING", endDate: current.endDate } : null;
}

async function loadTrackOverview(companyId: string, kind: TrackKind) {
  // International B2B leads include Africa Trade catalogue inquiries (AND keeps the inbox OR intact).
  const productWhere = kind === "b2b"
    ? { AND: [{ OR: [{ b2bProductId: { not: null } }, { africaProductId: { not: null } }] }] }
    : { localProductId: { not: null } as const };

  const [listingCounts, newLeadsCount, subscription, recentLeads, totalListings] = await Promise.all([
    kind === "b2b"
      ? prisma.b2bProduct.groupBy({ by: ["status"], where: { companyId }, _count: true })
      : prisma.localProduct.groupBy({ by: ["status"], where: { companyId, track: "B2B_WHOLESALE" }, _count: true }),
    prisma.lead.count({ where: { ...companyInboxLeadFilter(companyId), status: "NEW", ...productWhere } }),
    loadPackageManagerSubscription(companyId, kind),
    prisma.lead.findMany({
      where: { ...companyInboxLeadFilter(companyId), ...productWhere },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        itemRequested: true,
        requestedAmount: true,
        status: true,
        createdAt: true,
      },
    }),
    kind === "b2b"
      ? prisma.b2bProduct.count({ where: { companyId } })
      : prisma.localProduct.count({ where: { companyId, track: "B2B_WHOLESALE" } }),
  ]);

  const activeListings = listingCounts.find((c) => c.status === "APPROVED")?._count ?? 0;
  const pendingListings = listingCounts.find((c) => c.status === "PENDING")?._count ?? 0;

  return { activeListings, pendingListings, newLeadsCount, subscription, recentLeads, totalListings };
}

export default async function SellerDashboardOverviewPage({ searchParams }: PageProps) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) redirect("/sign-in");

  const params = await searchParams;
  const companyId = await resolveActiveCompanyId(session.user.id, undefined, params?.companyId);
  const [company, myRequestsCount, intl, local] = await Promise.all([
    prisma.company.findUnique({
      where: { id: companyId },
      select: {
        displayName: true,
        legalName: true,
        countryCode: true,
        status: true,
        verification: { select: { status: true, rejectionReason: true } },
        documents: { select: { type: true } },
      },
    }),
    (async () => {
      const memberUserIds = await getActiveCompanyMemberUserIds(companyId);
      return prisma.lead.count({
        where: { OR: [{ requesterCompanyId: companyId }, { userId: { in: memberUserIds } }] },
      });
    })(),
    loadTrackOverview(companyId, "b2b"),
    loadTrackOverview(companyId, "local"),
  ]);

  const isEth = isEthiopiaCountry(company?.countryCode);
  // Ethiopian sellers work in every marketplace; others only cross-border.
  const allowedTracks: Array<"international" | "local"> = isEth ? ["local", "international"] : ["international"];
  const requestedTab = params?.tab === "local" || params?.tab === "international" ? params.tab : null;
  const defaultTab = requestedTab && allowedTracks.includes(requestedTab) ? requestedTab : isEth ? "local" : "international";

  const isVerified = company?.verification?.status === "APPROVED";
  // While locked, the lock notice (layout) is the one message that matters.
  const reminder = company?.status === "SUSPENDED" ? null : verificationReminder({
    status: company?.verification?.status,
    documentTypes: company?.documents.map((document) => document.type) ?? [],
    rejectionReason: company?.verification?.rejectionReason,
  });
  const companyQuery = `?companyId=${companyId}`;
  const combinedNewLeads = intl.newLeadsCount + local.newLeadsCount;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fafb] via-white to-[#f0fdf4] dark:from-[#0b1120] dark:via-[#101827] dark:to-[#071210]">
      {/* ── Welcome Hero Banner (shared across both tracks) ── */}
      <div className="relative overflow-hidden border-b border-emerald-100/50 dark:border-emerald-900/20">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-emerald-400/[0.07] blur-3xl dark:bg-emerald-500/[0.08]" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-teal-400/[0.05] blur-3xl dark:bg-teal-500/[0.06]" />
        <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-48 -translate-x-1/2 rounded-full bg-green-400/[0.04] blur-2xl dark:bg-green-500/[0.05]" />

        <div className="relative px-4 py-3 sm:px-8 sm:pb-8 sm:pt-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="relative hidden flex-shrink-0 sm:block">
                <div className="flex h-10 w-10 sm:h-14 sm:w-14 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20 ring-2 sm:ring-4 ring-white/80 dark:ring-emerald-950/50">
                  <Building2 className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                {isVerified && (
                  <div className="absolute -bottom-0.5 -right-0.5 sm:-bottom-1 sm:-right-1 flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white dark:ring-[#101827]">
                    <CheckCircle2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {/* Phones: the topbar already names the company. */}
                  <h1 className="text-lg font-extrabold tracking-tight text-[#0f172a] dark:text-white sm:text-2xl">
                    <span className="sm:hidden">Overview</span>
                    <span className="hidden sm:inline">{company?.displayName ?? "Seller Workspace"}</span>
                  </h1>
                  {isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Verified
                    </span>
                  ) : reminder?.title === "Documents under review" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                      <Clock className="h-2.5 w-2.5" /> In Review
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs sm:text-sm text-[#64748b] dark:text-slate-400">
                  <span className="hidden sm:inline">Seller Dashboard &bull; </span>
                  {isEth ? "Local & International" : "International B2B"}
                </p>
              </div>
            </div>

            {/* Phones get the Post card below and the bar's Post/Inbox tabs instead. */}
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href={`/mydashboard/seller/post-product${companyQuery}`}
                className="group inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-2 sm:px-4 sm:py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-500/25 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-500/30 hover:scale-[1.02] active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
                Post Product
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href={`/mydashboard/seller/leads-inbox${companyQuery}`}
                className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-slate-200 bg-white/80 backdrop-blur-sm transition-all hover:bg-white hover:shadow-md dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
              >
                <Bell className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                {combinedNewLeads > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white ring-2 ring-white dark:ring-[#101827]">
                    {combinedNewLeads > 9 ? "9+" : combinedNewLeads}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ── Track content ── */}
      <div className="p-3.5 sm:p-5 md:p-8">
        {/* Verification never blocks selling; this only reminds. */}
        {reminder ? (
          <div className={reminder.tone === "info" ? "mb-4 max-sm:hidden" : "mb-4"}>
            <VerificationReminderBanner reminder={reminder} documentsHref={`/mydashboard/seller/documents${companyQuery}`} />
          </div>
        ) : null}
        <WorkspaceTrackTabs
          defaultTab={defaultTab}
          allowedTracks={allowedTracks}
          internationalContent={
            <TrackOverview
              track="b2b"
              companyQuery={companyQuery}
              myRequestsCount={myRequestsCount}
              data={intl}
            />
          }
          localContent={
            <TrackOverview
              track="local"
              companyQuery={companyQuery}
              myRequestsCount={myRequestsCount}
              data={local}
            />
          }
        />
      </div>
    </div>
  );
}

/* ── Per-track overview content ── */

function TrackOverview({
  track,
  companyQuery,
  myRequestsCount,
  data,
}: {
  track: TrackKind;
  companyQuery: string;
  myRequestsCount: number;
  data: Awaited<ReturnType<typeof loadTrackOverview>>;
}) {
  const { activeListings, pendingListings, newLeadsCount, subscription, recentLeads, totalListings } = data;
  const base = "/mydashboard/seller";
  const tabParam = track === "b2b" ? "international" : "local";

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Phones: the one thing a seller comes here to do, first. */}
      <Link
        href={`${base}/post-product?tab=${tabParam}${companyQuery.replace("?", "&")}`}
        data-tour="seller-post-product"
        className="group flex items-center gap-3 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 px-4 py-3.5 text-white shadow-lg shadow-emerald-700/20 transition active:scale-[0.99] sm:hidden"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
          <Plus className="h-5 w-5 stroke-[2.5]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">Post a new product</span>
          <span className="block truncate text-xs text-emerald-50/90">
            {track === "b2b" ? "Reach export buyers" : "Reach local wholesale buyers"}
          </span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-active:translate-x-0.5" />
      </Link>

      {/* Stat Cards - 3 Focused Performance Metrics */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <StatCard
          icon={<Package className="h-4 w-4" />}
          iconBg="bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
          title="Active Listings"
          value={activeListings}
          sub={`${pendingListings} pending review`}
          href={`${base}/listings?tab=${tabParam}${companyQuery.replace("?", "&")}`}
          accentColor="emerald"
          dataTour="seller-listings"
        />
        <StatCard
          icon={<Inbox className="h-4 w-4" />}
          iconBg="bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400"
          title="New Inquiries"
          value={newLeadsCount}
          sub="Awaiting your response"
          href={`${base}/leads-inbox?tab=${tabParam}${companyQuery.replace("?", "&")}`}
          accentColor="blue"
          pulse={newLeadsCount > 0}
          dataTour="seller-leads-inbox"
        />
        <StatCard
          icon={<ShoppingCart className="h-4 w-4" />}
          iconBg="bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400"
          title="My Requests"
          value={myRequestsCount}
          sub="Sent to suppliers"
          href={`${base}/my-requests${companyQuery}`}
          accentColor="violet"
        />
      </div>

      {/* Main Content Layout - Quick Actions & Package / Inquiries */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-3 min-w-0">
        {/* Quick Actions (Post Product, Listings, Leads Inbox, Packages, Profile) */}
        <div className="space-y-3 lg:col-span-1 min-w-0">
          <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-[#94a3b8] dark:text-slate-500">
            Manage
          </h2>
          <div className="space-y-2 min-w-0">
            <QuickAction
              href={`${base}/post-product?tab=${tabParam}${companyQuery.replace("?", "&")}`}
              icon={<Plus className="h-4 w-4" />}
              iconBg="bg-gradient-to-br from-emerald-500 to-teal-600 text-white"
              label="Post New Product"
              sublabel={track === "b2b" ? "List a product on the B2B export marketplace" : "List a product on the local wholesale marketplace"}
              isPrimary
              className="hidden sm:flex"
              dataTour="seller-post-product"
            />
            {/* Phones: one tappable list; tablets: 2 columns; desktop: 1 column */}
            <div className="grid grid-cols-1 gap-2 min-w-0 sm:grid-cols-2 lg:grid-cols-1">
              <QuickAction
                href={`${base}/listings?tab=${tabParam}${companyQuery.replace("?", "&")}`}
                icon={<Package className="h-4 w-4" />}
                iconBg="bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
                label="Manage Listings"
                sublabel={`${totalListings} total products`}
              />
              <QuickAction
                href={`${base}/leads-inbox?tab=${tabParam}${companyQuery.replace("?", "&")}`}
                icon={<FileText className="h-4 w-4" />}
                iconBg="bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400"
                label="Leads Inbox"
                sublabel={newLeadsCount > 0 ? `${newLeadsCount} new leads` : "No pending leads"}
              />
              <QuickAction
                href={`${base}/packages?tab=${tabParam}${companyQuery.replace("?", "&")}`}
                icon={<Tag className="h-4 w-4" />}
                iconBg="bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400"
                label="Browse Packages"
                sublabel="Upgrade your plan"
              />
              <QuickAction
                href={`${base}/company-profile${companyQuery}`}
                icon={<Building2 className="h-4 w-4" />}
                iconBg="bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
                label="Company Profile"
                sublabel="Edit store info"
                dataTour="seller-company-profile"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Seller Package Showcase & Recent Inquiries */}
        <div className="space-y-4 lg:col-span-2 min-w-0">
          {/* Dedicated "My Package" Membership Showcase */}
          <SellerPackageCard
            subscription={subscription}
            activeListings={activeListings}
            track={track}
            tabParam={tabParam}
            companyQuery={companyQuery}
            base={base}
          />

          {/* Recent Inquiries */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-[#94a3b8] dark:text-slate-500">
                Recent Inquiries
              </h2>
              {recentLeads.length > 0 && (
                <Link
                  href={`${base}/leads-inbox?tab=${tabParam}${companyQuery.replace("?", "&")}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 shrink-0"
                >
                  View all <ArrowUpRight className="h-3 w-3" />
                </Link>
              )}
            </div>

            {recentLeads.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white/50 p-6 sm:p-10 text-center backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.02]">
                <div className="mb-3 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-white/5">
                  <Inbox className="h-5 w-5 sm:h-6 sm:w-6 text-slate-400 dark:text-slate-500" />
                </div>
                <p className="text-sm font-semibold text-[#0f172a] dark:text-white">No inquiries yet</p>
                <p className="mt-1 text-xs text-[#94a3b8] dark:text-slate-500">
                  Leads from buyers will appear here once your products are live.
                </p>
                <Link
                  href={`${base}/post-product?tab=${tabParam}${companyQuery.replace("?", "&")}`}
                  className="mt-3 sm:mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs font-bold text-white transition-all hover:bg-emerald-700"
                >
                  <Plus className="h-3 w-3" /> Post Your First Product
                </Link>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/70 backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.03]">
                {recentLeads.map((lead, idx) => {
                  const statusConfig = leadStatusConfig(lead.status);
                  return (
                    <Link
                      key={lead.id}
                      href={`${base}/leads-inbox?tab=${tabParam}${companyQuery.replace("?", "&")}`}
                      className={`flex items-center justify-between gap-2 sm:gap-3 px-3 py-2.5 sm:px-4 sm:py-3.5 transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.03] active:bg-slate-100/70 dark:active:bg-white/[0.06] min-w-0 ${
                        idx < recentLeads.length - 1 ? "border-b border-slate-100 dark:border-white/5" : ""
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <p className="truncate text-xs sm:text-sm font-semibold text-[#0f172a] dark:text-white min-w-0 flex-1">
                            {lead.itemRequested}
                          </p>
                          {lead.requestedAmount && (
                            <span className="shrink-0 rounded-full bg-slate-100 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-medium text-slate-500 dark:bg-white/5 dark:text-slate-400 max-w-[85px] truncate">
                              {lead.requestedAmount}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] text-[#94a3b8] dark:text-slate-500 min-w-0">
                          <span className="truncate max-w-[90px] sm:max-w-none">{lead.name}</span>
                          <span className="h-0.5 w-0.5 rounded-full bg-slate-300 dark:bg-slate-600 shrink-0" />
                          <Calendar className="h-2.5 w-2.5 shrink-0" />
                          <span className="shrink-0">{new Date(lead.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[10px] font-bold ml-1 ${statusConfig.className}`}>
                        {statusConfig.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SellerPackageCard({
  subscription,
  activeListings,
  track,
  tabParam,
  companyQuery,
  base,
}: {
  subscription: { name: string; status: "ACTIVE" | "PENDING"; endDate: Date | null } | null;
  activeListings: number;
  track: TrackKind;
  tabParam: string;
  companyQuery: string;
  base: string;
}) {
  const isB2B = track === "b2b";
  const isActive = subscription?.status === "ACTIVE";
  const isPending = subscription?.status === "PENDING";

  return (
    <div
      data-tour="seller-packages"
      className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-gradient-to-br from-white via-[#fcfdfe] to-emerald-50/20 p-4 sm:p-5 shadow-sm dark:border-white/10 dark:from-[#0d1527] dark:via-[#0e172a] dark:to-emerald-950/20"
    >
      <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-gradient-to-br from-amber-400/10 to-emerald-400/10 blur-2xl" />

      {/* Header Row */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-white/5">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isActive
                ? "bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-md shadow-amber-500/20"
                : isPending
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                  : "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200"
            }`}
          >
            {isActive ? <Crown className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Seller Membership & Plan
            </span>
            <h3 className="truncate text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              {subscription ? subscription.name : "Free Starter Package"}
            </h3>
          </div>
        </div>

        <div className="self-start sm:self-auto shrink-0">
          {isActive ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Active Plan
            </span>
          ) : isPending ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
              <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" /> Pending Approval
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-white/10 dark:text-slate-300">
              Free Tier
            </span>
          )}
        </div>
      </div>

      {/* Perks / Status Details */}
      <div className="relative py-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="flex items-center gap-2 rounded-xl bg-slate-50/80 px-3 py-2 text-xs font-medium text-slate-700 dark:bg-white/[0.03] dark:text-slate-300">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">
              <strong>{activeListings}</strong> Active Product{activeListings === 1 ? "" : "s"}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50/80 px-3 py-2 text-xs font-medium text-slate-700 dark:bg-white/[0.03] dark:text-slate-300">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">
              {isB2B ? "Global B2B Market Access" : "Local Wholesale Visibility"}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50/80 px-3 py-2 text-xs font-medium text-slate-700 dark:bg-white/[0.03] dark:text-slate-300">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">Direct Buyer Inquiries</span>
          </div>
        </div>

        {subscription?.endDate && isActive && (
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            Valid until {new Date(subscription.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </p>
        )}
      </div>

      {/* CTA Footer */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-white/5">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {isActive
            ? "Need higher listing capacity or prime trade show placement?"
            : "Upgrade your tier to increase product allowances and unlock verified buyer RFQs."}
        </p>
        <Link
          href={`${base}/packages?tab=${tabParam}${companyQuery.replace("?", "&")}`}
          className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition shadow-sm ${
            isActive
              ? "border border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
              : "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-emerald-600/20 hover:from-emerald-700 hover:to-teal-700 hover:shadow-md"
          }`}
        >
          {isActive ? (
            <>
              Manage Package <ArrowRight className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              Upgrade Package <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </Link>
      </div>
    </div>
  );
}

/* ── Sub-components ── */

function StatCard({
  icon,
  iconBg,
  title,
  value,
  sub,
  href,
  accentColor,
  pulse = false,
  isText = false,
  dataTour,
}: {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  value: number | string;
  sub: string;
  href?: string;
  accentColor: string;
  pulse?: boolean;
  isText?: boolean;
  dataTour?: string;
}) {
  const hoverBorder: Record<string, string> = {
    emerald: "hover:border-emerald-200 dark:hover:border-emerald-800/50",
    blue: "hover:border-blue-200 dark:hover:border-blue-800/50",
    violet: "hover:border-violet-200 dark:hover:border-violet-800/50",
    amber: "hover:border-amber-200 dark:hover:border-amber-800/50",
    slate: "hover:border-slate-300 dark:hover:border-slate-700",
  };
  const glowBg: Record<string, string> = {
    emerald: "bg-emerald-400/10 dark:bg-emerald-500/10",
    blue: "bg-blue-400/10 dark:bg-blue-500/10",
    violet: "bg-violet-400/10 dark:bg-violet-500/10",
    amber: "bg-amber-400/10 dark:bg-amber-500/10",
    slate: "bg-slate-400/10 dark:bg-slate-500/10",
  };

  const content = (
    <div
      className={`group relative h-full overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200/80 bg-white/70 p-3 sm:p-4 backdrop-blur-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98] dark:border-white/10 dark:bg-white/[0.03] max-sm:bg-white max-sm:shadow-sm ${hoverBorder[accentColor] ?? ""}`}
    >
      <div className={`pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full blur-xl transition-opacity duration-300 group-hover:opacity-100 opacity-0 ${glowBg[accentColor] ?? ""}`} />

      <div className="relative">
        <div className="flex items-center justify-between">
          <div className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg ${iconBg} transition-transform duration-300 group-hover:scale-110`}>
            {icon}
          </div>
          {pulse && (
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-blue-500" />
            </span>
          )}
        </div>
        {/* Phones: value first, then the label; the sub-line is tablet and up. */}
        <div className="mt-2 flex flex-col-reverse sm:mt-3 sm:flex-col">
          <p className="mt-0.5 text-[11px] font-medium leading-tight text-[#64748b] dark:text-slate-400 sm:mt-0 sm:text-xs sm:text-[#94a3b8] sm:dark:text-slate-500 truncate">{title}</p>
          <p className={`font-bold text-[#0f172a] dark:text-white sm:mt-0.5 ${isText ? "text-sm sm:text-lg truncate" : "text-2xl leading-none sm:leading-normal"}`}>
            {value}
          </p>
        </div>
        <p className="mt-0.5 hidden text-[11px] font-medium text-[#94a3b8] dark:text-slate-500 truncate sm:block">{sub}</p>
      </div>
    </div>
  );

  return href ? (
    <Link href={href} data-tour={dataTour} className="w-full h-full block">
      {content}
    </Link>
  ) : (
    <div data-tour={dataTour} className="w-full h-full">
      {content}
    </div>
  );
}

function QuickAction({
  href,
  icon,
  iconBg,
  label,
  sublabel,
  isPrimary = false,
  className = "flex",
  dataTour,
}: {
  href: string;
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  sublabel: string;
  isPrimary?: boolean;
  /** Display utility; lets a caller hide the action on some breakpoints. */
  className?: string;
  dataTour?: string;
}) {
  return (
    <Link
      href={href}
      data-tour={dataTour}
      className={`group ${className} min-h-14 items-center gap-3 rounded-xl border px-3 py-2.5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md active:bg-slate-50 dark:active:bg-white/[0.05] min-w-0 ${
        isPrimary
          ? "border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 dark:border-emerald-800/30 dark:from-emerald-950/20 dark:to-teal-950/20"
          : "border-slate-200/80 bg-white/60 backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.03]"
      }`}
    >
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconBg} transition-transform duration-300 group-hover:scale-110`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[#0f172a] dark:text-white truncate">{label}</p>
        <p className="text-[11px] text-[#94a3b8] dark:text-slate-500 truncate">{sublabel}</p>
      </div>
      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-300 group-hover:translate-x-0.5 dark:text-slate-500" />
    </Link>
  );
}

function leadStatusConfig(status: string) {
  switch (status) {
    case "NEW":
      return { label: "New", className: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400" };
    case "CONTACTED":
      return { label: "Contacted", className: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400" };
    case "IN_PROGRESS":
      return { label: "In Progress", className: "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-400" };
    case "CONVERTED":
      return { label: "Converted", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400" };
    case "CLOSED":
      return { label: "Closed", className: "bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-400" };
    default:
      return { label: status, className: "bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-400" };
  }
}
