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

interface CancellationDialogProps {
  subscription: Subscription | null;
  busy: boolean;
  /** Server error from the last attempt, shown inside the dialog. */
  error?: string | null;
  onConfirm: (payload: { id: string; action: "CANCEL"; note: string }) => Promise<void>;
  onClose: () => void;
}

export function CancellationDialog({
  subscription,
  busy,
  error = null,
  onConfirm,
  onClose,
}: CancellationDialogProps) {
  if (!subscription) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!subscription || busy) return;
    const fields = new FormData(event.currentTarget);
    const note = String(fields.get("note") || "").trim();
    if (!note) return;

    await onConfirm({
      id: subscription.id,
      action: "CANCEL",
      note,
    });
  }

  return (
    <AlertDialog open={Boolean(subscription)} onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <AlertDialogContent className="max-h-[90vh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel subscription access</AlertDialogTitle>
          <AlertDialogDescription>
            {subscription.company.displayName} · {subscription.planName}
            <br />
            Access ends immediately. This action does not refund the payment.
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
                placeholder="Reason for cancellation"
              />
            </label>
            <ErrorMessage message={error} />
            <AlertDialogFooter>
              <AlertDialogCancel type="button" disabled={busy} onClick={onClose}>
                Go back
              </AlertDialogCancel>
              <Button type="submit" variant="destructive" disabled={busy}>
                {busy ? "Saving…" : "Confirm cancellation"}
              </Button>
            </AlertDialogFooter>
          </fieldset>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
