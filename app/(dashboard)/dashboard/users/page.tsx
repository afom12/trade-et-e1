import type { ReactNode } from "react";
import Link from "next/link";
import { Filter, Search, ShieldCheck, UserCheck, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";

import { AddUserModal } from "./_components/add-user-modal";
import { UsersTableClient } from "./_components/users-table-client";

const USERS_PER_PAGE = 20;

type SortKey = "name" | "email" | "verified" | "roles" | "joined";
type SortDirection = "asc" | "desc";

type UsersPageProps = {
  searchParams?: Promise<{
    page?: string;
    q?: string;
    sort?: string;
    dir?: string;
    role?: string;
    status?: string;
  }>;
};

export default async function DashboardUsersPage({ searchParams }: UsersPageProps) {
  const params = await searchParams;
  const q = (params?.q ?? "").trim();
  const roleFilter = (params?.role ?? "").trim();
  const statusFilter = (params?.status ?? "").trim();

  const sort = parseSort(params?.sort);
  const dir = parseDirection(params?.dir);
  const requestedPage = Number(params?.page ?? "1");
  const currentPage = Number.isFinite(requestedPage) && requestedPage > 0 ? Math.floor(requestedPage) : 1;
  const skip = (currentPage - 1) * USERS_PER_PAGE;

  // Build Prisma Where Clause
  const whereConditions: Prisma.UserWhereInput[] = [];

  if (q) {
    whereConditions.push({
      OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        { email: { contains: q, mode: "insensitive" as const } },
        { roles: { some: { role: { name: { contains: q, mode: "insensitive" as const } } } } },
        { roles: { some: { role: { code: { contains: q, mode: "insensitive" as const } } } } },
      ],
    });
  }

  if (roleFilter) {
    whereConditions.push({
      roles: {
        some: {
          role: {
            code: { equals: roleFilter, mode: "insensitive" as const },
          },
        },
      },
    });
  }

  if (statusFilter === "verified") {
    whereConditions.push({ emailVerified: true });
  } else if (statusFilter === "pending") {
    whereConditions.push({ emailVerified: false });
  } else if (statusFilter === "deactivated") {
    whereConditions.push({ banned: true });
  }

  const where: Prisma.UserWhereInput = whereConditions.length > 0 ? { AND: whereConditions } : {};

  // Build raw SQL conditions for counts query
  const rawConditions: Prisma.Sql[] = [Prisma.sql`TRUE`];
  if (q) {
    rawConditions.push(Prisma.sql`(
      u.name ILIKE ${`%${q}%`}
      OR u.email ILIKE ${`%${q}%`}
      OR EXISTS (
        SELECT 1 FROM "UserRole" ur
        JOIN "Role" r ON r.id = ur."roleId"
        WHERE ur."userId" = u.id
          AND (r.name ILIKE ${`%${q}%`} OR r.code ILIKE ${`%${q}%`})
      )
    )`);
  }
  if (roleFilter) {
    rawConditions.push(Prisma.sql`EXISTS (
      SELECT 1 FROM "UserRole" ur
      JOIN "Role" r ON r.id = ur."roleId"
      WHERE ur."userId" = u.id AND r.code = ${roleFilter}
    )`);
  }
  if (statusFilter === "verified") {
    rawConditions.push(Prisma.sql`u."emailVerified" = true`);
  } else if (statusFilter === "pending") {
    rawConditions.push(Prisma.sql`u."emailVerified" = false`);
  } else if (statusFilter === "deactivated") {
    rawConditions.push(Prisma.sql`u."banned" = true`);
  }

  const searchCondition = Prisma.join(rawConditions, " AND ");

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
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-300/70 px-4 py-5 dark:border-white/10 md:px-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Users</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage platform users, roles, and account access.</p>
        </div>

        <div className="flex items-center gap-3">
          <AddUserModal roles={roleOptions} />
        </div>
      </header>

      <div className="space-y-4 p-4 md:p-6">
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatsCard icon={<Users className="h-4 w-4" />} label="Total Users" value={String(totalUsers)} helper="Matched users" />
          <StatsCard icon={<UserCheck className="h-4 w-4" />} label="Verified Emails" value={String(verifiedUsers)} helper="Email verified users" />
          <StatsCard icon={<ShieldCheck className="h-4 w-4" />} label="Users With Roles" value={String(usersWithRoles)} helper="Assigned at least one role" />
          <StatsCard icon={<ShieldCheck className="h-4 w-4" />} label="Admins" value={String(adminUsers)} helper="Users with ADMIN role" />
        </section>

        {/* Filter Controls Bar */}
        <Card className="border-slate-300/70 bg-white p-4 dark:border-white/10 dark:bg-[#0f172a]">
          <form action="/dashboard/users" className="flex flex-wrap items-center justify-between gap-3">
            <input name="sort" type="hidden" value={sort} />
            <input name="dir" type="hidden" value={dir} />

            <div className="flex flex-wrap flex-1 items-center gap-3">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input className="pl-9" defaultValue={q} name="q" placeholder="Search by name, email, or role..." />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-slate-400" />
                <select
                  className="flex h-9 rounded-md border border-slate-300 bg-white px-3 py-1 text-sm shadow-xs dark:border-white/20 dark:bg-slate-900"
                  defaultValue={roleFilter}
                  name="role"
                >
                  <option value="">All Roles</option>
                  {roleOptions.map((role) => (
                    <option key={role.id} value={role.code}>
                      {role.name} ({role.code})
                    </option>
                  ))}
                </select>

                <select
                  className="flex h-9 rounded-md border border-slate-300 bg-white px-3 py-1 text-sm shadow-xs dark:border-white/20 dark:bg-slate-900"
                  defaultValue={statusFilter}
                  name="status"
                >
                  <option value="">All Statuses</option>
                  <option value="verified">Verified</option>
                  <option value="pending">Pending Verification</option>
                  <option value="deactivated">Deactivated (Banned)</option>
                </select>

                <Button type="submit" variant="outline">
                  Filter
                </Button>

                {q || roleFilter || statusFilter ? (
                  <Button asChild type="button" variant="ghost">
                    <Link href="/dashboard/users">Reset</Link>
                  </Button>
                ) : null}
              </div>
            </div>
          </form>
        </Card>

        {/* Users Table Client Component with Bulk Selection */}
        <UsersTableClient
          dir={dir}
          end={end}
          q={q}
          roleFilter={roleFilter}
          roleOptions={roleOptions}
          safePage={safePage}
          sort={sort}
          start={start}
          statusFilter={statusFilter}
          totalPages={totalPages}
          totalUsers={totalUsers}
          users={users}
        />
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
