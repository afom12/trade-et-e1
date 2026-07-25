import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search, ShieldCheck, UserCheck, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

import { UserRowActions } from "./_components/user-row-actions";

const USERS_PER_PAGE = 20;

type SortKey = "name" | "email" | "verified" | "roles" | "joined";
type SortDirection = "asc" | "desc";

type UsersPageProps = {
  searchParams?: Promise<{
    page?: string;
    q?: string;
    sort?: string;
    dir?: string;
  }>;
};

export default async function DashboardUsersPage({ searchParams }: UsersPageProps) {
  const params = await searchParams;
  const q = (params?.q ?? "").trim();
  const sort = parseSort(params?.sort);
  const dir = parseDirection(params?.dir);
  const requestedPage = Number(params?.page ?? "1");
  const currentPage = Number.isFinite(requestedPage) && requestedPage > 0 ? Math.floor(requestedPage) : 1;
  const skip = (currentPage - 1) * USERS_PER_PAGE;

  const where = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" as const } },
          { email: { contains: q, mode: "insensitive" as const } },
          { roles: { some: { role: { name: { contains: q, mode: "insensitive" as const } } } } },
          { roles: { some: { role: { code: { contains: q, mode: "insensitive" as const } } } } },
        ],
      }
    : {};

  const searchCondition = q
    ? Prisma.sql`(
        u.name ILIKE ${`%${q}%`}
        OR u.email ILIKE ${`%${q}%`}
        OR EXISTS (
          SELECT 1 FROM "UserRole" ur
          JOIN "Role" r ON r.id = ur."roleId"
          WHERE ur."userId" = u.id
            AND (r.name ILIKE ${`%${q}%`} OR r.code ILIKE ${`%${q}%`})
        )
      )`
    : Prisma.sql`TRUE`;

  const [users, roleOptions, counts] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: USERS_PER_PAGE,
      orderBy: getOrderBy(sort, dir),
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        banned: true,
        createdAt: true,
        roles: {
          select: {
            role: {
              select: {
                id: true,
                code: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            roles: true,
          },
        },
      },
    }),
    prisma.role.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
      },
    }),
    prisma.$queryRaw<{ total: bigint; verified: bigint; with_roles: bigint; admins: bigint }[]>`
      SELECT
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE u."emailVerified" = true) AS verified,
        COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM "UserRole" ur WHERE ur."userId" = u.id)) AS with_roles,
        COUNT(*) FILTER (WHERE EXISTS (
          SELECT 1 FROM "UserRole" ur JOIN "Role" r ON r.id = ur."roleId"
          WHERE ur."userId" = u.id AND r.code = 'ADMIN'
        )) AS admins
      FROM "user" u
      WHERE ${searchCondition}
    `,
  ]);

  const totalUsers = Number(counts[0]?.total ?? 0);
  const verifiedUsers = Number(counts[0]?.verified ?? 0);
  const usersWithRoles = Number(counts[0]?.with_roles ?? 0);
  const adminUsers = Number(counts[0]?.admins ?? 0);

  const totalPages = Math.max(1, Math.ceil(totalUsers / USERS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const start = totalUsers === 0 ? 0 : (safePage - 1) * USERS_PER_PAGE + 1;
  const end = Math.min(safePage * USERS_PER_PAGE, totalUsers);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300/70 px-4 py-5 dark:border-white/10 md:px-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Users</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage platform users and account access.</p>
        </div>

        <form action="/dashboard/users" className="flex w-full max-w-sm items-center gap-2">
          <input name="sort" type="hidden" value={sort} />
          <input name="dir" type="hidden" value={dir} />
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" defaultValue={q} name="q" placeholder="Search users..." />
          </div>
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>
      </header>

      <div className="space-y-4 p-4 md:p-6">
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatsCard icon={<Users className="h-4 w-4" />} label="Total Users" value={String(totalUsers)} helper="Matched users" />
          <StatsCard icon={<UserCheck className="h-4 w-4" />} label="Verified Emails" value={String(verifiedUsers)} helper="Email verified users" />
          <StatsCard icon={<ShieldCheck className="h-4 w-4" />} label="Users With Roles" value={String(usersWithRoles)} helper="Assigned at least one role" />
          <StatsCard icon={<ShieldCheck className="h-4 w-4" />} label="Admins" value={String(adminUsers)} helper="Users with ADMIN role" />
        </section>

        <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-300/70 dark:border-white/10">
            <CardTitle>Users List</CardTitle>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Showing {start}-{end} of {totalUsers}
            </p>
          </CardHeader>
          <CardContent className="space-y-4 p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <SortHead currentDir={dir} currentSort={sort} label="Name" query={q} sortKey="name" />
                  <SortHead currentDir={dir} currentSort={sort} label="Email" query={q} sortKey="email" />
                  <SortHead currentDir={dir} currentSort={sort} label="Verified" query={q} sortKey="verified" />
                  <SortHead currentDir={dir} currentSort={sort} label="Roles" query={q} sortKey="roles" />
                  <SortHead className="pr-6" currentDir={dir} currentSort={sort} label="Joined" query={q} sortKey="joined" />
                  <TableHead className="pr-6 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.length > 0 ? (
                  users.map((user) => {
                    const rolesLabel =
                      user.roles.length > 0 ? user.roles.map((entry) => entry.role.code).slice(0, 2).join(", ") : "No role";

                    return (
                      <TableRow key={user.id}>
                        <TableCell className="pl-6 font-medium">{user.name}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                              user.emailVerified
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                                : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                            }`}
                          >
                            {user.emailVerified ? "Verified" : "Pending"}
                          </span>
                          {user.banned ? (
                            <span className="ml-1 inline-flex rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-500/20 dark:text-red-300">
                              Deactivated
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          {rolesLabel}
                          {user._count.roles > 2 ? <span className="ml-1 text-xs text-slate-500">+{user._count.roles - 2}</span> : null}
                        </TableCell>
                        <TableCell>{formatDate(user.createdAt)}</TableCell>
                        <TableCell className="pr-6 text-right">
                          <UserRowActions
                            banned={user.banned}
                            currentRoles={user.roles.map((entry) => ({
                              id: entry.role.id,
                              code: entry.role.code,
                              name: entry.role.name,
                            }))}
                            roles={roleOptions}
                            userEmail={user.email}
                            userId={user.id}
                            userName={user.name}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell className="px-6 py-6 text-center text-slate-500 dark:text-slate-400" colSpan={6}>
                      No users found.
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
                <PaginationLink dir={dir} disabled={safePage <= 1} page={Math.max(1, safePage - 1)} q={q} sort={sort}>
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </PaginationLink>
                <PaginationLink dir={dir} disabled={safePage >= totalPages} page={Math.min(totalPages, safePage + 1)} q={q} sort={sort}>
                  Next
                  <ChevronRight className="h-4 w-4" />
                </PaginationLink>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function parseSort(sort: string | undefined): SortKey {
  if (sort === "name" || sort === "email" || sort === "verified" || sort === "roles" || sort === "joined") {
    return sort;
  }
  return "joined";
}

function parseDirection(direction: string | undefined): SortDirection {
  return direction === "asc" || direction === "desc" ? direction : "desc";
}

function getOrderBy(sort: SortKey, dir: SortDirection) {
  if (sort === "name") return { name: dir };
  if (sort === "email") return { email: dir };
  if (sort === "verified") return { emailVerified: dir };
  if (sort === "roles") return { roles: { _count: dir } };
  return { createdAt: dir };
}

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(value);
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
  const params = new URLSearchParams({
    page: "1",
    sort: sortKey,
    dir: nextDir,
  });

  if (query) params.set("q", query);

  const href = `/dashboard/users?${params.toString()}`;

  return (
    <TableHead className={className}>
      <Link className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100" href={href}>
        {label}
        {!isActive ? <ArrowUpDown className="h-3.5 w-3.5" /> : currentDir === "asc" ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />}
      </Link>
    </TableHead>
  );
}

function PaginationLink({
  page,
  sort,
  dir,
  q,
  disabled,
  children,
}: {
  page: number;
  sort: SortKey;
  dir: SortDirection;
  q: string;
  disabled: boolean;
  children: ReactNode;
}) {
  const query = new URLSearchParams({
    page: String(page),
    sort,
    dir,
  });

  if (q) query.set("q", q);

  const className = `inline-flex h-8 items-center gap-1 rounded-md border px-3 text-sm ${
    disabled
      ? "pointer-events-none border-slate-200 text-slate-400 dark:border-white/10 dark:text-slate-500"
      : "border-slate-300 hover:bg-slate-100 dark:border-white/20 dark:hover:bg-white/10"
  }`;

  return (
    <Link className={className} href={`/dashboard/users?${query.toString()}`}>
      {children}
    </Link>
  );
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
