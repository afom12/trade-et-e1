import type { ReactNode } from "react";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight, ShieldCheck, UsersRound, UserSquare2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

import { CreateRoleModal } from "./_components/create-role-modal";
import { RoleUsersModal } from "./_components/role-users-modal";

const ROLES_PER_PAGE = 20;

type RolesPageProps = {
  searchParams?: Promise<{
    page?: string;
  }>;
};

export default async function RolesPage({ searchParams }: RolesPageProps) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const resolvedSearchParams = await searchParams;
  const pageFromQuery = Number(resolvedSearchParams?.page ?? "1");
  const currentPage = Number.isFinite(pageFromQuery) && pageFromQuery > 0 ? Math.floor(pageFromQuery) : 1;
  const skip = (currentPage - 1) * ROLES_PER_PAGE;

  const [roles, totalRoles, totalAssignments, usersWithRoles] = await Promise.all([
    prisma.role.findMany({
      orderBy: { name: "asc" },
      skip,
      take: ROLES_PER_PAGE,
      select: {
        id: true,
        code: true,
        name: true,
        users: {
          orderBy: {
            user: {
              name: "asc",
            },
          },
          select: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          take: 100,
        },
        _count: {
          select: { users: true },
        },
      },
    }),
    prisma.role.count(),
    prisma.userRole.count(),
    prisma.userRole.findMany({
      distinct: ["userId"],
      select: { userId: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalRoles / ROLES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const start = totalRoles === 0 ? 0 : (safePage - 1) * ROLES_PER_PAGE + 1;
  const end = Math.min(safePage * ROLES_PER_PAGE, totalRoles);

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-300/70 px-4 py-5 dark:border-white/10 md:px-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Roles</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage system roles and assignment coverage.</p>
        </div>
        <CreateRoleModal />
      </header>

      <div className="space-y-4 p-4 md:p-6">
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatsCard icon={<ShieldCheck className="h-4 w-4" />} label="Total Roles" value={String(totalRoles)} helper="Defined access roles" />
          <StatsCard
            icon={<UsersRound className="h-4 w-4" />}
            label="Users With Roles"
            value={String(usersWithRoles.length)}
            helper="Users assigned at least one role"
          />
          <StatsCard icon={<UserSquare2 className="h-4 w-4" />} label="Role Assignments" value={String(totalAssignments)} helper="Total user-role links" />
          <StatsCard
            icon={<ShieldCheck className="h-4 w-4" />}
            label="Avg Assignments"
            value={totalRoles > 0 ? (totalAssignments / totalRoles).toFixed(1) : "0.0"}
            helper="Assignments per role"
          />
        </section>

        <Card className="border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-300/70 dark:border-white/10">
            <CardTitle>Role Directory</CardTitle>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Showing {start}-{end} of {totalRoles}
            </p>
          </CardHeader>
          <CardContent className="space-y-4 p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Role Name</TableHead>
                  <TableHead>Role Code</TableHead>
                  <TableHead className="pr-6">Assigned Users</TableHead>
                  <TableHead className="pr-6">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.length > 0 ? (
                  roles.map((role) => (
                    <TableRow key={role.id}>
                      <TableCell className="pl-6 font-medium">{role.name}</TableCell>
                      <TableCell>{role.code}</TableCell>
                      <TableCell>{role._count.users}</TableCell>
                      <TableCell className="pr-6">
                        <RoleUsersModal
                          roleId={role.id}
                          roleName={role.name}
                          users={role.users.map((entry) => ({
                            id: entry.user.id,
                            name: entry.user.name ?? "Unknown User",
                            email: entry.user.email,
                          }))}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell className="px-6 py-6 text-center text-slate-500 dark:text-slate-400" colSpan={4}>
                      No roles found. Use the Add Role button to create your first role.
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
                <PaginationLink disabled={safePage <= 1} href={`/dashboard/users/roles?page=${Math.max(1, safePage - 1)}`}>
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </PaginationLink>
                <PaginationLink disabled={safePage >= totalPages} href={`/dashboard/users/roles?page=${Math.min(totalPages, safePage + 1)}`}>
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

function PaginationLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: ReactNode;
}) {
  const className = `inline-flex h-8 items-center gap-1 rounded-md border px-3 text-sm ${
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
