"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export function AdminCompanyOwnerAssignment({
  companyId,
  onAssigned,
}: {
  companyId: string;
  /** Called after an owner is assigned, e.g. to refresh the page's owner list. */
  onAssigned?: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const assign = async (createAccount: boolean) => {
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/companies/${companyId}/owner`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name: name.trim() || undefined,
          createAccount,
          sendAccessLink: true,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not assign this account.");
      toast({
        title: data.accountCreated ? "Supplier account created" : "Supplier access assigned",
        description: data.accessLinkSent
          ? `${data.owner.email} can manage this company and has received a secure password-setup link.`
          : `${data.owner.email} can manage this company. The access email could not be sent; verify SMTP and try again.`,
      });
      setName("");
      setEmail("");
      onAssigned?.();
    } catch (error) {
      toast({
        title: "Could not assign supplier access",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/30">
      <h2 className="text-sm font-extrabold">Give the supplier access to this profile</h2>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
        Assign an existing account or securely create one. TradeEthiopia emails the supplier a one-time password-setup link; administrators never see or share passwords.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Owner/contact name" />
        <Input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="supplier@company.com" type="email" />
      </div>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <Button type="button" variant="outline" onClick={() => void assign(false)} disabled={saving || !email.trim()}>
          <UserPlus className="mr-1.5 h-4 w-4" /> {saving ? "Working…" : "Assign existing account"}
        </Button>
        <Button type="button" onClick={() => void assign(true)} disabled={saving || !email.trim() || !name.trim()}>
          <UserPlus className="mr-1.5 h-4 w-4" /> {saving ? "Working…" : "Create account & send access link"}
        </Button>
      </div>
      <p className="mt-2 text-[11px] text-slate-500">
        Use the first option when the email already has an account. Use the second for a new supplier contact.
      </p>
    </div>
  );
}
