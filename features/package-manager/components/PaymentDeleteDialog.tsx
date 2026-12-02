"use client";

import { useState, type FormEvent } from "react";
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
import { api, dateTime, ErrorMessage, money } from "../shared";
import type { SaleRecord } from "./PaymentLedger";
import { isCardPayment } from "@/lib/new-pkgcontroller/policy";

interface PaymentDeleteDialogProps {
  sale: SaleRecord | null;
  onDeleted: () => void;
  onClose: () => void;
}

/**
 * Deletes a recorded payment (local or card) from Payment history and revenue.
 * The record and reason are kept in the subscription's audit history.
 */
export function PaymentDeleteDialog({ sale, onDeleted, onClose }: PaymentDeleteDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!sale) return null;
  const card = isCardPayment(sale);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sale || busy) return;
    const note = String(new FormData(event.currentTarget).get("note") || "").trim();
    setBusy(true);
    setError(null);
    try {
      await api("/payments", { method: "DELETE", body: JSON.stringify({ id: sale.id, note }) });
      onDeleted();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete the payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={Boolean(sale)} onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <AlertDialogContent className="max-h-[90vh] overflow-y-auto overflow-x-hidden">
        <AlertDialogHeader>
          <AlertDialogTitle>Delete payment</AlertDialogTitle>
          <AlertDialogDescription>
            {sale.company.displayName} · {sale.planName}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={busy} className="space-y-4">
            <div className="min-w-0 rounded-lg bg-muted p-3 text-sm">
              <strong>{money(sale.paidAmount, sale.currency)}</strong>
              <span className="block break-all font-mono text-xs">{sale.paymentReference}</span>
              <span className="block text-xs text-muted-foreground">Received {dateTime(sale.paidAt)}</span>
            </div>
            {card && (
              <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                This is a card payment. Deleting it here does <strong>not</strong> refund the customer —
                issue any refund in the Stripe dashboard.
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              The payment is removed from Payment history and revenue totals
              {card ? "" : ", and its reference can be recorded again"}. The record and your reason stay
              in the subscription history.{" "}
              <strong className="text-foreground">The package stays active</strong> — cancel it in
              Requests &amp; subscriptions if it was never paid.
            </p>
            <label className="block space-y-1 text-sm">
              Reason for deleting
              <textarea
                name="note"
                required
                maxLength={1000}
                className="min-h-20 w-full rounded-md border bg-background p-3"
              />
            </label>
            <ErrorMessage message={error} />
            <AlertDialogFooter>
              <AlertDialogCancel type="button" disabled={busy} onClick={onClose}>
                Cancel
              </AlertDialogCancel>
              <Button type="submit" variant="destructive" disabled={busy}>
                {busy ? "Deleting…" : "Delete payment"}
              </Button>
            </AlertDialogFooter>
          </fieldset>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
