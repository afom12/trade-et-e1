import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, Building2, CircleAlert, CircleCheck, Clock3, FileText } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { CompanyVerificationSearchControls } from "./_components/company-verification-search-controls";

type VerificationStatus = "NOT_SUBMITTED" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "ESCALATED";
type SortKey = "company" | "track" | "documents" | "status" | "submitted";
type SortDirection = "asc" | "desc";
type CompanyVerificationsPageProps = {
  searchParams?: Promise<{
    page?: string;
    sort?: string;
    dir?: string;
    q?: string;
  }>;
};

const STATUS_ORDER: VerificationStatus[] = ["IN_REVIEW", "ESCALATED", "APPROVED", "REJECTED", "NOT_SUBMITTED"];
const COMPANIES_PER_PAGE = 20;

export default async function CompanyVerificationsPage({ searchParams }: CompanyVerificationsPageProps) {
  const params = await searchParams;
  const q = (params?.q ?? "").trim();
  const sort = parseSort(params?.sort);
  const dir = parseDirection(params?.dir);
  const requestedPage = Number(params?.page ?? "1");
  const currentPage = Number.isFinite(requestedPage) && requestedPage > 0 ? Math.floor(requestedPage) : 1;
  const skip = (currentPage - 1) * COMPANIES_PER_PAGE;

  const where = q
    ? {
        OR: [{ legalName: { contains: q, mode: "insensitive" as const } }, { displayName: { contains: q, mode: "insensitive" as const } }],
      }
    : {};

  const companyData = await getCompanyVerificationPageData({ where, sort, dir, skip });
  if (!companyData.ok) {
    return <DatabaseUnavailableState />;
  }

  const { companies, totalCompanies } = companyData;

  const totalPages = Math.max(1, Math.ceil(totalCompanies / COMPANIES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const start = totalCompanies === 0 ? 0 : (safePage - 1) * COMPANIES_PER_PAGE + 1;
  const end = Math.min(safePage * COMPANIES_PER_PAGE, totalCompanies);

  const rows = companies.map((company) => ({
    ...company,
    status: (company.verification?.status ?? "NOT_SUBMITTED") as VerificationStatus,
  }));

  const totalOnPage = rows.length;
  const inReviewCount = rows.filter((row) => row.status === "IN_REVIEW").length;
  const escalatedCount = rows.filter((row) => row.status === "ESCALATED").length;
  const approvedCount = rows.filter((row) => row.status === "APPROVED").length;
  const docCoverage = rows.filter((row) => row._count.documents > 0).length;

  return (
    <>
      <header className="border-b border-slate-300/70 px-4 py-5 dark:border-white/10 md:px-8">
        <h1 className="text-3xl font-bold tracking-tight">Company Verification</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Review onboarding submissions and keep trusted suppliers visible.</p>
      </header>

      <div className="space-y-4 p-4 md:p-6">
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <StatsCard icon={<Building2 className="h-4 w-4" />} label="Companies" value={String(totalCompanies)} helper="In verification pipeline" />
          <StatsCard icon={<Clock3 className="h-4 w-4" />} label="In Review" value={String(inReviewCount)} helper="Needs decision" />
          <StatsCard icon={<CircleAlert className="h-4 w-4" />} label="Escalated" value={String(escalatedCount)} helper="High-risk submissions" />
          <StatsCard icon={<CircleCheck className="h-4 w-4" />} label="Approved" value={String(approvedCount)} helper="Verified companies" />
          <StatsCard icon={<FileText className="h-4 w-4" />} label="With Documents" value={`${docCoverage}`} helper="At least one uploaded file" />
        </section>

        <section className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
          <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
            <CardHeader className="border-b border-slate-300/70 dark:border-white/10">
              <CardTitle>Verification Queue Health</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              {STATUS_ORDER.map((status) => {
                const count = rows.filter((row) => row.status === status).length;
                const ratio = totalOnPage > 0 ? Math.round((count / totalOnPage) * 100) : 0;
                return (
                  <div key={status}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <div className="inline-flex items-center gap-2">
                        <span className={statusDot(status)} />
                        <span>{status.replaceAll("_", " ")}</span>
                      </div>
                      <span className="font-semibold">
                        {count} ({ratio}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10">
                      <div className={`h-2 rounded-full ${statusBar(status)}`} style={{ width: `${ratio}%` }} />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
            <CardHeader className="border-b border-slate-300/70 dark:border-white/10">
              <CardTitle>Track Distribution</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-5 text-sm">
              <TrackRow
                count={rows.filter((row) => row.businessTrack === "local_ecommerce").length}
                label="Local Ecommerce"
                total={totalOnPage}
              />
              <TrackRow
                count={rows.filter((row) => row.businessTrack === "international_b2b").length}
                label="International B2B"
                total={totalOnPage}
              />
              <TrackRow count={rows.filter((row) => row.businessTrack === "global").length} label="Global" total={totalOnPage} />
            </CardContent>
          </Card>
        </section>

        <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
          <CardHeader className="space-y-3 border-b border-slate-300/70 dark:border-white/10">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <CardTitle>Verification Directory</CardTitle>
              <div className="ml-auto flex w-full max-w-sm flex-col items-end gap-1">
                <CompanyVerificationSearchControls dir={dir} initialQuery={q} sort={sort} />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Showing {start}-{end} of {totalCompanies}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortHead className="pl-6" currentDir={dir} currentSort={sort} label="Company" query={q} sortKey="company" />
                  <SortHead currentDir={dir} currentSort={sort} label="Track" query={q} sortKey="track" />
                  <TableHead>Location</TableHead>
                  <SortHead currentDir={dir} currentSort={sort} label="Documents" query={q} sortKey="documents" />
                  <SortHead currentDir={dir} currentSort={sort} label="Status" query={q} sortKey="status" />
                  <TableHead>Risk Score</TableHead>
                  <SortHead currentDir={dir} currentSort={sort} label="Submitted" query={q} sortKey="submitted" />
                  <TableHead>Reviewer</TableHead>
                  <TableHead className="pr-6">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length > 0 ? (
                  rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="pl-6">
                        <p className="font-medium">{row.displayName || row.legalName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{row.legalName}</p>
                      </TableCell>
                      <TableCell>{formatTrack(row.businessTrack)}</TableCell>
                      <TableCell>
                        {row.city ?? "N/A"}, {row.countryCode}
                      </TableCell>
                      <TableCell>{row._count.documents}</TableCell>
                      <TableCell>
                        <span className={statusBadge(row.status)}>{row.status.replaceAll("_", " ")}</span>
                      </TableCell>
                      <TableCell>{row.verification?.riskScore ? Number(row.verification.riskScore).toFixed(2) : "N/A"}</TableCell>
                      <TableCell>{formatDate(row.verification?.submittedAt ?? row.createdAt)}</TableCell>
                      <TableCell>{row.verification?.reviewedBy?.name ?? "Unassigned"}</TableCell>
                      <TableCell className="pr-6">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/dashboard/company-verifications/${row.id}`}>Review</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell className="px-6 py-8 text-center text-slate-500 dark:text-slate-400" colSpan={9}>
                      No companies found yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-300/70 px-6 py-4 dark:border-white/10">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Page {safePage} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <PaginationLink disabled={safePage <= 1} href={buildPageHref(Math.max(1, safePage - 1), sort, dir, q)}>
                  Previous
                </PaginationLink>
                <PaginationLink disabled={safePage >= totalPages} href={buildPageHref(Math.min(totalPages, safePage + 1), sort, dir, q)}>
                  Next
                </PaginationLink>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

async function getCompanyVerificationPageData({
  where,
  sort,
  dir,
  skip,
}: {
  where: Prisma.CompanyWhereInput;
  sort: SortKey;
  dir: SortDirection;
  skip: number;
}) {
  try {
    const [companies, totalCompanies] = await Promise.all([
      prisma.company.findMany({
        where,
        orderBy: getOrderBy(sort, dir),
        skip,
        take: COMPANIES_PER_PAGE,
        select: {
          id: true,
          legalName: true,
          displayName: true,
          businessTrack: true,
          createdAt: true,
          city: true,
          countryCode: true,
          _count: {
            select: {
              documents: true,
            },
          },
          verification: {
            select: {
              status: true,
              riskScore: true,
              submittedAt: true,
              updatedAt: true,
              reviewedBy: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      }),
      prisma.company.count({ where }),
    ]);

    return { ok: true as const, companies, totalCompanies };
  } catch (error) {
    if (isDatabaseUnavailableError(error)) {
      console.error("Company verification database is unavailable:", error);
      return { ok: false as const };
    }

    throw error;
  }
}

function isDatabaseUnavailableError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P1001"
  );
}

function DatabaseUnavailableState() {
  return (
    <>
      <header className="border-b border-slate-300/70 px-4 py-5 dark:border-white/10 md:px-8">
        <h1 className="text-3xl font-bold tracking-tight">Company Verification</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Review onboarding submissions and keep trusted suppliers visible.</p>
      </header>

      <div className="p-4 md:p-6">
        <Card className="border-amber-300/80 bg-amber-50 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CircleAlert className="h-5 w-5" />
              Database connection unavailable
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p>
              Company verification data cannot be loaded because the application cannot reach the configured database server.
            </p>
            <Button asChild variant="outline">
              <Link href="/dashboard/company-verifications">Retry</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function parseSort(sort: string | undefined): SortKey {
  if (sort === "company" || sort === "track" || sort === "documents" || sort === "status" || sort === "submitted") {
    return sort;
  }
  return "submitted";
}

function parseDirection(direction: string | undefined): SortDirection {
  return direction === "asc" || direction === "desc" ? direction : "desc";
}

function getOrderBy(sort: SortKey, dir: SortDirection) {
  if (sort === "company") return { legalName: dir };
  if (sort === "track") return { businessTrack: dir };
  if (sort === "documents") return { documents: { _count: dir } };
  if (sort === "status") return { verification: { status: dir } };
  return [{ verification: { submittedAt: dir } }, { createdAt: "desc" as const }];
}

function buildPageHref(page: number, sort: SortKey, dir: SortDirection, query?: string) {
  const params = new URLSearchParams({
    page: String(page),
    sort,
    dir,
  });
  if (query) params.set("q", query);
  return `/dashboard/company-verifications?${params.toString()}`;
}

function StatsCard({
  icon,
  label,
  value,
  helper,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</CardTitle>
        <span className="rounded-md bg-violet-100 p-1.5 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">{icon}</span>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">{value}</div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{helper}</p>
      </CardContent>
    </Card>
  );
}

function TrackRow({ label, count, total }: { label: string; count: number; total: number }) {
  const ratio = total > 0 ? Math.round((count / total) * 100) : 0;

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span>{label}</span>
        <span className="font-semibold">
          {count} ({ratio}%)
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10">
        <div className="h-1.5 rounded-full bg-violet-500" style={{ width: `${ratio}%` }} />
      </div>
    </div>
  );
}

function SortHead({
  label,
  sortKey,
  currentSort,
  currentDir,
  query,
  className,
}: {
  label: string;
  sortKey: SortKey;
  currentSort: SortKey;
  currentDir: SortDirection;
  query: string;
  className?: string;
}) {
  const isActive = currentSort === sortKey;
  const nextDir: SortDirection = isActive && currentDir === "asc" ? "desc" : "asc";
  const href = buildPageHref(1, sortKey, nextDir, query);

  return (
    <TableHead className={className}>
      <Link className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100" href={href} scroll={false}>
        {label}
        {!isActive ? <ArrowUpDown className="h-3.5 w-3.5" /> : currentDir === "asc" ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />}
      </Link>
    </TableHead>
  );
}

function PaginationLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: ReactNode;
}) {
  const className = `inline-flex h-8 items-center rounded-md border px-3 text-sm ${
    disabled
      ? "pointer-events-none border-slate-200 text-slate-400 dark:border-white/10 dark:text-slate-500"
      : "border-slate-300 hover:bg-slate-100 dark:border-white/20 dark:hover:bg-white/10"
  }`;

  return (
    <Link className={className} href={href}>
      {children}
    </Link>
  );
}

function formatTrack(track: "local_ecommerce" | "international_b2b" | "global") {
  if (track === "local_ecommerce") return "Local Ecommerce";
  if (track === "international_b2b") return "International B2B";
  return "Global";
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(date);
}

function statusBadge(status: VerificationStatus) {
  if (status === "APPROVED") return "inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300";
  if (status === "REJECTED") return "inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300";
  if (status === "ESCALATED") return "inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300";
  if (status === "IN_REVIEW") return "inline-flex rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300";
  return "inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-500/20 dark:text-slate-300";
}

function statusDot(status: VerificationStatus) {
  if (status === "APPROVED") return "h-2.5 w-2.5 rounded-full bg-emerald-500";
  if (status === "REJECTED") return "h-2.5 w-2.5 rounded-full bg-rose-500";
  if (status === "ESCALATED") return "h-2.5 w-2.5 rounded-full bg-amber-500";
  if (status === "IN_REVIEW") return "h-2.5 w-2.5 rounded-full bg-sky-500";
  return "h-2.5 w-2.5 rounded-full bg-slate-400";
}

function statusBar(status: VerificationStatus) {
  if (status === "APPROVED") return "bg-emerald-500";
  if (status === "REJECTED") return "bg-rose-500";
  if (status === "ESCALATED") return "bg-amber-500";
  if (status === "IN_REVIEW") return "bg-sky-500";
  return "bg-slate-400";
}
