"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Ellipsis, Loader2, Pencil, ShieldPlus, Trash2, UserCog, UserX, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setPendingImpersonationToast } from "@/components/impersonation-toast-hydrator";
import { toast } from "@/hooks/use-toast";
import { authClient } from "@/lib/auth-client";

type RoleOption = {
  id: string;
  code: string;
  name: string;
};

type UserRowActionsProps = {
  userId: string;
  userName: string;
  userEmail: string;
  currentRoles: RoleOption[];
  roles: RoleOption[];
  banned: boolean;
};

export function UserRowActions({ userId, userName, userEmail, currentRoles, roles, banned }: UserRowActionsProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [roleId, setRoleId] = useState("");
  const [error, setError] = useState("");
  const [isAddingRole, setIsAddingRole] = useState(false);
  const [removingRoleId, setRemovingRoleId] = useState<string | null>(null);
  const [assignedRoles, setAssignedRoles] = useState<RoleOption[]>(currentRoles);
  const [isTogglingBan, setIsTogglingBan] = useState(false);
  const [editName, setEditName] = useState(userName);
  const [editEmail, setEditEmail] = useState(userEmail);
  const [editError, setEditError] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const assignableRoles = useMemo(
    () => roles.filter((role) => !assignedRoles.some((assignedRole) => assignedRole.id === role.id)),
    [assignedRoles, roles]
  );

  async function handleAssignRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!roleId) {
      setError("Please choose a role.");
      return;
    }

    setIsAddingRole(true);
    setError("");

    try {
      const response = await fetch(`/api/admin/users/${userId}/assign-role`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleId }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        const message = payload.error || "Failed to assign role.";
        setError(message);
        toast({
          title: "Failed to assign role",
          description: message,
          variant: "destructive",
        });
        setIsAddingRole(false);
        return;
      }

      const selectedRole = roles.find((role) => role.id === roleId);
      if (selectedRole) {
        setAssignedRoles((prev) => [...prev, selectedRole]);
      }
      setRoleId("");
      toast({
        title: "Role assigned",
        description: `Role updated for ${userName}.`,
      });
      router.refresh();
    } catch {
      setError("Failed to assign role.");
      toast({
        title: "Failed to assign role",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAddingRole(false);
    }
  }

  async function handleRemoveRole(role: RoleOption) {
    setError("");
    setRemovingRoleId(role.id);

    try {
      const response = await fetch(`/api/admin/roles/${role.id}/users/${userId}`, {
        method: "DELETE",
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        const message = payload.error || "Failed to remove role.";
        setError(message);
        toast({
          title: "Failed to remove role",
          description: message,
          variant: "destructive",
        });
        return;
      }

      setAssignedRoles((prev) => prev.filter((assignedRole) => assignedRole.id !== role.id));
      toast({
        title: "Role removed",
        description: `${role.name} removed from ${userName}.`,
      });
      router.refresh();
    } catch {
      setError("Failed to remove role.");
      toast({
        title: "Failed to remove role",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setRemovingRoleId(null);
    }
  }

  async function handleImpersonate() {
    try {
      const result = await authClient.admin.impersonateUser({
        userId,
      });

      if (result?.error) {
        toast({
          title: "Failed to start impersonation",
          description: result.error.message || "Please try again.",
          variant: "destructive",
        });
        return;
      }

      setPendingImpersonationToast("started");
      window.location.reload();
    } catch {
      toast({
        title: "Failed to start impersonation",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  }

  async function handleToggleBan() {
    setIsTogglingBan(true);

    try {
      const result = banned
        ? await authClient.admin.unbanUser({ userId })
        : await authClient.admin.banUser({ userId, banReason: "Deactivated by admin" });

      if (result?.error) {
        toast({
          title: banned ? "Failed to activate user" : "Failed to deactivate user",
          description: result.error.message || "Please try again.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: banned ? "User activated" : "User deactivated",
        description: `${userName} has been ${banned ? "reactivated" : "deactivated"}.`,
      });
      router.refresh();
    } catch {
      toast({
        title: banned ? "Failed to activate user" : "Failed to deactivate user",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsTogglingBan(false);
    }
  }

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEditError("");

    const trimmedName = editName.trim();
    const trimmedEmail = editEmail.trim();

    if (!trimmedName) {
      setEditError("Name is required.");
      return;
    }

    if (!trimmedEmail) {
      setEditError("Email is required.");
      return;
    }

    setIsSavingEdit(true);

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmedName, email: trimmedEmail }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setEditError(payload.error || "Failed to update user.");
        return;
      }

      toast({
        title: "User updated",
        description: `Changes saved for ${trimmedName}.`,
      });
      setEditOpen(false);
      router.refresh();
    } catch {
      setEditError("Failed to update user.");
    } finally {
      setIsSavingEdit(false);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon-sm" variant="ghost" aria-label="Open context menu">
            <Ellipsis className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem
            onSelect={() => {
              setEditName(userName);
              setEditEmail(userEmail);
              setEditError("");
              setEditOpen(true);
            }}
          >
            <Pencil className="h-4 w-4" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setOpen(true)}>
            <ShieldPlus className="h-4 w-4" />
            Manage Roles
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleImpersonate}>
            <UserCog className="h-4 w-4" />
            Impersonate
          </DropdownMenuItem>
          <DropdownMenuItem disabled={isTogglingBan} onSelect={handleToggleBan}>
            <UserX className="h-4 w-4" />
            {banned ? "Activate" : "Deactivate"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-300/70 bg-white p-5 shadow-lg dark:border-white/10 dark:bg-[#0f172a]">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold">Manage Roles</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Add or remove roles for {userName}.</p>
              </div>
              <button
                aria-label="Close assign role modal"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/10"
                onClick={() => setOpen(false)}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleAssignRole}>
              <div className="space-y-2">
                <Label>Current Roles</Label>
                {assignedRoles.length > 0 ? (
                  <div className="space-y-2">
                    {assignedRoles.map((role) => (
                      <div
                        className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 dark:border-white/10"
                        key={role.id}
                      >
                        <div className="text-sm">
                          <p className="font-medium">{role.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{role.code}</p>
                        </div>
                        <Button
                          disabled={removingRoleId === role.id}
                          onClick={() => handleRemoveRole(role)}
                          size="sm"
                          type="button"
                          variant="destructive"
                        >
                          {removingRoleId === role.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">No roles assigned yet.</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor={`assign-role-${userId}`}>Available Roles</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-slate-300 bg-white px-3 py-1 text-sm shadow-xs dark:border-white/20 dark:bg-transparent"
                  id={`assign-role-${userId}`}
                  onChange={(event) => setRoleId(event.target.value)}
                  value={roleId}
                >
                  <option value="">Select a role</option>
                  {assignableRoles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name} ({role.code})
                    </option>
                  ))}
                </select>
                {assignableRoles.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">This user already has all available roles.</p>
                ) : null}
              </div>

              {error ? <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p> : null}

              <div className="flex justify-end gap-2">
                <Button onClick={() => setOpen(false)} type="button" variant="outline">
                  Cancel
                </Button>
                <Button disabled={isAddingRole || assignableRoles.length === 0} type="submit">
                  {isAddingRole ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Add role
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {editOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-300/70 bg-white p-5 shadow-lg dark:border-white/10 dark:bg-[#0f172a]">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold">Edit User</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Update name and email for {userName}.</p>
              </div>
              <button
                aria-label="Close edit user modal"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/10"
                onClick={() => setEditOpen(false)}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleSaveEdit}>
              <div className="space-y-2">
                <Label htmlFor={`edit-name-${userId}`}>Name</Label>
                <Input
                  id={`edit-name-${userId}`}
                  onChange={(event) => setEditName(event.target.value)}
                  value={editName}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`edit-email-${userId}`}>Email</Label>
                <Input
                  id={`edit-email-${userId}`}
                  onChange={(event) => setEditEmail(event.target.value)}
                  type="email"
                  value={editEmail}
                />
              </div>

              {editError ? <p className="text-sm font-medium text-red-600 dark:text-red-400">{editError}</p> : null}

              <div className="flex justify-end gap-2">
                <Button onClick={() => setEditOpen(false)} type="button" variant="outline">
                  Cancel
                </Button>
                <Button disabled={isSavingEdit} type="submit">
                  {isSavingEdit ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Save changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
