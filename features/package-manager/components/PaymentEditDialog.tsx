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
import { api, ErrorMessage, money } from "../shared";
import type { SaleRecord } from "./PaymentLedger";

interface PaymentEditDialogProps {
  sale: SaleRecord | null;
  onSaved: () => void;
  onClose: () => void;
}

/** Corrects the reference or received time of a recorded local payment. */
export function PaymentEditDialog({ sale, onSaved, onClose }: PaymentEditDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!sale) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sale || busy) return;
    const fields = new FormData(event.currentTarget);
    const paymentReference = String(fields.get("paymentReference") || "").trim();
    const paidAtRaw = String(fields.get("paidAt") || "");
    const receivedAt = new Date(paidAtRaw.endsWith("Z") ? paidAtRaw : `${paidAtRaw}Z`);
    if (!Number.isFinite(receivedAt.getTime())) {
      setError("Enter a valid payment timestamp in UTC.");
      return;
    }

    const changes: { paymentReference?: string; paidAt?: string } = {};
    if (paymentReference !== sale.paymentReference) changes.paymentReference = paymentReference;
    if (receivedAt.getTime() !== new Date(sale.paidAt).getTime()) changes.paidAt = receivedAt.toISOString();
    if (!changes.paymentReference && !changes.paidAt) {
      setError("Change the reference or the received time before saving.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await api("/payments", {
        method: "PATCH",
        body: JSON.stringify({ id: sale.id, ...changes, note: String(fields.get("note") || "").trim() }),
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save the payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={Boolean(sale)} onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <AlertDialogContent className="max-h-[90vh] overflow-y-auto overflow-x-hidden">
        <AlertDialogHeader>
          <AlertDialogTitle>Edit payment</AlertDialogTitle>
          <AlertDialogDescription>
            {sale.company.displayName} · {sale.planName}
            <br />
            Correct a mistyped reference or received time. The change and your reason are kept in the
            subscription history.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={busy} className="space-y-4">
            <div className="rounded-lg bg-muted p-3 text-sm">
              Amount: <strong>{money(sale.paidAmount, sale.currency)}</strong>
              <span className="block text-xs text-muted-foreground">
                The amount always equals the package price and cannot be edited.
              </span>
            </div>
            <label className="block space-y-1 text-sm">
              Payment reference
              <Input
                name="paymentReference"
                required
                minLength={3}
                maxLength={200}
                defaultValue={sale.paymentReference}
              />
            </label>
            <label className="block space-y-1 text-sm">
              Payment received at (UTC)
              <Input
                name="paidAt"
                type="datetime-local"
                required
                step="0.001"
                min={sale.createdAt.replace(/Z$/, "")}
                defaultValue={sale.paidAt.replace(/Z$/, "")}
              />
            </label>
            <label className="block space-y-1 text-sm">
              Reason for correction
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
              <Button type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save payment"}
              </Button>
            </AlertDialogFooter>
          </fieldset>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
