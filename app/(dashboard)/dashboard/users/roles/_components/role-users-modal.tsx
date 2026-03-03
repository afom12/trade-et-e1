"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Loader2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

type RoleUser = {
  id: string;
  name: string;
  email: string;
};

type RoleUsersModalProps = {
  roleId: string;
  roleName: string;
  users: RoleUser[];
};

export function RoleUsersModal({ roleId, roleName, users }: RoleUsersModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [localUsers, setLocalUsers] = useState<RoleUser[]>(users);

  async function handleRemoveUser(userId: string) {
    setPendingUserId(userId);

    try {
      const response = await fetch(`/api/admin/roles/${roleId}/users/${userId}`, {
        method: "DELETE",
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        const message = payload.error ?? "Failed to remove user from role.";
        toast({
          title: "Remove failed",
          description: message,
          variant: "destructive",
        });
        return;
      }

      setLocalUsers((prev) => prev.filter((user) => user.id !== userId));
      toast({
        title: "User removed",
        description: "User has been removed from this role.",
      });
      router.refresh();
    } catch {
      toast({
        title: "Remove failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPendingUserId(null);
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} size="sm" type="button" variant="outline">
        <Eye className="h-4 w-4" />
        View
      </Button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div
            aria-modal="true"
            role="dialog"
            className="w-full max-w-lg rounded-2xl border border-slate-300/70 bg-white p-5 shadow-lg dark:border-white/10 dark:bg-[#0f172a]"
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold">{roleName} Users</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">View and remove users assigned to this role.</p>
              </div>
              <button
                aria-label="Close role users modal"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/10"
                onClick={() => setOpen(false)}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
              {localUsers.length > 0 ? (
                localUsers.map((user) => (
                  <div
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-white/10"
                    key={user.id}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{user.name || "Unknown User"}</p>
                      <p className="truncate text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
                    </div>
                    <Button
                      disabled={pendingUserId === user.id}
                      onClick={() => handleRemoveUser(user.id)}
                      size="sm"
                      type="button"
                      variant="destructive"
                    >
                      {pendingUserId === user.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      Remove
                    </Button>
                  </div>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-white/20 dark:text-slate-400">
                  No users assigned to this role.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
