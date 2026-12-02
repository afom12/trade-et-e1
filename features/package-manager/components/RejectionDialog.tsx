"use client";

import { type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { ErrorMessage, type Subscription } from "../shared";

interface RejectionDialogProps {
  subscription: Subscription | null;
  busy: boolean;
  /** Server error from the last attempt, shown inside the dialog. */
  error?: string | null;
  onConfirm: (payload: { id: string; action: "REJECT"; note: string }) => Promise<void>;
  onClose: () => void;
}

export function RejectionDialog({
  subscription,
  busy,
  error = null,
  onConfirm,
  onClose,
}: RejectionDialogProps) {
  if (!subscription) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!subscription || busy) return;
    const fields = new FormData(event.currentTarget);
    const note = String(fields.get("note") || "").trim();
    if (!note) return;

    await onConfirm({
      id: subscription.id,
      action: "REJECT",
      note,
    });
  }

  return (
    <AlertDialog open={Boolean(subscription)} onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <AlertDialogContent className="max-h-[90vh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>Reject package request</AlertDialogTitle>
          <AlertDialogDescription>
            {subscription.company.displayName} · {subscription.planName}
            <br />
            This request will be rejected. Add a reason for the audit history.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={busy} className="space-y-4">
            <label className="block space-y-1 text-sm">
              Reason
              <textarea
                name="note"
                required
                maxLength={1000}
                className="min-h-20 w-full rounded-md border bg-background p-3"
                placeholder="Reason for rejecting the request"
              />
            </label>
            <ErrorMessage message={error} />
            <AlertDialogFooter>
              <AlertDialogCancel type="button" disabled={busy} onClick={onClose}>
                Go back
              </AlertDialogCancel>
              <Button type="submit" variant="destructive" disabled={busy}>
                {busy ? "Saving…" : "Reject request"}
              </Button>
            </AlertDialogFooter>
          </fieldset>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
