"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { dateTime, money, Pager, tableClass } from "../shared";
import { PaymentEditDialog } from "./PaymentEditDialog";
import { PaymentDeleteDialog } from "./PaymentDeleteDialog";
import { isCardPayment } from "@/lib/new-pkgcontroller/policy";

export interface SaleRecord {
  id: string;
  planName: string;
  paidAmount: string;
  currency: string;
  paidAt: string;
  approvedAt: string;
  paymentReference: string;
  paymentMethod: "MANUAL" | "STRIPE";
  createdAt: string;
  company: { displayName: string };
  user: { name: string; email: string };
}

interface PaymentLedgerProps {
  sales: SaleRecord[];
  totalSales: number;
  page: number;
  busy: boolean;
  onPageChange: (page: number) => void;
  /** Called after a payment is edited so the report reloads. */
  onChanged: () => void;
}

export function PaymentLedger({
  sales,
  totalSales,
  page,
  busy,
  onPageChange,
  onChanged,
}: PaymentLedgerProps) {
  const [editing, setEditing] = useState<SaleRecord | null>(null);
  const [deleting, setDeleting] = useState<SaleRecord | null>(null);
  return (
    <div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table aria-label="Payment history" className={tableClass}>
          <thead>
            <tr>
              <th>Package / customer</th>
              <th>Payment</th>
              <th>Reference</th>
              <th>Received (UTC)</th>
              <th>Approved (UTC)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sales.map(sale => (
              <tr key={sale.id}>
                <td>
                  <p className="font-semibold">{sale.planName}</p>
                  <p className="text-xs text-muted-foreground">
                    {sale.company.displayName} · {sale.user.name}
                  </p>
                </td>
                <td className="whitespace-nowrap">{money(sale.paidAmount, sale.currency)}</td>
                <td className="max-w-48 break-all">{sale.paymentReference}</td>
                <td>{dateTime(sale.paidAt)}</td>
                <td>{dateTime(sale.approvedAt)}</td>
                <td>
                  <div className="flex flex-wrap gap-2">
                    {isCardPayment(sale) ? (
                      <Button size="sm" variant="outline" disabled title="Card payments are verified by Stripe and cannot be edited.">
                        Verified by Stripe
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        aria-label={`Edit payment ${sale.paymentReference}`}
                        onClick={() => setEditing(sale)}
                      >
                        Edit
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={busy}
                      aria-label={`Delete payment ${sale.paymentReference}`}
                      onClick={() => setDeleting(sale)}
                    >
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {!sales.length && (
              <tr>
                <td colSpan={6} className="text-center text-muted-foreground">
                  No paid sales match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={totalSales} busy={busy} onChange={onPageChange} />
      <PaymentEditDialog sale={editing} onSaved={onChanged} onClose={() => setEditing(null)} />
      <PaymentDeleteDialog sale={deleting} onDeleted={onChanged} onClose={() => setDeleting(null)} />
    </div>
  );
}
