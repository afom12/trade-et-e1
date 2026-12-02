import { z } from "zod";
import { parseQuotation, type QuotationData } from "./quotation-card";

/**
 * Who may post which commercial card in a lead conversation.
 *
 * Quotations are stored as a JSON marker inside a message body
 * (see quotation-card.ts). Without these rules any participant could post a
 * message that renders as an "official supplier quotation" or a "deal agreed"
 * card (audit finding D2). The same rules are applied in two places:
 *   - on the server, before a message is stored (`checkCommercialMessage`);
 *   - when rendering, so older messages from the wrong author show as plain
 *     text instead of a trusted card (`trustedQuotation`).
 */

export type ThreadRole = "BUYER" | "SELLER" | "ADMIN";

export const QUOTATION_AUTHORS: Record<QuotationData["type"], readonly ThreadRole[]> = {
  // The supplier, or the TradeEthiopia trade desk acting for one.
  QUOTATION: ["SELLER", "ADMIN"],
  // Only the buyer negotiates or accepts.
  COUNTER_OFFER: ["BUYER"],
  ACCEPTED_OFFER: ["BUYER"],
};

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();

/** Strict shape of the JSON marker; anything else is refused. */
export const quotationDataSchema = z
  .object({
    type: z.enum(["QUOTATION", "COUNTER_OFFER", "ACCEPTED_OFFER"]),
    quoteId: z.string().trim().regex(/^[A-Za-z0-9_-]{4,64}$/, "Invalid quotation reference."),
    pricePerUnit: text(40),
    currency: z.string().trim().regex(/^[A-Za-z]{3}$/, "Currency must be a 3-letter code."),
    unit: text(40),
    quantity: text(40),
    incoterm: text(16),
    leadTimeDays: z.union([z.number().int().min(0).max(3650), z.string().trim().max(10)]).optional(),
    totalEstimatedValue: optionalText(40),
    notes: optionalText(1000),
    validUntil: optionalText(40),
    status: z.enum(["PENDING", "ACCEPTED", "REJECTED", "COUNTERED"]),
  })
  .strict();

const MARKER = "<!--TRADE_ETHIOPIA_QUOTATION:";

export type CommercialCheck =
  | { ok: true; quote: QuotationData | null }
  | { ok: false; status: 400 | 403 | 409; error: string; code: string };

/**
 * Validates a new message body for `role`. Plain messages pass unchanged.
 * `acceptableQuoteIds` = ids of quotations earlier in this thread that the
 * buyer may accept (posted by the supplier or the trade desk).
 */
export function checkCommercialMessage(
  body: string,
  role: ThreadRole,
  acceptableQuoteIds: ReadonlySet<string>,
): CommercialCheck {
  const first = body.indexOf(MARKER);
  if (first === -1) return { ok: true, quote: null };
  if (body.indexOf(MARKER, first + MARKER.length) !== -1) {
    return { ok: false, status: 400, error: "A message can carry only one quotation.", code: "QUOTATION_INVALID" };
  }

  const raw = parseQuotation(body);
  const parsed = raw ? quotationDataSchema.safeParse(raw) : null;
  if (!parsed?.success) {
    return { ok: false, status: 400, error: "This quotation is incomplete or malformed.", code: "QUOTATION_INVALID" };
  }
  const quote = parsed.data as QuotationData;

  if (!QUOTATION_AUTHORS[quote.type].includes(role)) {
    return {
      ok: false,
      status: 403,
      error:
        quote.type === "QUOTATION"
          ? "Only the supplier or the TradeEthiopia trade desk can send a quotation."
          : "Only the buyer can counter or accept an offer.",
      code: "QUOTATION_ROLE_NOT_ALLOWED",
    };
  }

  if (quote.type === "ACCEPTED_OFFER" && !acceptableQuoteIds.has(quote.quoteId)) {
    return {
      ok: false,
      status: 409,
      error: "That quotation was not found in this conversation.",
      code: "QUOTATION_NOT_FOUND",
    };
  }

  return { ok: true, quote };
}

/**
 * The quotation a stored message carries, but only when its author was allowed
 * to post that kind of card. Returns null for plain messages and for cards
 * posted by the wrong side (they render as ordinary text).
 */
export function trustedQuotation(body: string, authorType: string): QuotationData | null {
  const quote = parseQuotation(body);
  if (!quote) return null;
  return QUOTATION_AUTHORS[quote.type]?.includes(authorType as ThreadRole) ? quote : null;
}

/** Readable text of a message with any quotation marker removed. */
export function withoutQuotationMarker(body: string): string {
  return body.replace(/<!--TRADE_ETHIOPIA_QUOTATION:[\s\S]*?-->\s*/g, "").trim();
}
