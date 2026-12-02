import type { Metadata } from "next";
import Link from "next/link";
import { Inbox, MessagesSquare } from "lucide-react";
import { requireAuthPage } from "@/lib/require-auth";
import { AfricaShell } from "@/features/africa-trade/components/africa-shell";
import { AFRICA_TRADE_TITLE_SUFFIX, formatDate } from "@/features/africa-trade/components/labels";
import { formatMinor, isSupportedCurrency } from "@/features/africa-trade/lib/money";
import { getBuyerAfricaInquiries } from "@/features/africa-trade/server/buyer-inquiries";
import type { InquiryWithQuotes } from "@/features/africa-trade/lib/quote-comparison";

export const metadata: Metadata = {
  title: `My inquiries & quotes | ${AFRICA_TRADE_TITLE_SUFFIX}`,
  robots: { index: false, follow: false },
};

// Personal data: always rendered per request, never cached.
export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<string, string> = {
  NEW: "Sent — awaiting reply",
  CONTACTED: "Supplier responded",
  IN_PROGRESS: "In negotiation",
  CONVERTED: "Deal agreed",
  CLOSED: "Closed",
};

const QUOTE_STATUS_LABELS: Record<string, string> = {
  PENDING: "Open offer",
  ACCEPTED: "Accepted",
  REJECTED: "Declined",
  COUNTERED: "Countered",
};

function price(quote: InquiryWithQuotes["quotes"][number]) {
  if (quote.pricePerUnitMinor != null && isSupportedCurrency(quote.currency)) {
    return formatMinor(quote.pricePerUnitMinor, quote.currency);
  }
  return `${quote.pricePerUnitText} ${quote.currency}`.trim();
}

export default async function AfricaTradeMyQuotesPage() {
  const session = await requireAuthPage("/marketplace/africa/my-quotes");

  let inquiries: InquiryWithQuotes[] | null = null;
  try {
    inquiries = await getBuyerAfricaInquiries(session.user.id);
  } catch (error) {
    console.error("Africa Trade buyer inquiries failed:", error);
  }

  return (
    <AfricaShell active="quotes" crumbs={[{ label: "My inquiries & quotes" }]}>
      <h1 className="text-2xl font-bold tracking-tight">My inquiries &amp; quotes</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Inquiries you sent from Africa Trade and the formal quotations suppliers returned in each conversation.
        Offers are only ranked against each other when they are in the same currency and unit.
      </p>

      {!inquiries ? (
        <p role="alert" className="mt-6 rounded-xl border border-border bg-card p-6 text-sm">
          Your inquiries could not be loaded right now. They are safe — please refresh in a moment, or open{" "}
          <Link href="/messages" className="font-semibold underline">My Messages</Link>.
        </p>
      ) : inquiries.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-border p-8 text-center text-sm">
          <Inbox className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <p className="mt-2 font-semibold">You haven&apos;t sent any Africa Trade inquiries yet.</p>
          <Link href="/marketplace/africa/products" className="mt-3 inline-flex h-10 items-center rounded-lg bg-africa px-4 font-semibold text-africa-foreground hover:opacity-90">
            Browse products
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {inquiries.map((inquiry) => (
            <li key={inquiry.leadId} className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 className="font-semibold">{inquiry.itemRequested}</h2>
                  <p className="text-sm text-muted-foreground">
                    {inquiry.requestedAmount} · sent {formatDate(inquiry.sentAt)} ·{" "}
                    {inquiry.deliveredTo === "SUPPLIER_INBOX"
                      ? `to ${inquiry.supplierName ?? "the supplier"}`
                      : "to the TradeEthiopia trade desk"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold">{STATUS_LABELS[inquiry.status] ?? inquiry.status}</span>
                  <Link href={`/messages?leadId=${encodeURIComponent(inquiry.leadId)}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-muted">
                    <MessagesSquare className="h-4 w-4" aria-hidden="true" />
                    Conversation{inquiry.replyCount ? ` (${inquiry.replyCount})` : ""}
                  </Link>
                </div>
              </div>

              {inquiry.quotes.length ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm">
                    <caption className="sr-only">Quotations for {inquiry.itemRequested}</caption>
                    <thead>
                      <tr className="border-b border-border text-left text-xs text-muted-foreground">
                        <th scope="col" className="py-2 pr-3 font-medium">From</th>
                        <th scope="col" className="py-2 pr-3 font-medium">Price per unit</th>
                        <th scope="col" className="py-2 pr-3 font-medium">Quantity</th>
                        <th scope="col" className="py-2 pr-3 font-medium">Incoterm</th>
                        <th scope="col" className="py-2 pr-3 font-medium">Lead time</th>
                        <th scope="col" className="py-2 pr-3 font-medium">Valid until</th>
                        <th scope="col" className="py-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inquiry.quotes.map((quote) => (
                        <tr key={quote.replyId} className="border-b border-border last:border-0">
                          <td className="py-2 pr-3">{quote.supplierName}</td>
                          <td className="py-2 pr-3 font-semibold">
                            {price(quote)}
                            {quote.unit ? <span className="font-normal text-muted-foreground"> / {quote.unit}</span> : null}
                            {quote.lowestInGroup ? (
                              <span className="ml-2 rounded-md bg-africa-soft px-1.5 py-0.5 text-xs font-semibold text-africa-ink">
                                Lowest in {quote.currency}
                              </span>
                            ) : null}
                          </td>
                          <td className="py-2 pr-3">{quote.quantity} {quote.unit}</td>
                          <td className="py-2 pr-3">{quote.incoterm || "—"}</td>
                          <td className="py-2 pr-3">{quote.leadTimeDays ? `${quote.leadTimeDays} days` : "—"}</td>
                          <td className="py-2 pr-3">{quote.validUntil ? formatDate(quote.validUntil) ?? quote.validUntil : "—"}</td>
                          <td className="py-2">{QUOTE_STATUS_LABELS[quote.status] ?? quote.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">
                  No formal quotation yet. Replies and quotations appear in the conversation.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </AfricaShell>
  );
}
