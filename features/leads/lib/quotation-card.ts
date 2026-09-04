export interface QuotationData {
  type: "QUOTATION" | "COUNTER_OFFER" | "ACCEPTED_OFFER";
  quoteId: string;
  pricePerUnit: string;
  currency: string;
  unit: string;
  quantity: string;
  incoterm: string;
  leadTimeDays?: number | string;
  totalEstimatedValue?: string;
  notes?: string;
  validUntil?: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "COUNTERED";
}

const QUOTE_PREFIX = "<!--TRADE_ETHIOPIA_QUOTATION:";
const QUOTE_SUFFIX = "-->";

export function serializeQuotation(quote: QuotationData): string {
  const json = JSON.stringify(quote);
  const headline =
    quote.type === "ACCEPTED_OFFER"
      ? "🤝 DEAL AGREED / QUOTATION ACCEPTED"
      : quote.type === "COUNTER_OFFER"
        ? "🔄 BUYER COUNTER-OFFER"
        : "🏷️ OFFICIAL SUPPLIER QUOTATION";

  const totalText = quote.totalEstimatedValue
    ? `\n• Total Estimated: ${quote.totalEstimatedValue} ${quote.currency}`
    : "";
  const leadText = quote.leadTimeDays ? `\n• Lead Time: ${quote.leadTimeDays} days` : "";
  const notesText = quote.notes ? `\n• Notes: ${quote.notes}` : "";

  const humanReadable = `${headline}\n• Price: ${quote.pricePerUnit} ${quote.currency} per ${quote.unit}\n• Quantity: ${quote.quantity} ${quote.unit}s\n• Terms: ${quote.incoterm}${leadText}${totalText}${notesText}`;

  return `${QUOTE_PREFIX}${json}${QUOTE_SUFFIX}\n${humanReadable}`;
}

export function parseQuotation(body: string): QuotationData | null {
  if (!body) return null;
  const startIndex = body.indexOf(QUOTE_PREFIX);
  if (startIndex === -1) return null;

  const endIndex = body.indexOf(QUOTE_SUFFIX, startIndex);
  if (endIndex === -1) return null;

  try {
    const rawJson = body.substring(startIndex + QUOTE_PREFIX.length, endIndex);
    const parsed = JSON.parse(rawJson);
    if (parsed && (parsed.type === "QUOTATION" || parsed.type === "COUNTER_OFFER" || parsed.type === "ACCEPTED_OFFER")) {
      return parsed as QuotationData;
    }
  } catch {
    return null;
  }
  return null;
}
