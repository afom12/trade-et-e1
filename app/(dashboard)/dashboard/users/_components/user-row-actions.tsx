"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Ellipsis, Loader2, Pencil, ShieldPlus, UserCog, UserX, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  currentRoleIds: string[];
  roles: RoleOption[];
};

export function UserRowActions({ userId, userName, currentRoleIds, roles }: UserRowActionsProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [roleId, setRoleId] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const assignableRoles = useMemo(() => roles.filter((role) => !currentRoleIds.includes(role.id)), [currentRoleIds, roles]);

  async function handleAssignRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!roleId) {
      setError("Please choose a role.");
      return;
    }

    setIsSubmitting(true);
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
        setIsSubmitting(false);
        return;
      }

      setOpen(false);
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
      setIsSubmitting(false);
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

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon-sm" variant="ghost">
            <Ellipsis className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem>
            <Pencil className="h-4 w-4" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setOpen(true)}>
            <ShieldPlus className="h-4 w-4" />
            Assign role
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={handleImpersonate}>
            <UserCog className="h-4 w-4" />
            Impersonate
          </DropdownMenuItem>
          <DropdownMenuItem>
            <UserX className="h-4 w-4" />
            Deactivate
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-300/70 bg-white p-5 shadow-lg dark:border-white/10 dark:bg-[#0f172a]">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold">Assign Role</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Assign a new role to {userName}.</p>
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
                <Button disabled={isSubmitting || assignableRoles.length === 0} type="submit">
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Save role
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
