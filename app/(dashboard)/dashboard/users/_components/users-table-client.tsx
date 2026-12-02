"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";

import { UserRowActions } from "./user-row-actions";

type SortKey = "name" | "email" | "verified" | "roles" | "joined";
type SortDirection = "asc" | "desc";

type RoleOption = {
  id: string;
  code: string;
  name: string;
};

type UserItem = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  banned: boolean;
  createdAt: Date;
  roles: {
    role: {
      id: string;
      code: string;
      name: string;
    };
  }[];
  _count: {
    roles: number;
  };
};

type UsersTableClientProps = {
  users: UserItem[];
  roleOptions: RoleOption[];
  totalUsers: number;
  safePage: number;
  totalPages: number;
  start: number;
  end: number;
  q: string;
  sort: SortKey;
  dir: SortDirection;
  roleFilter: string;
  statusFilter: string;
};

export function UsersTableClient({
  users,
  roleOptions,
  totalUsers,
  safePage,
  totalPages,
  start,
  end,
  q,
  sort,
  dir,
  roleFilter,
  statusFilter,
}: UsersTableClientProps) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkExecuting, setIsBulkExecuting] = useState(false);
  const [bulkDeleteModalOpen, setBulkDeleteModalOpen] = useState(false);

  const allPageIds = users.map((u) => u.id);
  const isAllSelected = allPageIds.length > 0 && allPageIds.every((id) => selectedIds.includes(id));
  const isSomeSelected = selectedIds.length > 0;

  function toggleSelectAll() {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(allPageIds);
    }
  }

  function toggleSelectUser(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleBulkAction(action: "activate" | "deactivate" | "delete") {
    if (selectedIds.length === 0) return;

    setIsBulkExecuting(true);

    try {
      const response = await fetch("/api/admin/users/bulk-action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userIds: selectedIds,
          action,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
        count?: number;
      };

      if (!response.ok) {
        const msg = payload.error || `Failed to perform bulk ${action}.`;
        toast({
          title: "Bulk Action Failed",
          description: msg,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Bulk Action Completed",
        description: payload.message || `Successfully processed ${selectedIds.length} user(s).`,
      });

      setSelectedIds([]);
      setBulkDeleteModalOpen(false);
      router.refresh();
    } catch {
      toast({
        title: "Bulk Action Failed",
        description: "An error occurred while running bulk action.",
        variant: "destructive",
      });
    } finally {
      setIsBulkExecuting(false);
    }
  }

  return (
    <>
      <Card className="relative border-slate-300/70 bg-white dark:border-white/10 dark:bg-[#0f172a]">
        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-300/70 dark:border-white/10">
          <div className="flex items-center gap-3">
            <CardTitle>Users List</CardTitle>
            {isSomeSelected ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                <CheckSquare className="h-3.5 w-3.5" />
                {selectedIds.length} Selected
              </span>
            ) : null}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Showing {start}-{end} of {totalUsers}
          </p>
        </CardHeader>

        <CardContent className="space-y-4 p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 pl-4 text-center">
                  <input
                    aria-label="Select all users on current page"
                    checked={isAllSelected}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    onChange={toggleSelectAll}
                    type="checkbox"
                  />
                </TableHead>
                <SortHead currentDir={dir} currentSort={sort} label="Name" query={q} roleFilter={roleFilter} sortKey="name" statusFilter={statusFilter} />
                <SortHead currentDir={dir} currentSort={sort} label="Email" query={q} roleFilter={roleFilter} sortKey="email" statusFilter={statusFilter} />
                <SortHead currentDir={dir} currentSort={sort} label="Verified" query={q} roleFilter={roleFilter} sortKey="verified" statusFilter={statusFilter} />
                <SortHead currentDir={dir} currentSort={sort} label="Roles" query={q} roleFilter={roleFilter} sortKey="roles" statusFilter={statusFilter} />
                <SortHead className="pr-6" currentDir={dir} currentSort={sort} label="Joined" query={q} roleFilter={roleFilter} sortKey="joined" statusFilter={statusFilter} />
                <TableHead className="pr-6 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length > 0 ? (
                users.map((user) => {
                  const isSelected = selectedIds.includes(user.id);
                  const rolesLabel =
                    user.roles.length > 0 ? user.roles.map((entry) => entry.role.code).slice(0, 2).join(", ") : "No role";

                  return (
                    <TableRow className={isSelected ? "bg-blue-50/60 dark:bg-blue-950/20" : undefined} key={user.id}>
                      <TableCell className="pl-4 text-center">
                        <input
                          aria-label={`Select ${user.name}`}
                          checked={isSelected}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          onChange={() => toggleSelectUser(user.id)}
                          type="checkbox"
                        />
                      </TableCell>
                      <TableCell className="font-medium">{user.name}</TableCell>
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
                      <TableCell>{formatDate(new Date(user.createdAt))}</TableCell>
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
                  <TableCell className="px-6 py-6 text-center text-slate-500 dark:text-slate-400" colSpan={7}>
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
              <PaginationLink dir={dir} disabled={safePage <= 1} page={Math.max(1, safePage - 1)} q={q} roleFilter={roleFilter} sort={sort} statusFilter={statusFilter}>
                <ChevronLeft className="h-4 w-4" />
                Previous
              </PaginationLink>
              <PaginationLink dir={dir} disabled={safePage >= totalPages} page={Math.min(totalPages, safePage + 1)} q={q} roleFilter={roleFilter} sort={sort} statusFilter={statusFilter}>
                Next
                <ChevronRight className="h-4 w-4" />
              </PaginationLink>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Floating Bulk Actions Bar */}
      {isSomeSelected ? (
        <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 transition-all">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 shadow-2xl text-white dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center gap-2 border-r border-slate-700 pr-3">
              <CheckCircle2 className="h-4 w-4 text-blue-400" />
              <span className="text-sm font-medium">
                <strong>{selectedIds.length}</strong> {selectedIds.length === 1 ? "user" : "users"} selected
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                className="h-8 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={isBulkExecuting}
                onClick={() => handleBulkAction("activate")}
                size="sm"
              >
                {isBulkExecuting ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <UserCheck className="h-3.5 w-3.5 mr-1" />}
                Activate
              </Button>

              <Button
                className="h-8 text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white"
                disabled={isBulkExecuting}
                onClick={() => handleBulkAction("deactivate")}
                size="sm"
              >
                {isBulkExecuting ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <UserX className="h-3.5 w-3.5 mr-1" />}
                Deactivate
              </Button>

              <Button
                className="h-8 text-xs font-medium bg-red-600 hover:bg-red-700 text-white"
                disabled={isBulkExecuting}
                onClick={() => setBulkDeleteModalOpen(true)}
                size="sm"
              >
                <Trash2 className="h-3.5 w-3.5 mr-1" />
                Delete Selected
              </Button>

              <button
                aria-label="Clear selection"
                className="ml-1 rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                onClick={() => setSelectedIds([])}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Bulk Delete Confirmation Modal */}
      {bulkDeleteModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-red-200 bg-white p-6 shadow-2xl dark:border-red-900/40 dark:bg-[#0f172a]">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
                <AlertTriangle className="h-5 w-5" />
              </div>

              <div className="flex-1 min-w-0 pr-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Delete Selected Users</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  You are about to delete <span className="font-semibold text-slate-900 dark:text-white">{selectedIds.length}</span> user accounts.
                </p>
              </div>

              <button
                aria-label="Close modal"
                className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-200"
                onClick={() => setBulkDeleteModalOpen(false)}
                type="button"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-red-50 p-3.5 text-xs text-red-800 dark:bg-red-950/40 dark:text-red-300 border border-red-200/60 dark:border-red-900/40">
              <p className="font-semibold text-red-900 dark:text-red-200 mb-1.5 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
                Warning: Permanent Action
              </p>
              <ul className="list-disc pl-4 space-y-1 text-red-700/90 dark:text-red-300/90">
                <li>All selected account credentials and profile data will be permanently erased.</li>
                <li>Active sessions and role permissions for these users will be revoked.</li>
                <li>Your own active admin session will be protected automatically.</li>
              </ul>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10">
              <Button onClick={() => setBulkDeleteModalOpen(false)} type="button" variant="outline">
                Cancel
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700 text-white font-medium shadow-xs"
                disabled={isBulkExecuting}
                onClick={() => handleBulkAction("delete")}
                variant="destructive"
              >
                {isBulkExecuting ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Trash2 className="h-4 w-4 mr-1.5" />}
                Confirm Bulk Delete ({selectedIds.length})
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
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
  roleFilter,
  statusFilter,
  className,
}: {
  label: string;
  sortKey: SortKey;
  currentSort: SortKey;
  currentDir: SortDirection;
  query: string;
  roleFilter?: string;
  statusFilter?: string;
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
  if (roleFilter) params.set("role", roleFilter);
  if (statusFilter) params.set("status", statusFilter);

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
  roleFilter,
  statusFilter,
  disabled,
  children,
}: {
  page: number;
  sort: SortKey;
  dir: SortDirection;
  q: string;
  roleFilter?: string;
  statusFilter?: string;
  disabled: boolean;
  children: ReactNode;
}) {
  const query = new URLSearchParams({
    page: String(page),
    sort,
    dir,
  });

  if (q) query.set("q", q);
  if (roleFilter) query.set("role", roleFilter);
  if (statusFilter) query.set("status", statusFilter);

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
