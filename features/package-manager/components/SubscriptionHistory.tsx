"use client";

import { dateTime, label } from "../shared";

interface EventItem {
  id: string;
  action: string;
  note: string | null;
  createdAt: string;
  eventType?: string | null;
  previousStatus?: string | null;
  newStatus?: string | null;
  replacementSubscriptionId?: string | null;
}

interface SubscriptionHistoryProps {
  events: EventItem[];
  paymentReference?: string | null;
  paidAt?: string | null;
  approvedAt?: string | null;
  maxListings: number;
  services: string[];
}

export function SubscriptionHistory({
  events,
  paymentReference,
  paidAt,
  approvedAt,
  maxListings,
  services,
}: SubscriptionHistoryProps) {
  return (
    <details className="mt-2 text-xs">
      <summary className="cursor-pointer text-primary">Features & history</summary>
      <p className="my-2">
        {maxListings} listings · {services.map(label).join(", ")}
      </p>
      <p>Payment reference: {paymentReference || "—"}</p>
      <p>Paid: {dateTime(paidAt ?? null)}</p>
      <p>Approved: {dateTime(approvedAt ?? null)}</p>
      <ol className="mt-2 space-y-2">
        {events.map(event => (
          <li key={event.id} className="border-l-2 border-muted pl-2">
            <span className="font-medium">{dateTime(event.createdAt)}</span> · {label(event.action)}
            {event.previousStatus && event.newStatus && (
              <span className="ml-1 text-muted-foreground text-[11px]">
                ({event.previousStatus} → {event.newStatus})
              </span>
            )}
            {event.replacementSubscriptionId && (
              <span className="ml-1 text-xs text-primary font-mono">
                [Superseded by {event.replacementSubscriptionId}]
              </span>
            )}
            {event.note && <p className="text-muted-foreground">{event.note}</p>}
          </li>
        ))}
      </ol>
    </details>
  );
}
