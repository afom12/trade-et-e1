"use client";

import { Button } from "@/components/ui/button";
import { dateTime, marketNames, money, Status, tableClass, term, type Subscription } from "../shared";
import { SubscriptionHistory } from "./SubscriptionHistory";
import { isCardPayment } from "@/lib/new-pkgcontroller/policy";

interface SubscriptionTableProps {
  subscriptions: Subscription[];
  busy: boolean;
  onApprove: (subscription: Subscription) => void;
  onReject: (subscription: Subscription) => void;
  onCancel: (subscription: Subscription) => void;
}

export function SubscriptionTable({
  subscriptions,
  busy,
  onApprove,
  onReject,
  onCancel,
}: SubscriptionTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className={tableClass}>
        <thead>
          <tr>
            <th>Company / customer</th>
            <th>Requested package</th>
            <th>Dates (UTC)</th>
            <th>Status</th>
            <th>Review</th>
          </tr>
        </thead>
        <tbody>
          {subscriptions.map(s => (
            <tr key={s.id}>
              <td>
                <p className="font-semibold">{s.company.displayName}</p>
                <p>{s.user.name}</p>
                <a href={`mailto:${s.user.email}`} className="text-xs text-primary">
                  {s.user.email}
                </a>
                <div className="mt-1 break-all text-xs text-muted-foreground">{s.id}</div>
              </td>
              <td>
                <p className="font-semibold">{s.planName}</p>
                <p>
                  {money(s.price, s.currency)} · {term(s.termMonths, s.termDays)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {s.marketplaces.map(m => marketNames[m]).join(", ")}
                </p>
                <SubscriptionHistory
                  events={s.events}
                  paymentReference={s.paymentReference}
                  paidAt={s.paidAt}
                  approvedAt={s.approvedAt}
                  maxListings={s.maxListings}
                  services={s.services}
                />
              </td>
              <td className="min-w-44 text-xs">
                <p>Requested: {dateTime(s.createdAt)}</p>
                <p className="mt-1">Starts: {dateTime(s.startDate)}</p>
                <p className="mt-1">
                  Ends: {s.startDate && !s.endDate ? "Forever" : dateTime(s.endDate)}
                </p>
              </td>
              <td>
                <Status value={s.effectiveStatus} />
                <p className="mt-1 text-xs text-muted-foreground">
                  {isCardPayment(s) ? "Card (Stripe)" : "Local payment"}
                </p>
                {s.effectiveStatus === "PENDING" && s.paymentMethod === "STRIPE" && (
                  <p className="mt-1 max-w-40 text-xs text-amber-700 dark:text-amber-300">
                    {s.paymentReference
                      ? "Paid by card but auto-activation was blocked. Review the history."
                      : "Awaiting card payment. Activates automatically."}
                  </p>
                )}
              </td>
              <td>
                <div className="flex flex-col gap-2">
                  {s.effectiveStatus === "PENDING" && (
                    <>
                      <Button size="sm" disabled={busy} onClick={() => onApprove(s)}>
                        Approve
                      </Button>
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => onReject(s)}>
                        Reject
                      </Button>
                    </>
                  )}
                  {s.effectiveStatus === "ACTIVE" && (
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => onCancel(s)}>
                      Cancel access
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
          {subscriptions.length === 0 && (
            <tr>
              <td colSpan={5} className="text-center text-muted-foreground">
                No subscriptions match this status.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
