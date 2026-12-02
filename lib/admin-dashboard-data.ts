import prisma from "@/lib/prisma";
import { summarizeNewPkgSubscriptions, type NewPkgStats } from "@/lib/admin-package-stats";
import { PUBLIC_READY_COMPANY_WHERE } from "@/lib/company-readiness";
import {
  countByDay,
  dashboardWindow,
  percentChange,
  revenueByCurrency,
  splitWindows,
  type DashboardRange,
} from "@/lib/admin-dashboard-metrics";

/**
 * Everything the admin dashboard home shows, read straight from PostgreSQL.
 * Every figure is a real count or sum; nothing is estimated or sampled.
 */

export type AttentionItem = {
  id: string;
  label: string;
  detail: string;
  count: number;
  href: string;
  tone: "critical" | "warning" | "info";
};

export type Kpi = {
  id: "users" | "companies" | "products" | "leads";
  label: string;
  total: number;
  totalLabel: string;
  /** Created in the selected window. */
  current: number;
  previous: number;
  change: number | null;
  /** Created per day in the selected window, oldest first. */
  daily: number[];
  href: string;
};

export type ActivityItem = {
  id: string;
  kind: "user" | "company" | "product" | "lead" | "package";
  title: string;
  detail: string;
  at: string;
  href: string;
};

export type AdminDashboardData = {
  range: DashboardRange;
  generatedAt: string;
  dayKeys: string[];
  attention: AttentionItem[];
  kpis: Kpi[];
  revenue: {
    byCurrency: Array<{ currency: string; current: number; previous: number; change: number | null }>;
    packageManager: NewPkgStats;
    legacyActiveCount: number;
  };
  productMix: Array<{ id: string; label: string; approved: number; pending: number; href: string }>;
  suppliers: { total: number; verified: number; live: number };
  activity: ActivityItem[];
};

const seriesSince = (since: Date) => ({ where: { createdAt: { gte: since } }, select: { createdAt: true } }) as const;

export async function getAdminDashboardData(range: DashboardRange, now = new Date()): Promise<AdminDashboardData> {
  const window = dashboardWindow(range, now);
  const since = window.previousStart;

  const [
    // ── Work waiting on an admin
    pendingB2b,
    pendingLocal,
    pendingAfrica,
    pendingPackageRequests,
    pendingLegacySubscriptions,
    verificationsInReview,
    demandsToReview,
    newLeads,
    paymentsNeedingReview,
    aviationSubmissions,
    aviationListings,
    towerEnquiries,
    // ── Totals
    totalUsers,
    totalCompanies,
    verifiedCompanies,
    liveCompanies,
    b2bByStatus,
    localByTrackStatus,
    africaByStatus,
    totalLeads,
    // ── Created in the two windows (for trends and daily series)
    userDates,
    companyDates,
    b2bDates,
    localDates,
    africaDates,
    leadDates,
    // ── Revenue and packages
    paidPackages,
    activePackageRows,
    legacyActiveCount,
    // ── Recent activity
    recentUsers,
    recentCompanies,
    recentB2b,
    recentLocal,
    recentLeads,
    recentPackages,
  ] = await Promise.all([
    prisma.b2bProduct.count({ where: { status: "PENDING" } }),
    prisma.localProduct.count({ where: { status: "PENDING" } }),
    prisma.africaProduct.count({ where: { status: "PENDING" } }),
    prisma.newPkgSubscription.count({ where: { status: "PENDING" } }),
    prisma.userSubscription.count({ where: { status: "PENDING" } }),
    prisma.companyVerification.count({ where: { status: { in: ["IN_REVIEW", "ESCALATED"] } } }),
    prisma.buyerDemand.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.lead.count({ where: { status: "NEW" } }),
    prisma.chapaPaymentIntent.count({ where: { status: "NEEDS_REVIEW" } }),
    prisma.aviationSubmission.count({ where: { status: "PENDING" } }),
    prisma.aviationListing.count({ where: { status: "PENDING" } }),
    prisma.towerInvestorEnquiry.count({ where: { status: "NEW" } }),

    prisma.user.count(),
    prisma.company.count(),
    prisma.company.count({ where: { status: "VERIFIED" } }),
    prisma.company.count({ where: PUBLIC_READY_COMPANY_WHERE }),
    prisma.b2bProduct.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.localProduct.groupBy({ by: ["track", "status"], _count: { _all: true } }),
    prisma.africaProduct.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.lead.count(),

    prisma.user.findMany(seriesSince(since)),
    prisma.company.findMany(seriesSince(since)),
    prisma.b2bProduct.findMany(seriesSince(since)),
    prisma.localProduct.findMany(seriesSince(since)),
    prisma.africaProduct.findMany(seriesSince(since)),
    prisma.lead.findMany(seriesSince(since)),

    prisma.newPkgSubscription.findMany({
      where: { paidAt: { gte: since }, paymentVoidedAt: null },
      select: { paidAt: true, paidAmount: true, price: true, currency: true },
    }),
    prisma.newPkgSubscription.findMany({
      where: {
        OR: [
          { status: "ACTIVE", OR: [{ endDate: null }, { endDate: { gt: now } }] },
          { status: "PENDING", paymentMethod: "MANUAL" },
        ],
      },
      select: {
        status: true,
        startDate: true,
        endDate: true,
        marketplaces: true,
        paymentMethod: true,
        price: true,
        paidAmount: true,
        currency: true,
        paymentVoidedAt: true,
      },
    }),
    prisma.userSubscription.count({ where: { status: "ACTIVE" } }),

    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, name: true, email: true, createdAt: true } }),
    prisma.company.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, displayName: true, status: true, city: true, createdAt: true },
    }),
    prisma.b2bProduct.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, productName: true, status: true, createdAt: true, company: { select: { displayName: true } } },
    }),
    prisma.localProduct.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, title: true, status: true, createdAt: true, sellerCompany: true },
    }),
    prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, name: true, itemRequested: true, createdAt: true } }),
    prisma.newPkgSubscription.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, planName: true, status: true, createdAt: true, company: { select: { displayName: true } } },
    }),
  ]);

  // ── Attention queue: only items with something waiting are shown.
  const pendingProducts = pendingB2b + pendingLocal + pendingAfrica;
  const attention: AttentionItem[] = [
    {
      id: "payments",
      label: "Payments need review",
      detail: "Paid by Chapa, but the package could not be activated",
      count: paymentsNeedingReview,
      href: "/dashboard/payments?status=NEEDS_REVIEW",
      tone: "critical" as const,
    },
    {
      id: "products",
      label: "Products to moderate",
      detail: `${pendingB2b} B2B · ${pendingLocal} Local · ${pendingAfrica} Africa`,
      count: pendingProducts,
      href: "/dashboard/products",
      tone: "warning" as const,
    },
    {
      id: "packages",
      label: "Package requests",
      detail: "Bank transfers and free requests waiting for approval",
      count: pendingPackageRequests,
      href: "/dashboard/package-manager?tab=requests",
      tone: "warning" as const,
    },
    {
      id: "legacy-subscriptions",
      label: "Subscription requests",
      detail: "Service package subscriptions waiting for approval",
      count: pendingLegacySubscriptions,
      href: "/dashboard/packages",
      tone: "warning" as const,
    },
    {
      id: "verifications",
      label: "Company verifications",
      detail: "Submitted or escalated for review",
      count: verificationsInReview,
      href: "/dashboard/company-verifications",
      tone: "warning" as const,
    },
    {
      id: "demands",
      label: "Buyer demands to review",
      detail: "Waiting for approval before suppliers see them",
      count: demandsToReview,
      href: "/dashboard/demands",
      tone: "info" as const,
    },
    {
      id: "leads",
      label: "New leads",
      detail: "Not contacted yet",
      count: newLeads,
      href: "/dashboard/leads",
      tone: "info" as const,
    },
    {
      id: "aviation",
      label: "Aviation submissions",
      detail: `${aviationSubmissions} enquiries · ${aviationListings} listings pending`,
      count: aviationSubmissions + aviationListings,
      href: "/dashboard/aviation",
      tone: "info" as const,
    },
    {
      id: "tower",
      label: "Tower investor enquiries",
      detail: "New and not reviewed yet",
      count: towerEnquiries,
      href: "/dashboard/tower-investors",
      tone: "info" as const,
    },
  ].filter((item) => item.count > 0);

  // ── KPIs
  const productDates = [...b2bDates, ...localDates, ...africaDates].map((r) => r.createdAt);
  const approvedOf = (rows: Array<{ status: string; _count: { _all: number } }>) =>
    rows.filter((r) => r.status === "APPROVED").reduce((sum, r) => sum + r._count._all, 0);
  const pendingOf = (rows: Array<{ status: string; _count: { _all: number } }>) =>
    rows.filter((r) => r.status === "PENDING").reduce((sum, r) => sum + r._count._all, 0);
  const localWholesale = localByTrackStatus.filter((r) => r.track === "B2B_WHOLESALE");
  const localRetail = localByTrackStatus.filter((r) => r.track === "B2C_RETAIL");
  const liveProducts = approvedOf(b2bByStatus) + approvedOf(localByTrackStatus) + approvedOf(africaByStatus);

  const kpi = (
    id: Kpi["id"],
    label: string,
    dates: Date[],
    total: number,
    totalLabel: string,
    href: string,
  ): Kpi => {
    const { current, previous } = splitWindows(dates, window);
    return {
      id,
      label,
      total,
      totalLabel,
      current,
      previous,
      change: percentChange(current, previous),
      daily: countByDay(dates, window.dayKeys),
      href,
    };
  };

  const kpis: Kpi[] = [
    kpi("users", "New users", userDates.map((r) => r.createdAt), totalUsers, "total accounts", "/dashboard/users"),
    kpi("companies", "New companies", companyDates.map((r) => r.createdAt), totalCompanies, "companies in total", "/dashboard/suppliers"),
    kpi("products", "New listings", productDates, liveProducts, "live listings", "/dashboard/products"),
    kpi("leads", "New leads", leadDates.map((r) => r.createdAt), totalLeads, "leads in total", "/dashboard/leads"),
  ];

  // ── Revenue
  const paidRows = paidPackages
    .filter((row): row is typeof row & { paidAt: Date } => row.paidAt !== null)
    .map((row) => ({ paidAt: row.paidAt, amount: Number(row.paidAmount ?? row.price), currency: row.currency }));

  // ── Recent activity, newest first
  const activity: ActivityItem[] = [
    ...recentUsers.map((u) => ({
      id: `user-${u.id}`,
      kind: "user" as const,
      title: u.name || u.email,
      detail: "Signed up",
      at: u.createdAt.toISOString(),
      href: `/dashboard/users?q=${encodeURIComponent(u.email)}`,
    })),
    ...recentCompanies.map((c) => ({
      id: `company-${c.id}`,
      kind: "company" as const,
      title: c.displayName,
      detail: `Company created${c.city ? ` · ${c.city}` : ""}`,
      at: c.createdAt.toISOString(),
      href: `/dashboard/suppliers/${c.id}`,
    })),
    ...recentB2b.map((p) => ({
      id: `b2b-${p.id}`,
      kind: "product" as const,
      title: p.productName,
      detail: `B2B listing · ${p.status.toLowerCase()}${p.company?.displayName ? ` · ${p.company.displayName}` : ""}`,
      at: p.createdAt.toISOString(),
      href: "/dashboard/products",
    })),
    ...recentLocal.map((p) => ({
      id: `local-${p.id}`,
      kind: "product" as const,
      title: p.title,
      detail: `Local listing · ${p.status.toLowerCase()}${p.sellerCompany ? ` · ${p.sellerCompany}` : ""}`,
      at: p.createdAt.toISOString(),
      href: "/dashboard/products",
    })),
    ...recentLeads.map((l) => ({
      id: `lead-${l.id}`,
      kind: "lead" as const,
      title: l.name,
      detail: `Lead · ${l.itemRequested}`,
      at: l.createdAt.toISOString(),
      href: `/dashboard/leads?q=${encodeURIComponent(l.name)}`,
    })),
    ...recentPackages.map((s) => ({
      id: `package-${s.id}`,
      kind: "package" as const,
      title: s.company.displayName,
      detail: `${s.planName} · ${s.status.toLowerCase()}`,
      at: s.createdAt.toISOString(),
      href: "/dashboard/package-manager?tab=requests",
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 10);

  return {
    range,
    generatedAt: now.toISOString(),
    dayKeys: window.dayKeys,
    attention,
    kpis,
    revenue: {
      byCurrency: revenueByCurrency(paidRows, window).map((r) => ({ ...r, change: percentChange(r.current, r.previous) })),
      packageManager: summarizeNewPkgSubscriptions(activePackageRows, now),
      legacyActiveCount,
    },
    productMix: [
      { id: "b2b", label: "International B2B", approved: approvedOf(b2bByStatus), pending: pendingOf(b2bByStatus), href: "/dashboard/products" },
      { id: "local-b2b", label: "Local B2B wholesale", approved: approvedOf(localWholesale), pending: pendingOf(localWholesale), href: "/dashboard/products" },
      { id: "local-b2c", label: "Local retail", approved: approvedOf(localRetail), pending: pendingOf(localRetail), href: "/dashboard/products" },
      { id: "africa", label: "Africa marketplace", approved: approvedOf(africaByStatus), pending: pendingOf(africaByStatus), href: "/dashboard/products" },
    ],
    suppliers: { total: totalCompanies, verified: verifiedCompanies, live: liveCompanies },
    activity,
  };
}
