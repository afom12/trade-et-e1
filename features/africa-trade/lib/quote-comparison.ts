import type { QuotationData } from "@/features/leads/lib/quotation-card";
import { trustedQuotation } from "@/features/leads/lib/quotation-policy";
import { toMinorUnits } from "./money";

/**
 * Quotation comparison for a buyer's Africa Trade inquiries.
 *
 * Suppliers send formal quotations inside the lead conversation using the
 * existing quotation card format (features/leads/lib/quotation-card.ts). This
 * module extracts them and groups them so a buyer can compare like with like:
 * offers are only ranked against each other when they are for the same
 * product request, in the same currency and the same unit. Nothing is
 * converted between currencies.
 */

export interface QuoteSourceReply {
  id: string;
  body: string;
  authorType: string;
  createdAt: Date;
  supplierName: string | null;
}

export interface QuoteSourceLead {
  id: string;
  itemRequested: string;
  requestedAmount: string;
  createdAt: Date;
  status: string;
  supplierName: string | null;
  deliveredTo: "SUPPLIER_INBOX" | "TRADE_DESK";
  replies: QuoteSourceReply[];
}

export interface ComparedQuote {
  replyId: string;
  leadId: string;
  supplierName: string;
  pricePerUnitMinor: number | null;
  pricePerUnitText: string;
  currency: string;
  unit: string;
  quantity: string;
  incoterm: string;
  leadTimeDays: string | null;
  validUntil: string | null;
  status: QuotationData["status"];
  receivedAt: string;
  /** True for the lowest price within its comparable group (same request, currency and unit). */
  lowestInGroup: boolean;
  groupKey: string;
}

export interface InquiryWithQuotes {
  leadId: string;
  itemRequested: string;
  requestedAmount: string;
  status: string;
  sentAt: string;
  deliveredTo: "SUPPLIER_INBOX" | "TRADE_DESK";
  supplierName: string | null;
  replyCount: number;
  quotes: ComparedQuote[];
}

/** "2.45" / "2,450.5" → minor units (string-parsed, no float maths); null when not a plain positive number. */
export function quotePriceToMinor(text: string | null | undefined): number | null {
  if (!text) return null;
  return toMinorUnits(String(text).replace(/,/g, "").trim());
}

export function buildInquiriesWithQuotes(leads: QuoteSourceLead[]): InquiryWithQuotes[] {
  return leads.map((lead) => {
    const quotes: ComparedQuote[] = [];
    for (const reply of lead.replies) {
      // Only quotations from the supplier side count (same rule as the thread:
      // quotation-policy.ts); counter-offers and acceptances are not quotes.
      const quote = trustedQuotation(reply.body, reply.authorType);
      if (!quote || quote.type !== "QUOTATION") continue;
      const currency = String(quote.currency || "").toUpperCase().slice(0, 8);
      const unit = String(quote.unit || "").trim().toLowerCase().slice(0, 40);
      quotes.push({
        replyId: reply.id,
        leadId: lead.id,
        supplierName: reply.supplierName ?? lead.supplierName ?? "Trade desk",
        pricePerUnitMinor: quotePriceToMinor(quote.pricePerUnit),
        pricePerUnitText: String(quote.pricePerUnit ?? ""),
        currency,
        unit,
        quantity: String(quote.quantity ?? ""),
        incoterm: String(quote.incoterm ?? ""),
        leadTimeDays: quote.leadTimeDays != null && quote.leadTimeDays !== "" ? String(quote.leadTimeDays) : null,
        validUntil: quote.validUntil ? String(quote.validUntil) : null,
        status: quote.status,
        receivedAt: reply.createdAt.toISOString(),
        lowestInGroup: false,
        groupKey: `${lead.id}|${currency}|${unit}`,
      });
    }

    // Mark the lowest comparable price per group, only when the group has 2+ priced offers.
    const groups = new Map<string, ComparedQuote[]>();
    for (const quote of quotes) {
      if (quote.pricePerUnitMinor == null) continue;
      groups.set(quote.groupKey, [...(groups.get(quote.groupKey) ?? []), quote]);
    }
    for (const group of groups.values()) {
      if (group.length < 2) continue;
      const lowest = Math.min(...group.map((quote) => quote.pricePerUnitMinor!));
      for (const quote of group) quote.lowestInGroup = quote.pricePerUnitMinor === lowest;
    }

    quotes.sort((a, b) =>
      a.groupKey === b.groupKey
        ? (a.pricePerUnitMinor ?? Number.MAX_SAFE_INTEGER) - (b.pricePerUnitMinor ?? Number.MAX_SAFE_INTEGER)
        : a.groupKey.localeCompare(b.groupKey),
    );

    return {
      leadId: lead.id,
      itemRequested: lead.itemRequested,
      requestedAmount: lead.requestedAmount,
      status: lead.status,
      sentAt: lead.createdAt.toISOString(),
      deliveredTo: lead.deliveredTo,
      supplierName: lead.supplierName,
      replyCount: lead.replies.length,
      quotes,
    };
  });
}
