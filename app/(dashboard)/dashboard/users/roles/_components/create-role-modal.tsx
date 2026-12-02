"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

export function CreateRoleModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/admin/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, code }),
      });

      const raw = await response.text();
      let payload: { error?: string } = {};
      try {
        payload = raw ? (JSON.parse(raw) as { error?: string }) : {};
      } catch {
        payload = {};
      }

      if (!response.ok) {
        const message = payload.error || raw || "Failed to create role.";
        setError(message);
        toast({
          title: "Failed to create role",
          description: message,
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      setOpen(false);
      setName("");
      setCode("");
      toast({
        title: "Role created",
        description: "New role has been created successfully.",
      });
      router.refresh();
    } catch {
      setError("Failed to create role.");
      toast({
        title: "Failed to create role",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Add Role
      </Button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div
            aria-modal="true"
            role="dialog"
            className="w-full max-w-md rounded-2xl border border-slate-300/70 bg-white p-5 shadow-lg dark:border-white/10 dark:bg-[#0f172a]"
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold">Create Role</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Add a new role for dashboard permissions.</p>
              </div>
              <button
                aria-label="Close create role modal"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/10"
                onClick={() => setOpen(false)}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="role-name">Role Name</Label>
                <Input
                  id="role-name"
                  name="name"
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Finance Manager"
                  required
                  value={name}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role-code">Role Code (optional)</Label>
                <Input
                  id="role-code"
                  name="code"
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="e.g. FINANCE_MANAGER"
                  value={code}
                />
              </div>

              {error ? <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p> : null}

              <div className="flex justify-end gap-2">
                <Button onClick={() => setOpen(false)} type="button" variant="outline">
                  Cancel
                </Button>
                <Button disabled={isSubmitting} type="submit">
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Create
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
