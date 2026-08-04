"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, UserPlus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

type RoleOption = {
  id: string;
  code: string;
  name: string;
};

type AddUserModalProps = {
  roles: RoleOption[];
};

export function AddUserModal({ roles }: AddUserModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState("");
  const [emailVerified, setEmailVerified] = useState(true);

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  function resetForm() {
    setName("");
    setEmail("");
    setPassword("");
    setRoleId("");
    setEmailVerified(true);
    setError("");
    setShowPassword(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError("Name is required.");
      return;
    }

    if (!trimmedEmail) {
      setError("Email is required.");
      return;
    }

    if (!password || password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          password,
          roleId: roleId || undefined,
          emailVerified,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        const msg = payload.error || "Failed to create user.";
        setError(msg);
        toast({
          title: "Failed to create user",
          description: msg,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "User created",
        description: `Account created successfully for ${trimmedName}.`,
      });

      resetForm();
      setOpen(false);
      router.refresh();
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <UserPlus className="h-4 w-4 mr-1.5" />
        Add User
      </Button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-300/70 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-[#0f172a]">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold">Add New User</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Create a new platform user account and set their role and credentials.
                </p>
              </div>
              <button
                aria-label="Close modal"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/10"
                onClick={() => {
                  setOpen(false);
                  resetForm();
                }}
                type="button"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="add-user-name">Full Name</Label>
                <Input
                  id="add-user-name"
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Abebe Bikila"
                  required
                  value={name}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-user-email">Email Address</Label>
                <Input
                  id="add-user-email"
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  required
                  type="email"
                  value={email}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-user-password">Password</Label>
                <div className="relative">
                  <Input
                    className="pr-10"
                    id="add-user-password"
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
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

              <div className="space-y-2">
                <Label htmlFor="add-user-role">Primary Role (Optional)</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-slate-300 bg-white px-3 py-1 text-sm shadow-xs dark:border-white/20 dark:bg-slate-900"
                  id="add-user-role"
                  onChange={(e) => setRoleId(e.target.value)}
                  value={roleId}
                >
                  <option value="">Standard User (Default)</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name} ({role.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  checked={emailVerified}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  id="add-user-verified"
                  onChange={(e) => setEmailVerified(e.target.checked)}
                  type="checkbox"
                />
                <Label className="cursor-pointer text-sm font-normal" htmlFor="add-user-verified">
                  Mark email as verified immediately
                </Label>
              </div>

              {error ? <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p> : null}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-white/10">
                <Button
                  onClick={() => {
                    setOpen(false);
                    resetForm();
                  }}
                  type="button"
                  variant="outline"
                >
                  Cancel
                </Button>
                <Button disabled={isSubmitting} type="submit">
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : null}
                  Create User
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
