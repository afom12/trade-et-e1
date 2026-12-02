import Link from "next/link";
import { CircleAlert, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import prisma from "@/lib/prisma";
import { cn } from "@/lib/utils";
import {
  directoryOrderBy,
  directoryQuery,
  directoryWhere,
  parseDirectoryParams,
  VERIFICATION_STATUSES,
  type DirectoryFilters,
  type DirectoryStatus,
} from "@/lib/company-verification-directory";
import { VerificationFilters } from "./_components/verification-filters";
import { VerificationTable, type VerificationRow } from "./_components/verification-table";
import { STATUS_META } from "./_components/status-meta";

export const dynamic = "force-dynamic";
export const metadata = { title: "Company Verification | TradeEthiopia Admin" };

type PageProps = { searchParams?: Promise<Record<string, string | string[] | undefined>> };

export default async function CompanyVerificationsPage({ searchParams }: PageProps) {
  const filters = parseDirectoryParams((await searchParams) ?? {});

  let data: Awaited<ReturnType<typeof loadDirectory>>;
  try {
    data = await loadDirectory(filters);
  } catch (error) {
    console.error("Company verification directory failed:", error);
    return (
      <PageShell>
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-amber-300/80 bg-amber-50 p-5 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
            The verification list could not be loaded because the database did not answer in time.
          </p>
          <Button asChild variant="outline">
            <Link href={`/dashboard/company-verifications${directoryQuery(filters, { page: filters.page })}`}>Try again</Link>
          </Button>
        </div>
      </PageShell>
    );
  }

  const { rows, matching, stats } = data;
  const totalPages = Math.max(1, Math.ceil(matching / filters.perPage));
  const page = Math.min(filters.page, totalPages);

  return (
    <PageShell>
      {/* ── Pipeline: global counts; each card filters the list ── */}
      <section aria-label="Verification pipeline" className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {VERIFICATION_STATUSES.map((status) => {
          const meta = STATUS_META[status];
          const selected = filters.statuses.length === 1 && filters.statuses[0] === status;
          return (
            <Link
              key={status}
              href={`/dashboard/company-verifications${directoryQuery(filters, { statuses: selected ? [] : [status] })}`}
              scroll={false}
              aria-pressed={selected}
              className={cn(
                "rounded-2xl border bg-white p-4 shadow-2xs transition hover:shadow-md dark:bg-slate-900",
                selected ? "border-[#0b4627] ring-2 ring-[#0b4627]/20" : "border-slate-200/80 dark:border-slate-800",
              )}
            >
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <meta.icon className={cn("h-3.5 w-3.5", meta.iconClass)} aria-hidden="true" />
                {meta.label}
              </p>
              <p className="mt-1.5 text-2xl font-black text-slate-900 dark:text-white">{stats.byStatus[status].toLocaleString()}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{meta.hint}</p>
            </Link>
          );
        })}
        <Link
          href={`/dashboard/company-verifications${directoryQuery(filters, { lock: filters.lock === "locked" ? "" : "locked" })}`}
          scroll={false}
          aria-pressed={filters.lock === "locked"}
          className={cn(
            "rounded-2xl border bg-white p-4 shadow-2xs transition hover:shadow-md dark:bg-slate-900",
            filters.lock === "locked" ? "border-[#0b4627] ring-2 ring-[#0b4627]/20" : "border-slate-200/80 dark:border-slate-800",
          )}
        >
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Lock className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
            Locked
          </p>
          <p className="mt-1.5 text-2xl font-black text-slate-900 dark:text-white">{stats.locked.toLocaleString()}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Hidden from the marketplace</p>
        </Link>
      </section>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {stats.total.toLocaleString()} companies · {stats.withDocuments.toLocaleString()} have uploaded documents ·{" "}
        {stats.tracks.international_b2b.toLocaleString()} International B2B · {stats.tracks.local_ecommerce.toLocaleString()} Local
        {stats.tracks.global > 0 ? ` · ${stats.tracks.global.toLocaleString()} Global` : ""}
      </p>

      {/* ── Directory ── */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <VerificationFilters filters={filters} />
        <VerificationTable rows={rows} filters={filters} matching={matching} page={page} totalPages={totalPages} />
      </section>
    </PageShell>
  );
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full min-w-0 space-y-4 pb-6">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0b4627] dark:text-emerald-400">Marketplace</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 dark:text-white">Company verification</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Review submissions, decide in bulk, and keep only trusted suppliers visible.
        </p>
      </header>
      {children}
    </div>
  );
}

async function loadDirectory(filters: DirectoryFilters) {
  const where = directoryWhere(filters);
  const [companies, matching, statusGroups, total, locked, withDocuments, trackGroups] = await Promise.all([
    prisma.company.findMany({
      where,
      orderBy: directoryOrderBy(filters),
      skip: (filters.page - 1) * filters.perPage,
      take: filters.perPage,
      select: {
        id: true,
        legalName: true,
        displayName: true,
        email: true,
        businessTrack: true,
        createdAt: true,
        city: true,
        countryCode: true,
        status: true,
        suspensionReason: true,
        _count: { select: { documents: true } },
        verification: {
          select: {
            status: true,
            riskScore: true,
            submittedAt: true,
            reviewedAt: true,
            reviewedBy: { select: { name: true } },
          },
        },
      },
    }),
    prisma.company.count({ where }),
    prisma.companyVerification.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.company.count(),
    prisma.company.count({ where: { status: "SUSPENDED" } }),
    prisma.company.count({ where: { documents: { some: {} } } }),
    prisma.company.groupBy({ by: ["businessTrack"], _count: { _all: true } }),
  ]);

  const byStatus = Object.fromEntries(VERIFICATION_STATUSES.map((s) => [s, 0])) as Record<DirectoryStatus, number>;
  let withRecord = 0;
  for (const group of statusGroups) {
    byStatus[group.status as DirectoryStatus] += group._count._all;
    withRecord += group._count._all;
  }
  // Companies without a verification record count as not submitted.
  byStatus.NOT_SUBMITTED += Math.max(0, total - withRecord);

  const tracks = { international_b2b: 0, local_ecommerce: 0, global: 0 };
  for (const group of trackGroups) tracks[group.businessTrack] = group._count._all;

  const rows: VerificationRow[] = companies.map((c) => ({
    id: c.id,
    name: c.displayName || c.legalName,
    legalName: c.legalName,
    email: c.email,
    track: c.businessTrack,
    location: [c.city, c.countryCode].filter(Boolean).join(", "),
    documents: c._count.documents,
    status: (c.verification?.status ?? "NOT_SUBMITTED") as DirectoryStatus,
    locked: c.status === "SUSPENDED",
    lockReason: c.suspensionReason,
    riskScore: c.verification?.riskScore != null ? Number(c.verification.riskScore) : null,
    submittedAt: (c.verification?.submittedAt ?? c.createdAt).toISOString(),
    submitted: Boolean(c.verification?.submittedAt),
    reviewer: c.verification?.reviewedBy?.name ?? null,
  }));

  return { rows, matching, stats: { byStatus, total, locked, withDocuments, tracks } };
}
