"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, LockOpen } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

type SellerLockActionsProps = {
  companyId: string;
  locked: boolean;
  lockedAt: string | null;
  reason: string | null;
};

/**
 * Lock pauses a seller (listings hidden, no posting, no messages) without
 * deleting anything; Unlock restores it all. The reason is shown to the seller.
 */
export function SellerLockActions({ companyId, locked, lockedAt, reason }: SellerLockActionsProps) {
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  async function change(method: "POST" | "DELETE") {
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/companies/${companyId}/lock`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: method === "POST" ? JSON.stringify({ reason: draft }) : undefined,
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        toast({ title: "Not changed", description: payload.error ?? "Please try again.", variant: "destructive" });
        return;
      }
      toast({
        title: method === "POST" ? "Seller locked" : "Seller unlocked",
        description: method === "POST"
          ? "Their listings are hidden and they cannot post or message until unlocked."
          : "Their listings are visible again and they can post and message.",
      });
      setDraft("");
      router.refresh();
    } catch {
      toast({ title: "Not changed", description: "Please check your connection and try again.", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }

  if (locked) {
    return (
      <div className="space-y-3">
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm dark:border-rose-900/60 dark:bg-rose-950/30">
          <p className="font-semibold text-rose-800 dark:text-rose-200">
            Locked{lockedAt ? ` since ${new Date(lockedAt).toLocaleDateString()}` : ""}
          </p>
          {reason ? <p className="mt-1 text-rose-700 dark:text-rose-300">{reason}</p> : null}
        </div>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={busy}
          onClick={() => {
            if (window.confirm("Unlock this seller? Their listings become visible and they can post and message again.")) {
              void change("DELETE");
            }
          }}
        >
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LockOpen className="mr-2 h-4 w-4" />}
          Unlock seller
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Active. Lock only for a serious problem; for a document issue, use Ask for changes instead.
      </p>
      <label htmlFor="lock-reason" className="text-sm font-medium text-slate-700 dark:text-slate-200">
        Reason shown to the seller
      </label>
      <textarea
        id="lock-reason"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        maxLength={500}
        rows={3}
        placeholder="e.g. The trade license does not match the company name. Contact support to resolve."
        className="w-full rounded-md border border-slate-300 bg-white p-2 text-sm dark:border-white/15 dark:bg-slate-950"
      />
      <Button
        type="button"
        variant="destructive"
        className="w-full"
        disabled={busy || draft.trim().length < 5}
        onClick={() => {
          if (window.confirm("Lock this seller? Their listings are hidden and they cannot post or message until unlocked.")) {
            void change("POST");
          }
        }}
      >
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Lock className="mr-2 h-4 w-4" />}
        Lock seller
      </Button>
    </div>
  );
}
