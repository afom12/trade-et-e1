"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { ErrorMessage, money, term, type Subscription } from "../shared";

interface ApprovalDialogProps {
  subscription: Subscription | null;
  busy: boolean;
  /** Server error from the last attempt, shown inside the dialog. */
  error?: string | null;
  onConfirm: (payload: {
    id: string;
    action: "APPROVE";
    paidAmount: number;
    paymentReference?: string;
    paidAt?: string;
    note?: string;
  }) => Promise<void>;
  onClose: () => void;
}

export function ApprovalDialog({
  subscription,
  busy,
  error: serverError = null,
  onConfirm,
  onClose,
}: ApprovalDialogProps) {
  const [error, setError] = useState<string | null>(null);

  if (!subscription) return null;

  const isPaid = Number(subscription.price) > 0;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!subscription || busy) return;
    const fields = new FormData(event.currentTarget);
    const paidAtRaw = fields.get("paidAt");
    const receivedAt = isPaid ? new Date(`${paidAtRaw}Z`) : null;

    if (isPaid && (!receivedAt || !Number.isFinite(receivedAt.getTime()))) {
      setError("Enter a valid payment timestamp in UTC.");
      return;
    }

    const paymentReference = isPaid ? String(fields.get("paymentReference") || "").trim() : undefined;
    if (isPaid && !paymentReference) {
      setError("Payment reference is required for paid packages.");
      return;
    }

    setError(null);
    await onConfirm({
      id: subscription.id,
      action: "APPROVE",
      paidAmount: Number(subscription.price),
      paymentReference,
      paidAt: receivedAt ? receivedAt.toISOString() : undefined,
      note: String(fields.get("note") || "").trim() || undefined,
    });
  }

  return (
    <AlertDialog open={Boolean(subscription)} onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <AlertDialogContent className="max-h-[90vh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>Approve subscription</AlertDialogTitle>
          <AlertDialogDescription>
            {subscription.company.displayName} · {subscription.planName}
            <br />
            Approval starts a fresh term. Paid packages stack with the company&apos;s other active packages and add their post limit; overlapping Free plans are replaced. Confirm payment before granting paid access.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={busy} className="space-y-4">
            <div className="rounded-lg bg-muted p-3 text-sm">
              Payment to confirm: <strong>{money(subscription.price, subscription.currency)}</strong>
              <br />
              Term: {term(subscription.termMonths, subscription.termDays)}
            </div>
            {isPaid && (
              <>
                <label className="block space-y-1 text-sm">
                  Payment reference
                  <Input
                    name="paymentReference"
                    required
                    minLength={3}
                    maxLength={200}
                    placeholder="Bank or transfer reference"
                  />
                </label>
                <label className="block space-y-1 text-sm">
                  Payment received at (UTC)
                  <Input
                    name="paidAt"
                    type="datetime-local"
                    required
                    step="0.001"
                    min={subscription.createdAt.replace(/Z$/, "")}
                    defaultValue={new Date().toISOString().slice(0, 23)}
                  />
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" required className="mt-1" />
                  I have verified receipt of the full payment in {subscription.currency}.
                </label>
              </>
            )}
            <label className="block space-y-1 text-sm">
              Review note (optional)
              <textarea
                name="note"
                maxLength={1000}
                className="min-h-20 w-full rounded-md border bg-background p-3"
              />
            </label>
            <ErrorMessage message={error ?? serverError} />
            <AlertDialogFooter>
              <AlertDialogCancel type="button" disabled={busy} onClick={onClose}>
                Go back
              </AlertDialogCancel>
              <Button type="submit" disabled={busy}>
                {busy ? "Saving…" : "Confirm approval"}
              </Button>
            </AlertDialogFooter>
          </fieldset>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
