"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Ellipsis, Eye, EyeOff, KeyRound, Loader2, Mail, Pencil, ShieldPlus, Trash2, UserCog, UserX, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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

  // Send Email State
  const [sendEmailOpen, setSendEmailOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailError, setEmailError] = useState("");

  // Reset Password State
  const [resetPasswordOpen, setResetPasswordOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetPasswordError, setResetPasswordError] = useState("");

  // Delete User State
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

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

  async function handleSendEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailError("");

    if (!emailSubject.trim()) {
      setEmailError("Subject is required.");
      return;
    }

    if (!emailMessage.trim()) {
      setEmailError("Message is required.");
      return;
    }

    setIsSendingEmail(true);

    try {
      const response = await fetch(`/api/admin/users/${userId}/send-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: emailSubject, message: emailMessage }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!response.ok) {
        const msg = payload.error || "Failed to send email.";
        setEmailError(msg);
        toast({
          title: "Failed to send email",
          description: msg,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Email Sent",
        description: payload.message || `Email sent successfully to ${userEmail}.`,
      });
      setSendEmailOpen(false);
      setEmailSubject("");
      setEmailMessage("");
    } catch {
      setEmailError("Failed to send email. Please check server settings.");
    } finally {
      setIsSendingEmail(false);
    }
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResetPasswordError("");

    if (!newPassword || newPassword.length < 8) {
      setResetPasswordError("New password must be at least 8 characters.");
      return;
    }

    setIsResettingPassword(true);

    try {
      const response = await fetch(`/api/admin/users/${userId}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!response.ok) {
        const msg = payload.error || "Failed to reset password.";
        setResetPasswordError(msg);
        toast({
          title: "Password Reset Failed",
          description: msg,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Password Updated",
        description: payload.message || `Password reset successfully for ${userName}.`,
      });
      setResetPasswordOpen(false);
      setNewPassword("");
    } catch {
      setResetPasswordError("Failed to reset password.");
    } finally {
      setIsResettingPassword(false);
    }
  }

  async function handleDeleteUser() {
    setDeleteError("");
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "DELETE",
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!response.ok) {
        const msg = payload.error || "Failed to delete user.";
        setDeleteError(msg);
        toast({
          title: "Delete Failed",
          description: msg,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "User Deleted",
        description: payload.message || `User ${userName} deleted successfully.`,
      });
      setDeleteOpen(false);
      router.refresh();
    } catch {
      setDeleteError("Failed to delete user account.");
    } finally {
      setIsDeleting(false);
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
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem
            onSelect={() => {
              setEditName(userName);
              setEditEmail(userEmail);
              setEditError("");
              setEditOpen(true);
            }}
          >
            <Pencil className="h-4 w-4" />
            Edit Profile
          </DropdownMenuItem>

          <DropdownMenuItem onSelect={() => setOpen(true)}>
            <ShieldPlus className="h-4 w-4" />
            Manage Roles
          </DropdownMenuItem>

          <DropdownMenuItem
            onSelect={() => {
              setEmailSubject("");
              setEmailMessage("");
              setEmailError("");
              setSendEmailOpen(true);
            }}
          >
            <Mail className="h-4 w-4" />
            Send Email
          </DropdownMenuItem>

          <DropdownMenuItem
            onSelect={() => {
              setNewPassword("");
              setResetPasswordError("");
              setShowPassword(false);
              setResetPasswordOpen(true);
            }}
          >
            <KeyRound className="h-4 w-4" />
            Reset Password
          </DropdownMenuItem>

          <DropdownMenuItem onSelect={handleImpersonate}>
            <UserCog className="h-4 w-4" />
            Impersonate
          </DropdownMenuItem>

          <DropdownMenuItem disabled={isTogglingBan} onSelect={handleToggleBan}>
            <UserX className="h-4 w-4" />
            {banned ? "Activate User" : "Deactivate User"}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            className="text-red-600 dark:text-red-400 focus:bg-red-50 dark:focus:bg-red-950/30"
            onSelect={() => {
              setDeleteError("");
              setDeleteOpen(true);
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete User
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Manage Roles Modal */}
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-300/70 bg-white p-5 shadow-lg dark:border-white/10 dark:bg-[#0f172a]">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-semibold">Manage Roles</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 truncate">Add or remove roles for {userName}.</p>
              </div>
              <button
                aria-label="Close assign role modal"
                className="shrink-0 rounded-md p-1 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/10"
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

      {/* Edit User Modal */}
      {editOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-300/70 bg-white p-5 shadow-lg dark:border-white/10 dark:bg-[#0f172a]">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-semibold">Edit User</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 truncate">Update name and email for {userName}.</p>
              </div>
              <button
                aria-label="Close edit user modal"
                className="shrink-0 rounded-md p-1 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/10"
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

      {/* Send Email Modal */}
      {sendEmailOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-300/70 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-[#0f172a]">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-bold">Send Email</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 break-words">
                  Send a direct email to <span className="font-semibold text-slate-700 dark:text-slate-200">{userName}</span> ({userEmail}).
                </p>
              </div>
              <button
                aria-label="Close modal"
                className="shrink-0 rounded-md p-1 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/10"
                onClick={() => setSendEmailOpen(false)}
                type="button"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleSendEmail}>
              <div className="space-y-2">
                <Label htmlFor={`email-subject-${userId}`}>Subject</Label>
                <Input
                  id={`email-subject-${userId}`}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="e.g. Important notice regarding your account"
                  required
                  value={emailSubject}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`email-message-${userId}`}>Message</Label>
                <textarea
                  className="flex min-h-[140px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-white/20 dark:bg-slate-900"
                  id={`email-message-${userId}`}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  placeholder="Type your message here..."
                  required
                  value={emailMessage}
                />
              </div>

              {emailError ? <p className="text-sm font-medium text-red-600 dark:text-red-400">{emailError}</p> : null}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-white/10">
                <Button onClick={() => setSendEmailOpen(false)} type="button" variant="outline">
                  Cancel
                </Button>
                <Button disabled={isSendingEmail} type="submit">
                  {isSendingEmail ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Mail className="h-4 w-4 mr-1.5" />}
                  Send Email
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Reset Password Modal */}
      {resetPasswordOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-300/70 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-[#0f172a]">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-bold">Reset Password</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 break-words">
                  Set a new password for <span className="font-semibold text-slate-700 dark:text-slate-200">{userName}</span>.
                </p>
              </div>
              <button
                aria-label="Close modal"
                className="shrink-0 rounded-md p-1 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/10"
                onClick={() => setResetPasswordOpen(false)}
                type="button"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleResetPassword}>
              <div className="space-y-2">
                <Label htmlFor={`reset-pass-${userId}`}>New Password</Label>
                <div className="relative">
                  <Input
                    className="pr-10"
                    id={`reset-pass-${userId}`}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    required
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                  />
                  <button
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    onClick={() => setShowPassword(!showPassword)}
                    type="button"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {resetPasswordError ? <p className="text-sm font-medium text-red-600 dark:text-red-400">{resetPasswordError}</p> : null}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-white/10">
                <Button onClick={() => setResetPasswordOpen(false)} type="button" variant="outline">
                  Cancel
                </Button>
                <Button disabled={isResettingPassword} type="submit">
                  {isResettingPassword ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <KeyRound className="h-4 w-4 mr-1.5" />}
                  Update Password
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Delete User Modal - Enhanced Premium Design */}
      {deleteOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-red-200 bg-white p-6 shadow-2xl dark:border-red-900/40 dark:bg-[#0f172a]">
            {/* Header with Danger Badge */}
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
                <AlertTriangle className="h-5 w-5" />
              </div>

              <div className="flex-1 min-w-0 pr-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Delete User Account</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  This action will permanently delete this account.
                </p>
              </div>

              <button
                aria-label="Close modal"
                className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-200"
                onClick={() => setDeleteOpen(false)}
                type="button"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Target Account Summary Card */}
            <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/10 dark:bg-slate-900/60">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                <span>ACCOUNT TO BE DELETED</span>
              </div>
              <p className="font-semibold text-slate-900 dark:text-white break-words text-sm">{userName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 break-all">{userEmail}</p>
            </div>

            {/* Warning Callout Box */}
            <div className="mt-4 rounded-xl bg-red-50 p-3.5 text-xs text-red-800 dark:bg-red-950/40 dark:text-red-300 border border-red-200/60 dark:border-red-900/40">
              <p className="font-semibold text-red-900 dark:text-red-200 mb-1.5 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />
                Warning: Permanent Action
              </p>
              <ul className="list-disc pl-4 space-y-1 text-red-700/90 dark:text-red-300/90">
                <li>All profile data and login credentials will be removed.</li>
                <li>Active sessions and role permissions will be revoked.</li>
                <li>This action cannot be undone.</li>
              </ul>
            </div>

            {deleteError ? (
              <p className="mt-3 text-sm font-medium text-red-600 dark:text-red-400">{deleteError}</p>
            ) : null}

            {/* Action Buttons */}
            <div className="mt-6 flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200/80 dark:border-white/10">
              <Button
                onClick={() => setDeleteOpen(false)}
                type="button"
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700 text-white font-medium shadow-xs"
                disabled={isDeleting}
                onClick={handleDeleteUser}
                variant="destructive"
              >
                {isDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Trash2 className="h-4 w-4 mr-1.5" />}
                Confirm Delete
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
